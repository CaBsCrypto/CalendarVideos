/**
 * Publicación real en Instagram Business mediante Meta Graph API.
 * Requiere un accessToken de larga duración con permiso `instagram_content_publish`
 * y el `instagramAccountId` de la cuenta Business/Creator.
 */

const GRAPH_API_VERSION = "v21.0";
const GRAPH_BASE = `https://graph.facebook.com/${GRAPH_API_VERSION}`;

export interface InstagramCredentials {
  accessToken: string;
  instagramAccountId: string;
}

export interface PublishResult {
  publicationId: string;
  url?: string;
  details: string;
}

function isPublicHttpUrl(value?: string): boolean {
  if (!value) return false;
  try {
    const u = new URL(value.trim());
    return u.protocol === "https:" || u.protocol === "http:";
  } catch {
    return false;
  }
}

async function readGraphError(response: Response): Promise<string> {
  const raw = await response.text().catch(() => "");
  if (!raw) return "sin detalle";
  try {
    const parsed = JSON.parse(raw);
    return (
      parsed?.error?.error_user_msg ||
      parsed?.error?.message ||
      parsed?.error_description ||
      parsed?.message ||
      raw.slice(0, 500)
    );
  } catch {
    return raw.length > 500 ? `${raw.slice(0, 500)}…` : raw;
  }
}

/**
 * Paso 1: Crea un contenedor de medios (imagen o Reel de video).
 * Envía el `access_token` en el body form-urlencoded en lugar de la query string.
 */
async function createMediaContainer(
  credentials: InstagramCredentials,
  options: {
    caption: string;
    imageUrl?: string;
    videoUrl?: string;
  }
): Promise<string> {
  const { instagramAccountId, accessToken } = credentials;
  const url = `${GRAPH_BASE}/${instagramAccountId.trim()}/media`;

  const params = new URLSearchParams({ access_token: accessToken.trim() });
  if (options.videoUrl) {
    params.append("video_url", options.videoUrl.trim());
    params.append("media_type", "REELS");
  } else if (options.imageUrl) {
    params.append("image_url", options.imageUrl.trim());
  }
  if (options.caption) {
    params.append("caption", options.caption);
  }

  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: params.toString(),
  });
  if (!res.ok) {
    const detail = await readGraphError(res);
    throw new Error(`Instagram Graph: falló crear contenedor (HTTP ${res.status}): ${detail}`);
  }

  const data = await res.json();
  const creationId: string = data?.id;
  if (!creationId) {
    throw new Error("Instagram Graph no devolvió un creation_id.");
  }
  return creationId;
}

/**
 * Espera a que un contenedor de video/Reel termine de procesarse (status_code === FINISHED).
 */
async function waitForContainerReady(
  credentials: InstagramCredentials,
  creationId: string,
  maxAttempts = 8,
  delayMs = 2000
): Promise<void> {
  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    const url = `${GRAPH_BASE}/${creationId}?fields=status_code,status`;
    const res = await fetch(url, {
      headers: { Authorization: `Bearer ${credentials.accessToken.trim()}` },
    });
    if (res.ok) {
      const data = await res.json();
      const code: string = data?.status_code || "";
      if (code === "FINISHED" || code === "PUBLISHED") return;
      if (code === "ERROR" || code === "EXPIRED") {
        throw new Error(
          `Instagram rechazó el procesamiento del contenedor (${code}): ${data?.status || "sin detalle"}`
        );
      }
    }
    if (attempt < maxAttempts - 1) {
      await new Promise((r) => setTimeout(r, delayMs));
    }
  }
  throw new Error("Instagram tardó demasiado en procesar el video (timeout esperando FINISHED).");
}

/**
 * Paso 2: Publica el contenedor de medios creado.
 */
async function publishMediaContainer(
  credentials: InstagramCredentials,
  creationId: string
): Promise<string> {
  const { instagramAccountId, accessToken } = credentials;
  const url = `${GRAPH_BASE}/${instagramAccountId.trim()}/media_publish`;

  const params = new URLSearchParams({
    access_token: accessToken.trim(),
    creation_id: creationId,
  });

  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: params.toString(),
  });
  if (!res.ok) {
    const detail = await readGraphError(res);
    throw new Error(`Instagram Graph: falló publicar (HTTP ${res.status}): ${detail}`);
  }

  const data = await res.json();
  const mediaId: string = data?.id;
  if (!mediaId) {
    throw new Error("Instagram Graph no devolvió un media_id.");
  }
  return mediaId;
}

async function fetchPermalink(
  credentials: InstagramCredentials,
  mediaId: string
): Promise<string | undefined> {
  try {
    const res = await fetch(`${GRAPH_BASE}/${mediaId}?fields=permalink`, {
      headers: { Authorization: `Bearer ${credentials.accessToken.trim()}` },
    });
    if (!res.ok) return undefined;
    const data = await res.json();
    return typeof data?.permalink === "string" ? data.permalink : undefined;
  } catch {
    return undefined;
  }
}

/**
 * Publica una imagen o Reel en Instagram Business.
 */
export async function publishToInstagram(
  credentials: InstagramCredentials,
  options: {
    caption: string;
    imageUrl?: string;
    videoUrl?: string;
    /** Permite reducir el delay en tests unitarios */
    pollDelayMs?: number;
  }
): Promise<PublishResult> {
  if (!credentials?.accessToken?.trim()) {
    throw new Error("Credenciales de Instagram inválidas: falta el accessToken.");
  }
  if (!credentials?.instagramAccountId?.trim()) {
    throw new Error("Credenciales de Instagram inválidas: falta el instagramAccountId.");
  }

  const caption = (options?.caption ?? "").trim();
  if (!caption) throw new Error("El caption no puede estar vacío.");

  const hasVideo = Boolean(options?.videoUrl);
  const hasImage = Boolean(options?.imageUrl);
  if (!hasImage && !hasVideo) {
    throw new Error(
      "Instagram requiere una imageUrl o videoUrl pública (https://...). " +
        "Sube la imagen/video a un CDN público antes de publicar."
    );
  }
  if (hasVideo && !isPublicHttpUrl(options.videoUrl)) {
    throw new Error("Instagram requiere una videoUrl HTTP/HTTPS pública (no base64).");
  }
  if (!hasVideo && !isPublicHttpUrl(options.imageUrl)) {
    throw new Error("Instagram requiere una imageUrl HTTP/HTTPS pública (no base64).");
  }

  // Paso 1: crear contenedor
  const creationId = await createMediaContainer(credentials, {
    caption,
    imageUrl: hasVideo ? undefined : options.imageUrl,
    videoUrl: options.videoUrl,
  });

  // Paso 1.5: si es video/Reel, esperar a que el contenedor esté FINISHED
  if (hasVideo) {
    await waitForContainerReady(credentials, creationId, 8, options.pollDelayMs ?? 2000);
  }

  // Paso 2: publicar
  const mediaId = await publishMediaContainer(credentials, creationId);

  // Paso 3: obtener permalink real (best-effort)
  const permalink = await fetchPermalink(credentials, mediaId);

  return {
    publicationId: mediaId,
    url: permalink,
    details: `Post publicado en Instagram con media_id ${mediaId} (creation_id ${creationId}).`,
  };
}

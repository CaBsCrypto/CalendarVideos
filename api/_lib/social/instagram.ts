/**
 * Publicación real en Instagram Business mediante Facebook Graph API.
 * Requiere un accessToken de larga duración con permiso instagram_content_publish
 * y el instagramAccountId (ID de la cuenta de Instagram Business).
 */

const GRAPH_API_VERSION = "v19.0";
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

async function readGraphError(response: Response): Promise<string> {
  const raw = await response.text().catch(() => "");
  if (!raw) return "sin detalle";
  try {
    const parsed = JSON.parse(raw);
    return (
      parsed?.error?.message ||
      parsed?.error?.error_user_msg ||
      parsed?.error_description ||
      parsed?.message ||
      raw.slice(0, 500)
    );
  } catch {
    return raw.length > 500 ? `${raw.slice(0, 500)}…` : raw;
  }
}

/**
 * Paso 1: Crea un contenedor de medios (foto o video).
 */
async function createMediaContainer(
  credentials: InstagramCredentials,
  options: {
    caption: string;
    imageUrl?: string;
    videoUrl?: string;
    mediaType?: "PHOTO" | "VIDEO";
  }
): Promise<string> {
  const { instagramAccountId, accessToken } = credentials;
  const url = `${GRAPH_BASE}/${instagramAccountId}/media`;

  const params = new URLSearchParams({ access_token: accessToken });
  if (options.imageUrl) {
    params.append("image_url", options.imageUrl);
  }
  if (options.videoUrl) {
    params.append("video_url", options.videoUrl);
    params.append("media_type", "VIDEO");
  }
  if (options.caption) {
    params.append("caption", options.caption);
  }

  const res = await fetch(`${url}?${params.toString()}`, { method: "POST" });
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
 * Paso 2: Publica el contenedor de medios creado.
 */
async function publishMediaContainer(
  credentials: InstagramCredentials,
  creationId: string
): Promise<string> {
  const { instagramAccountId, accessToken } = credentials;
  const url = `${GRAPH_BASE}/${instagramAccountId}/media_publish`;

  const params = new URLSearchParams({
    access_token: accessToken,
    creation_id: creationId,
  });

  const res = await fetch(`${url}?${params.toString()}`, { method: "POST" });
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

/**
 * Publica una foto en Instagram Business.
 *
 * @param credentials.accessToken Token de larga duración de Facebook con permiso instagram_content_publish
 * @param credentials.instagramAccountId ID de la cuenta de Instagram Business
 * @param options.caption Texto del post (máx 2200 caracteres)
 * @param options.imageUrl URL pública de la imagen (debe ser accesible desde internet)
 */
export async function publishToInstagram(
  credentials: InstagramCredentials,
  options: {
    caption: string;
    imageUrl?: string;
    videoUrl?: string;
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

  if (!options?.imageUrl && !options?.videoUrl) {
    throw new Error(
      "Instagram requiere una imageUrl o videoUrl pública. " +
      "Sube la imagen/video a un CDN o usa un servicio como Cloudinary/Imgur primero."
    );
  }

  // Paso 1: crear contenedor
  const creationId = await createMediaContainer(credentials, {
    caption,
    imageUrl: options.imageUrl,
    videoUrl: options.videoUrl,
  });

  // Paso 2: publicar
  const mediaId = await publishMediaContainer(credentials, creationId);

  return {
    publicationId: mediaId,
    url: `https://www.instagram.com/p/${mediaId}/`,
    details: `Post publicado en Instagram con media_id ${mediaId} (creation_id ${creationId}).`,
  };
}

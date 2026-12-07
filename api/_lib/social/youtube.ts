/**
 * Publicación real en YouTube mediante YouTube Data API v3.
 * - Si llega `videoUrl` (ej. Vercel Blob): usa Resumable Upload API (soporta videos grandes).
 * - Si llega `videoBytes` (base64): usa `multipart/related` binario con Buffer.concat.
 * Requiere un accessToken OAuth2 con scope https://www.googleapis.com/auth/youtube.upload
 */

const YOUTUBE_UPLOAD_URL = "https://www.googleapis.com/upload/youtube/v3/videos";

export interface YouTubeCredentials {
  accessToken: string;
  clientId?: string;
  clientSecret?: string;
}

export interface PublishResult {
  publicationId: string;
  url?: string;
  details: string;
}

function isPublicHttpUrl(value?: string): value is string {
  if (!value) return false;
  try {
    const u = new URL(value.trim());
    return u.protocol === "https:" || u.protocol === "http:";
  } catch {
    return false;
  }
}

async function readYouTubeError(response: Response): Promise<string> {
  const raw = await response.text().catch(() => "");
  if (!raw) return "sin detalle";
  try {
    const parsed = JSON.parse(raw);
    return (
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
 * Construye el payload binario `multipart/related` sin corromper bytes >= 0x80.
 */
export function buildYouTubeMultipartBody(
  boundary: string,
  metadata: Record<string, unknown>,
  videoBuffer: Buffer,
  mimeType: string
): Buffer {
  const preamble = Buffer.from(
    `--${boundary}\r\n` +
      `Content-Type: application/json; charset=UTF-8\r\n\r\n` +
      `${JSON.stringify(metadata)}\r\n` +
      `--${boundary}\r\n` +
      `Content-Type: ${mimeType}\r\n\r\n`,
    "utf8"
  );
  const epilogue = Buffer.from(`\r\n--${boundary}--`, "utf8");
  return Buffer.concat([preamble, videoBuffer, epilogue]);
}

async function uploadViaResumable(
  accessToken: string,
  metadata: Record<string, unknown>,
  videoBuffer: Buffer,
  mimeType: string
): Promise<string> {
  // Paso 1: iniciar sesión resumable para obtener la URL de carga en header Location
  const initRes = await fetch(`${YOUTUBE_UPLOAD_URL}?uploadType=resumable&part=snippet,status`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json; charset=UTF-8",
      "X-Upload-Content-Length": String(videoBuffer.length),
      "X-Upload-Content-Type": mimeType,
    },
    body: JSON.stringify(metadata),
  });

  if (!initRes.ok) {
    const detail = await readYouTubeError(initRes);
    throw new Error(`YouTube rechazó iniciar subida resumable (HTTP ${initRes.status}): ${detail}`);
  }

  const uploadUrl = initRes.headers.get("location");
  if (!uploadUrl) {
    throw new Error("YouTube no devolvió header 'Location' para la subida resumable.");
  }

  // Paso 2: subir el binario del video al endpoint resumable
  const putRes = await fetch(uploadUrl, {
    method: "PUT",
    headers: {
      "Content-Type": mimeType,
      "Content-Length": String(videoBuffer.length),
    },
    body: new Uint8Array(videoBuffer),
  });

  if (!putRes.ok) {
    const detail = await readYouTubeError(putRes);
    throw new Error(`YouTube rechazó la carga binaria (HTTP ${putRes.status}): ${detail}`);
  }

  const data = await putRes.json();
  const videoId: string = data?.id;
  if (!videoId) {
    throw new Error("YouTube no devolvió un id de video tras la subida resumable.");
  }
  return videoId;
}

/**
 * Sube un video a YouTube desde `videoUrl` (Vercel Blob / HTTPS) o `videoBytes` (base64).
 */
export async function publishToYouTube(
  credentials: YouTubeCredentials,
  options: {
    title: string;
    description: string;
    videoBytes?: string;
    videoUrl?: string;
    mimeType?: string;
    privacyStatus?: "public" | "private" | "unlisted";
  }
): Promise<PublishResult> {
  if (!credentials?.accessToken?.trim()) {
    throw new Error("Credenciales de YouTube inválidas: falta el accessToken OAuth2.");
  }

  const title = (options?.title ?? "").trim();
  const description = (options?.description ?? "").trim();
  if (!title) throw new Error("El título del video no puede estar vacío.");

  const privacyStatus = options?.privacyStatus || "private";
  const metadata = {
    snippet: { title, description },
    status: { privacyStatus },
  };

  // Camino A: URL pública de video (Vercel Blob / CDN) → Resumable Upload API
  if (options?.videoUrl?.trim()) {
    if (!isPublicHttpUrl(options.videoUrl)) {
      throw new Error("La videoUrl de YouTube debe ser una URL HTTP/HTTPS válida.");
    }
    const mediaRes = await fetch(options.videoUrl.trim());
    if (!mediaRes.ok) {
      throw new Error(`No se pudo descargar el video desde videoUrl (HTTP ${mediaRes.status}).`);
    }
    const headerMime = mediaRes.headers.get("content-type")?.split(";")[0]?.trim();
    if (headerMime && headerMime.startsWith("image/")) {
      throw new Error("YouTube requiere un archivo de video, no una imagen.");
    }
    const videoBuffer = Buffer.from(await mediaRes.arrayBuffer());
    if (videoBuffer.length === 0) {
      throw new Error("El video descargado desde videoUrl está vacío.");
    }
    const mimeType = options?.mimeType || headerMime || "video/mp4";
    const videoId = await uploadViaResumable(
      credentials.accessToken.trim(),
      metadata,
      videoBuffer,
      mimeType
    );

    return {
      publicationId: videoId,
      url: `https://www.youtube.com/watch?v=${videoId}`,
      details: `Video subido a YouTube vía Resumable Upload con id ${videoId} (privacidad: ${privacyStatus}).`,
    };
  }

  // Camino B: videoBytes en base64 → Multipart Upload API
  const rawVideo = options?.videoBytes?.trim() || "";
  if (!rawVideo) {
    throw new Error("YouTube requiere 'videoUrl' (Vercel Blob) o 'videoBytes' (base64) para subir un video.");
  }
  if (/^data:image\//i.test(rawVideo) || /^https?:\/\//i.test(rawVideo)) {
    throw new Error(
      "YouTube requiere bytes de video en base64 (video/mp4, video/webm) o el campo 'videoUrl'."
    );
  }

  const dataUrlMatch = rawVideo.match(/^data:([^;]+);base64,(.+)$/i);
  const detectedMime = dataUrlMatch?.[1];
  const cleanBase64 = dataUrlMatch ? dataUrlMatch[2] : rawVideo;
  const videoBuffer = Buffer.from(cleanBase64, "base64");
  if (videoBuffer.length === 0) {
    throw new Error("Los bytes del video en base64 son inválidos o están vacíos.");
  }

  const mimeType = options?.mimeType || detectedMime || "video/mp4";
  const boundary = `calendar_videos_boundary_${Date.now()}`;
  const bodyBuffer = buildYouTubeMultipartBody(boundary, metadata, videoBuffer, mimeType);

  const res = await fetch(`${YOUTUBE_UPLOAD_URL}?uploadType=multipart&part=snippet,status`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${credentials.accessToken.trim()}`,
      "Content-Type": `multipart/related; boundary=${boundary}`,
      "Content-Length": String(bodyBuffer.length),
    },
    body: new Uint8Array(bodyBuffer),
  });

  if (!res.ok) {
    const detail = await readYouTubeError(res);
    throw new Error(`YouTube rechazó la subida (HTTP ${res.status}): ${detail}`);
  }

  const data = await res.json();
  const videoId: string = data?.id;
  if (!videoId) {
    throw new Error("YouTube no devolvió un id de video en la respuesta.");
  }

  return {
    publicationId: videoId,
    url: `https://www.youtube.com/watch?v=${videoId}`,
    details: `Video subido a YouTube con id ${videoId} (privacidad: ${privacyStatus}).`,
  };
}

/**
 * Publicación real en YouTube mediante YouTube Data API v3.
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
 * Sube un video a YouTube.
 *
 * @param credentials.accessToken Token OAuth2 con scope youtube.upload
 * @param options.title Título del video
 * @param options.description Descripción
 * @param options.videoBytes Video en base64 (sin prefijo data:)
 * @param options.mimeType Tipo MIME del video (default: video/mp4)
 * @param options.privacyStatus public | private | unlisted (default: private)
 */
export async function publishToYouTube(
  credentials: YouTubeCredentials,
  options: {
    title: string;
    description: string;
    videoBytes: string;
    mimeType?: string;
    privacyStatus?: "public" | "private" | "unlisted";
  }
): Promise<PublishResult> {
  if (!credentials?.accessToken?.trim()) {
    throw new Error("Credenciales de YouTube inválidas: falta el accessToken OAuth2.");
  }

  const title = (options?.title ?? "").trim();
  const description = (options?.description ?? "").trim();
  const videoBytes = options?.videoBytes?.trim();
  if (!title) throw new Error("El título del video no puede estar vacío.");
  if (!videoBytes) throw new Error("El video no puede estar vacío.");

  const mimeType = options?.mimeType || "video/mp4";
  const privacyStatus = options?.privacyStatus || "private";

  // YouTube usa multipart/related: metadata JSON + video binario
  const boundary = "calendar_videos_boundary_" + Date.now();
  const metadata = {
    snippet: { title, description },
    status: { privacyStatus },
  };

  const metadataJson = JSON.stringify(metadata);
  const body =
    `--${boundary}\r\n` +
    `Content-Type: application/json; charset=UTF-8\r\n\r\n` +
    `${metadataJson}\r\n` +
    `--${boundary}\r\n` +
    `Content-Type: ${mimeType}\r\n\r\n` +
    Buffer.from(videoBytes, "base64").toString("binary") +
    `\r\n--${boundary}--`;

  const res = await fetch(`${YOUTUBE_UPLOAD_URL}?uploadType=multipart&part=snippet,status`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${credentials.accessToken}`,
      "Content-Type": `multipart/related; boundary=${boundary}`,
    },
    body,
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

/**
 * Versión simplificada para publicar solo metadatos (sin video).
 * Útil para probar la conexión o para posts de texto.
 */
export async function publishToYouTubeMetadataOnly(
  credentials: YouTubeCredentials,
  options: { title: string; description: string }
): Promise<PublishResult> {
  if (!credentials?.accessToken?.trim()) {
    throw new Error("Credenciales de YouTube inválidas: falta el accessToken OAuth2.");
  }

  const title = (options?.title ?? "").trim();
  const description = (options?.description ?? "").trim();
  if (!title) throw new Error("El título no puede estar vacío.");

  // Nota: YouTube no soporta posts de texto puro. Esto crea un video privado
  // con solo metadatos y una imagen negra de 1 segundo (mínimo permitido).
  // Para uso real, se debe subir un video real.
  const blackImageBase64 =
    "/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAAgGBgcGBQgHBwcJCQgKDBQNDAsLDBkSEw8UHRofHh0aHBwgJC4nICIsIxwcKDcpLDAxNDQ0Hyc5PTgyPC4zNDL/2wBDAQkJCQwLDBgNDRgyIRwhMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjL/wAARCAABAAEDASIAAhEBAxEB/8QAFQABAQAAAAAAAAAAAAAAAAAAAAn/xAAUEAEAAAAAAAAAAAAAAAAAAAAA/8QAFQEBAQAAAAAAAAAAAAAAAAAAAAX/xAAUEQEAAAAAAAAAAAAAAAAAAAAA/9oADAMBAAIRAxEAPwCdAAf/aAAwDAQACEQMRAD8An//Z";

  return publishToYouTube(credentials, {
    title,
    description,
    videoBytes: blackImageBase64,
    mimeType: "image/jpeg",
    privacyStatus: "private",
  });
}

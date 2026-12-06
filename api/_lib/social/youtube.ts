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

/**
 * Sube un video a YouTube.
 *
 * @param credentials.accessToken Token OAuth2 con scope youtube.upload
 * @param options.title Título del video
 * @param options.description Descripción
 * @param options.videoBytes Video en base64 (acepta con o sin prefijo data:video/...;base64,)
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
  const rawVideo = options?.videoBytes?.trim() || "";
  if (!title) throw new Error("El título del video no puede estar vacío.");
  if (!rawVideo) throw new Error("El video no puede estar vacío.");
  if (/^data:image\//i.test(rawVideo) || /^https?:\/\//i.test(rawVideo)) {
    throw new Error(
      "YouTube requiere bytes de video en base64 (video/mp4, video/webm, etc.), no una imagen ni una URL."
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
  const privacyStatus = options?.privacyStatus || "private";

  const boundary = `calendar_videos_boundary_${Date.now()}`;
  const metadata = {
    snippet: { title, description },
    status: { privacyStatus },
  };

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

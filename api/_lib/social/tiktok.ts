/**
 * Publicación real en TikTok mediante TikTok Content Posting API v2.
 * Soporta `videoUrl` (ej. Vercel Blob con subida multi-chunk) o `videoBytes` (base64).
 * Requiere un accessToken OAuth2 con scope `video.publish` o `video.upload`.
 */

const TIKTOK_API_BASE = "https://open.tiktokapis.com/v2";
const DEFAULT_CHUNK_SIZE = 10_000_000; // 10 MB

export interface TikTokCredentials {
  accessToken: string;
  clientKey?: string;
}

export interface PublishResult {
  publicationId: string;
  url?: string;
  details: string;
}

export interface TikTokChunkPlan {
  chunkSize: number;
  totalChunkCount: number;
}

/**
 * Calcula `chunk_size` y `total_chunk_count` según las reglas de TikTok FILE_UPLOAD:
 * - Si el video cabe en 1 chunk (`<= maxChunkSize`): `chunk_size === videoSize`, `total_chunk_count === 1`.
 * - Si supera `maxChunkSize`: `total_chunk_count = Math.floor(videoSize / maxChunkSize)` y el último
 *   chunk absorbe el remanente (hasta `2 * maxChunkSize - 1`, permitido oficialmente por TikTok).
 */
export function computeTikTokChunkPlan(
  videoSize: number,
  maxChunkSize = DEFAULT_CHUNK_SIZE
): TikTokChunkPlan {
  if (videoSize <= maxChunkSize) {
    return { chunkSize: videoSize, totalChunkCount: 1 };
  }
  const totalChunkCount = Math.floor(videoSize / maxChunkSize);
  return { chunkSize: maxChunkSize, totalChunkCount };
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

async function readTikTokError(response: Response): Promise<string> {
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

async function initVideoUpload(
  credentials: TikTokCredentials,
  options: {
    title: string;
    description?: string;
    privacyLevel?: "PUBLIC_TO_EVERYONE" | "MUTUAL_FOLLOW_FRIEND" | "SELF_ONLY";
    disableDuet?: boolean;
    disableComment?: boolean;
    disableStitch?: boolean;
    videoSize: number;
    chunkSize: number;
    totalChunkCount: number;
  }
): Promise<{ uploadUrl: string; publishId: string }> {
  const url = `${TIKTOK_API_BASE}/post/publish/video/init/`;

  const body = {
    post_info: {
      title: options.title,
      description: options.description || "",
      privacy_level: options.privacyLevel || "SELF_ONLY",
      disable_duet: options.disableDuet ?? false,
      disable_comment: options.disableComment ?? false,
      disable_stitch: options.disableStitch ?? false,
    },
    source_info: {
      source: "FILE_UPLOAD",
      video_size: options.videoSize,
      chunk_size: options.chunkSize,
      total_chunk_count: options.totalChunkCount,
    },
  };

  const res = await fetch(url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${credentials.accessToken.trim()}`,
      "Content-Type": "application/json; charset=UTF-8",
    },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const detail = await readTikTokError(res);
    throw new Error(`TikTok init falló (HTTP ${res.status}): ${detail}`);
  }

  const data = await res.json();
  if (data?.error?.code && data.error.code !== "ok") {
    throw new Error(`TikTok init error (${data.error.code}): ${data.error.message || "desconocido"}`);
  }
  const uploadUrl: string = data?.data?.upload_url;
  const publishId: string = data?.data?.publish_id;
  if (!uploadUrl || !publishId) {
    throw new Error("TikTok no devolvió upload_url o publish_id.");
  }
  return { uploadUrl, publishId };
}

/**
 * Sube el video binario en 1 o varios chunks al upload_url de TikTok.
 */
async function uploadVideoChunksToTikTok(
  uploadUrl: string,
  buffer: Buffer,
  mimeType: string,
  plan: TikTokChunkPlan
): Promise<void> {
  const total = buffer.length;
  for (let i = 0; i < plan.totalChunkCount; i++) {
    const start = i * plan.chunkSize;
    const isLast = i === plan.totalChunkCount - 1;
    const endExclusive = isLast ? total : start + plan.chunkSize;
    const chunk = buffer.subarray(start, endExclusive);

    const res = await fetch(uploadUrl, {
      method: "PUT",
      headers: {
        "Content-Type": mimeType,
        "Content-Length": String(chunk.length),
        "Content-Range": `bytes ${start}-${endExclusive - 1}/${total}`,
      },
      body: new Uint8Array(chunk),
    });

    if (!res.ok) {
      const detail = await res.text().catch(() => "sin detalle");
      throw new Error(
        `TikTok upload falló en chunk ${i + 1}/${plan.totalChunkCount} (HTTP ${res.status}): ${detail.slice(0, 500)}`
      );
    }
  }
}

/**
 * Consulta el estado de una publicación (TikTok Content Posting API v2: POST /status/fetch/).
 */
export async function checkTikTokPublishStatus(
  credentials: TikTokCredentials,
  publishId: string
): Promise<{ status: string; failReason?: string }> {
  const url = `${TIKTOK_API_BASE}/post/publish/status/fetch/`;

  const res = await fetch(url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${credentials.accessToken.trim()}`,
      "Content-Type": "application/json; charset=UTF-8",
    },
    body: JSON.stringify({ publish_id: publishId }),
  });

  if (!res.ok) {
    const detail = await readTikTokError(res);
    throw new Error(`TikTok status falló (HTTP ${res.status}): ${detail}`);
  }

  const data = await res.json();
  return {
    status: data?.data?.status || "UNKNOWN",
    failReason: data?.data?.fail_reason,
  };
}

/**
 * Publica un video en TikTok desde `videoUrl` (Vercel Blob / HTTPS) o `videoBytes` (base64).
 */
export async function publishToTikTok(
  credentials: TikTokCredentials,
  options: {
    title: string;
    description?: string;
    videoBytes?: string;
    videoUrl?: string;
    mimeType?: string;
    privacyLevel?: "PUBLIC_TO_EVERYONE" | "MUTUAL_FOLLOW_FRIEND" | "SELF_ONLY";
    /** Permite reducir chunk size en tests unitarios */
    maxChunkSize?: number;
  }
): Promise<PublishResult> {
  if (!credentials?.accessToken?.trim()) {
    throw new Error("Credenciales de TikTok inválidas: falta el accessToken.");
  }

  const title = (options?.title ?? "").trim();
  if (!title) throw new Error("El título del video no puede estar vacío.");

  let videoBuffer: Buffer;
  let mimeType: string;

  if (options?.videoUrl?.trim()) {
    if (!isPublicHttpUrl(options.videoUrl)) {
      throw new Error("La videoUrl de TikTok debe ser una URL HTTP/HTTPS válida.");
    }
    const mediaRes = await fetch(options.videoUrl.trim());
    if (!mediaRes.ok) {
      throw new Error(`No se pudo descargar el video desde videoUrl (HTTP ${mediaRes.status}).`);
    }
    const headerMime = mediaRes.headers.get("content-type")?.split(";")[0]?.trim();
    if (headerMime && headerMime.startsWith("image/")) {
      throw new Error("TikTok requiere un archivo de video, no una imagen.");
    }
    videoBuffer = Buffer.from(await mediaRes.arrayBuffer());
    mimeType = options?.mimeType || headerMime || "video/mp4";
  } else {
    const rawVideo = options?.videoBytes?.trim() || "";
    if (!rawVideo) {
      throw new Error("TikTok requiere 'videoUrl' (Vercel Blob) o 'videoBytes' (base64) para subir un video.");
    }
    if (/^data:image\//i.test(rawVideo) || /^https?:\/\//i.test(rawVideo)) {
      throw new Error(
        "TikTok requiere bytes de video en base64 (video/mp4, video/webm) o el campo 'videoUrl'."
      );
    }
    const dataUrlMatch = rawVideo.match(/^data:([^;]+);base64,(.+)$/i);
    const detectedMime = dataUrlMatch?.[1];
    const cleanBase64 = dataUrlMatch ? dataUrlMatch[2] : rawVideo;
    videoBuffer = Buffer.from(cleanBase64, "base64");
    mimeType = options?.mimeType || detectedMime || "video/mp4";
  }

  if (videoBuffer.length === 0) {
    throw new Error("El archivo de video está vacío.");
  }

  const plan = computeTikTokChunkPlan(videoBuffer.length, options?.maxChunkSize ?? DEFAULT_CHUNK_SIZE);

  // Paso 1: inicializar subida con tamaño exacto y plan de chunks
  const { uploadUrl, publishId } = await initVideoUpload(credentials, {
    title,
    description: options.description,
    privacyLevel: options.privacyLevel,
    videoSize: videoBuffer.length,
    chunkSize: plan.chunkSize,
    totalChunkCount: plan.totalChunkCount,
  });

  // Paso 2: subir chunks binarios exactos
  await uploadVideoChunksToTikTok(uploadUrl, videoBuffer, mimeType, plan);

  // Paso 3: verificar estado (best-effort)
  let status = "PROCESSING_UPLOAD";
  try {
    const check = await checkTikTokPublishStatus(credentials, publishId);
    status = check.status;
    if (status === "FAILED") {
      throw new Error(`TikTok rechazó el procesamiento del video: ${check.failReason || "sin detalle"}`);
    }
  } catch (err: any) {
    if (err?.message?.includes("TikTok rechazó")) throw err;
  }

  return {
    publicationId: publishId,
    url: undefined,
    details: `Video enviado a TikTok (${plan.totalChunkCount} chunk${plan.totalChunkCount > 1 ? "s" : ""}) con publish_id ${publishId}. Estado: ${status}.`,
  };
}

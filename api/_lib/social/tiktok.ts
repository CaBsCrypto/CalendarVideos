/**
 * Publicación real en TikTok mediante TikTok Content Posting API v2.
 * Requiere un accessToken OAuth2 con scope `video.publish` o `video.upload`.
 */

const TIKTOK_API_BASE = "https://open.tiktokapis.com/v2";

export interface TikTokCredentials {
  accessToken: string;
  clientKey?: string;
}

export interface PublishResult {
  publicationId: string;
  url?: string;
  details: string;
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

/**
 * Inicializa una subida de video en 1 chunk (FILE_UPLOAD).
 * TikTok exige que `chunk_size === video_size` cuando `total_chunk_count === 1`.
 */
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
      chunk_size: options.videoSize,
      total_chunk_count: 1,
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
 * Sube el video binario al upload_url proporcionado por TikTok.
 */
async function uploadVideoToTikTok(
  uploadUrl: string,
  buffer: Buffer,
  mimeType: string
): Promise<void> {
  const res = await fetch(uploadUrl, {
    method: "PUT",
    headers: {
      "Content-Type": mimeType,
      "Content-Length": String(buffer.length),
      "Content-Range": `bytes 0-${buffer.length - 1}/${buffer.length}`,
    },
    body: new Uint8Array(buffer),
  });

  if (!res.ok) {
    const detail = await res.text().catch(() => "sin detalle");
    throw new Error(`TikTok upload falló (HTTP ${res.status}): ${detail.slice(0, 500)}`);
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
 * Publica un video en TikTok.
 */
export async function publishToTikTok(
  credentials: TikTokCredentials,
  options: {
    title: string;
    description?: string;
    videoBytes: string;
    mimeType?: string;
    privacyLevel?: "PUBLIC_TO_EVERYONE" | "MUTUAL_FOLLOW_FRIEND" | "SELF_ONLY";
  }
): Promise<PublishResult> {
  if (!credentials?.accessToken?.trim()) {
    throw new Error("Credenciales de TikTok inválidas: falta el accessToken.");
  }

  const title = (options?.title ?? "").trim();
  if (!title) throw new Error("El título del video no puede estar vacío.");

  const rawVideo = options?.videoBytes?.trim() || "";
  if (!rawVideo) throw new Error("El video no puede estar vacío.");
  if (/^data:image\//i.test(rawVideo) || /^https?:\/\//i.test(rawVideo)) {
    throw new Error(
      "TikTok requiere bytes de video en base64 (video/mp4, video/webm), no una imagen ni una URL."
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

  // Paso 1: inicializar subida con tamaño exacto de bytes
  const { uploadUrl, publishId } = await initVideoUpload(credentials, {
    title,
    description: options.description,
    privacyLevel: options.privacyLevel,
    videoSize: videoBuffer.length,
  });

  // Paso 2: subir video binario exacto
  await uploadVideoToTikTok(uploadUrl, videoBuffer, mimeType);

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
    details: `Video enviado a TikTok con publish_id ${publishId}. Estado: ${status}.`,
  };
}

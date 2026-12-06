/**
 * Publicación real en TikTok mediante TikTok Content Posting API.
 * Requiere un accessToken de TikTok Creator y el clientKey de la app.
 */

const TIKTOK_API_BASE = "https://open.tiktokapis.com/v2";

export interface TikTokCredentials {
  accessToken: string;
  clientKey: string;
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
 * Inicializa una subida de video a TikTok.
 * Devuelve el upload_url y el publish_id.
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
    videoSize?: number;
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
      video_size: options.videoSize || 0,
      chunk_size: 10000000, // 10MB chunks
      total_chunk_count: 1,
    },
  };

  const res = await fetch(url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${credentials.accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const detail = await readTikTokError(res);
    throw new Error(`TikTok init falló (HTTP ${res.status}): ${detail}`);
  }

  const data = await res.json();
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
  videoBytes: string
): Promise<void> {
  const buffer = Buffer.from(videoBytes, "base64");

  const res = await fetch(uploadUrl, {
    method: "PUT",
    headers: {
      "Content-Type": "video/mp4",
      "Content-Range": `bytes 0-${buffer.length - 1}/${buffer.length}`,
    },
    body: buffer,
  });

  if (!res.ok) {
    const detail = await res.text().catch(() => "sin detalle");
    throw new Error(`TikTok upload falló (HTTP ${res.status}): ${detail.slice(0, 500)}`);
  }
}

/**
 * Consulta el estado de una publicación.
 */
export async function checkTikTokPublishStatus(
  credentials: TikTokCredentials,
  publishId: string
): Promise<{ status: string; failReason?: string }> {
  const url = `${TIKTOK_API_BASE}/post/publish/status/${publishId}/`;

  const res = await fetch(url, {
    method: "GET",
    headers: {
      Authorization: `Bearer ${credentials.accessToken}`,
    },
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
 *
 * @param credentials.accessToken Token de TikTok Creator API
 * @param credentials.clientKey Client Key de la app de TikTok
 * @param options.title Título del video
 * @param options.description Descripción
 * @param options.videoBytes Video en base64 (sin prefijo data:)
 * @param options.privacyLevel PUBLIC_TO_EVERYONE | MUTUAL_FOLLOW_FRIEND | SELF_ONLY
 */
export async function publishToTikTok(
  credentials: TikTokCredentials,
  options: {
    title: string;
    description?: string;
    videoBytes: string;
    privacyLevel?: "PUBLIC_TO_EVERYONE" | "MUTUAL_FOLLOW_FRIEND" | "SELF_ONLY";
  }
): Promise<PublishResult> {
  if (!credentials?.accessToken?.trim()) {
    throw new Error("Credenciales de TikTok inválidas: falta el accessToken.");
  }
  if (!credentials?.clientKey?.trim()) {
    throw new Error("Credenciales de TikTok inválidas: falta el clientKey.");
  }

  const title = (options?.title ?? "").trim();
  if (!title) throw new Error("El título del video no puede estar vacío.");

  const videoBytes = options?.videoBytes?.trim();
  if (!videoBytes) throw new Error("El video no puede estar vacío.");

  // Paso 1: inicializar subida
  const { uploadUrl, publishId } = await initVideoUpload(credentials, {
    title,
    description: options.description,
    privacyLevel: options.privacyLevel,
    videoSize: Math.ceil((videoBytes.length * 3) / 4), // base64 → bytes aprox
  });

  // Paso 2: subir video
  await uploadVideoToTikTok(uploadUrl, videoBytes);

  // Paso 3: verificar estado (opcional, puede ser async)
  let status = "SEND_TO_USER_INBOX";
  try {
    const check = await checkTikTokPublishStatus(credentials, publishId);
    status = check.status;
  } catch {
    // Si falla el check, asumimos que se envió correctamente
  }

  return {
    publicationId: publishId,
    url: undefined, // TikTok no devuelve URL directa; el usuario debe revisar su app
    details: `Video enviado a TikTok con publish_id ${publishId}. Estado: ${status}. Revisa tu app de TikTok para confirmar.`,
  };
}

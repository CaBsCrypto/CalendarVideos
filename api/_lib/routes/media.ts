import type { VercelRequest, VercelResponse } from "@vercel/node";
import { put } from "@vercel/blob";
import { handleUpload, type HandleUploadBody } from "@vercel/blob/client";
import { getUserId, requireUserId } from "../auth.js";
import { enforceRateLimit } from "../rate-limit.js";

const ALLOWED_MEDIA_TYPES = [
  "video/mp4",
  "video/webm",
  "video/quicktime",
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
];

const MAX_CLIENT_UPLOAD_BYTES = 250 * 1024 * 1024; // 250 MB

export function blobAvailable(): boolean {
  return Boolean(process.env.BLOB_READ_WRITE_TOKEN);
}

function extFromMime(mimeType: string): string {
  const clean = mimeType.toLowerCase().split(";")[0].trim();
  switch (clean) {
    case "image/jpeg":
      return "jpg";
    case "image/png":
      return "png";
    case "image/webp":
      return "webp";
    case "image/gif":
      return "gif";
    case "video/mp4":
      return "mp4";
    case "video/webm":
      return "webm";
    case "video/quicktime":
      return "mov";
    default:
      return "bin";
  }
}

/**
 * Sube un data-url base64 (`data:image/png;base64,...`) a Vercel Blob
 * y devuelve una URL HTTPS pública accesible por Instagram, YouTube y TikTok.
 */
export async function uploadDataUrlToBlob(
  dataUrl: string,
  opts?: { prefix?: string; filename?: string }
): Promise<{ url: string; contentType: string; pathname: string }> {
  if (!blobAvailable()) {
    throw new Error(
      "Vercel Blob no está configurado (falta BLOB_READ_WRITE_TOKEN en el servidor)."
    );
  }

  const match = /^data:([^;]+);base64,(.+)$/i.exec((dataUrl || "").trim());
  if (!match) {
    throw new Error("Formato inválido: se esperaba un data URL en base64.");
  }

  const contentType = match[1].toLowerCase().trim();
  if (!ALLOWED_MEDIA_TYPES.includes(contentType)) {
    throw new Error(`Tipo MIME no permitido para publicación social: ${contentType}`);
  }

  const buffer = Buffer.from(match[2], "base64");
  if (buffer.length === 0) {
    throw new Error("El archivo base64 está vacío.");
  }

  const ext = extFromMime(contentType);
  const safeName = (opts?.filename || `media-${Date.now()}.${ext}`)
    .replace(/[^a-zA-Z0-9._-]/g, "_")
    .slice(0, 80);
  const prefix = (opts?.prefix || "media").replace(/[^a-zA-Z0-9/_-]/g, "");
  const pathname = `${prefix}/${safeName.includes(".") ? safeName : `${safeName}.${ext}`}`;

  const blob = await put(pathname, buffer, {
    access: "public",
    contentType,
    addRandomSuffix: true,
  });

  return { url: blob.url, contentType: blob.contentType, pathname: blob.pathname };
}

/**
 * POST /api/upload-token
 * Intercambio de token para client uploads directos al storage de Vercel Blob
 * (evita el límite de 4.5 MB de funciones serverless y permite videos de hasta 250 MB).
 */
export async function handleUploadToken(req: VercelRequest, res: VercelResponse) {
  if (!blobAvailable()) {
    res.status(503).json({
      error:
        "Vercel Blob no está configurado en el servidor (falta BLOB_READ_WRITE_TOKEN). Actívalo en Vercel Dashboard → Storage → Create → Blob.",
    });
    return;
  }

  const body = req.body as HandleUploadBody;

  try {
    const jsonResponse = await handleUpload({
      body,
      request: req,
      onBeforeGenerateToken: async (_pathname, _clientPayload) => {
        const userId = await getUserId(req);
        if (!userId) {
          throw new Error("UNAUTHORIZED: Inicia sesión con Privy para subir videos o imágenes a la nube.");
        }

        const ok = enforceRateLimit(req, res, {
          scope: "blob-upload",
          identifier: userId,
          limit: 30,
          windowMs: 5 * 60_000,
        });
        if (!ok) {
          throw new Error("RATE_LIMITED");
        }

        return {
          allowedContentTypes: ALLOWED_MEDIA_TYPES,
          maximumSizeInBytes: MAX_CLIENT_UPLOAD_BYTES,
          addRandomSuffix: true,
          tokenPayload: JSON.stringify({ userId }),
        };
      },
      onUploadCompleted: async ({ blob }) => {
        console.log(`[BLOB] Upload completed: ${blob.url}`);
      },
    });

    res.status(200).json(jsonResponse);
  } catch (error: any) {
    if (res.headersSent) return;
    const msg = error?.message || "No se pudo generar el token de subida.";
    if (msg.startsWith("UNAUTHORIZED:")) {
      res.status(401).json({ error: msg.replace("UNAUTHORIZED:", "").trim() });
      return;
    }
    res.status(400).json({ error: msg });
  }
}

/**
 * POST /api/upload-media
 * Sube una imagen base64 (ej. generada por IA) a Vercel Blob para obtener URL HTTPS pública.
 */
export async function handleUploadMedia(req: VercelRequest, res: VercelResponse) {
  const userId = await requireUserId(req, res);
  if (!userId) return;

  if (!blobAvailable()) {
    res.status(503).json({
      error:
        "Vercel Blob no está configurado en el servidor (falta BLOB_READ_WRITE_TOKEN). Actívalo en Vercel Dashboard → Storage → Create → Blob.",
    });
    return;
  }

  const rateOk = enforceRateLimit(req, res, {
    scope: "blob-dataurl",
    identifier: userId,
    limit: 30,
    windowMs: 5 * 60_000,
  });
  if (!rateOk) return;

  const { dataUrl, filename } = req.body || {};
  if (!dataUrl || typeof dataUrl !== "string") {
    res.status(400).json({ error: "El campo 'dataUrl' es obligatorio." });
    return;
  }

  try {
    const result = await uploadDataUrlToBlob(dataUrl, {
      prefix: `users/${userId.replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 32)}`,
      filename,
    });
    res.json(result);
  } catch (error: any) {
    res.status(400).json({ error: error.message || "Error subiendo archivo a Vercel Blob." });
  }
}

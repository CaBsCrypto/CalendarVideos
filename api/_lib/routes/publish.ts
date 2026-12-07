import type { VercelRequest, VercelResponse } from "@vercel/node";
import { getUserId, isPrivyConfigured } from "../auth.js";
import { dbAvailable, sql } from "../db.js";
import { decryptCredentials } from "../crypto.js";
import { enforceRateLimit, getClientIp } from "../rate-limit.js";
import { isDemoCredentials, publishToSocialPlatform } from "../social/publisher.js";

type Handler = (req: VercelRequest, res: VercelResponse) => Promise<void>;

// ── PUBLISH CONTENT TO SOCIAL MEDIA ──
export const handlePublishContent: Handler = async (req, res) => {
  const userId = await getUserId(req);
  const rateOk = enforceRateLimit(req, res, {
    scope: userId ? "publish-user" : "publish-anon",
    identifier: userId || getClientIp(req),
    limit: userId ? 30 : 10,
    windowMs: 60_000,
  });
  if (!rateOk) return;

  const { itemId, title, body, platform, format, accountId, videoBytes, videoMimeType, imageUrl, videoUrl } =
    req.body || {};
  let credentials: Record<string, any> | null = req.body?.credentials || null;
  let accountName: string | null = req.body?.accountName || null;

  if (!body) {
    res.status(400).json({ error: "El cuerpo del contenido es obligatorio para publicar." });
    return;
  }
  if (!platform) {
    res.status(400).json({ error: "El campo 'platform' es obligatorio para publicar." });
    return;
  }

  // Si el usuario está autenticado y no envía credenciales explícitas, las cargamos y
  // desciframos directamente desde Neon en el servidor (nunca viajan en claro al navegador).
  const hasInlineCreds = Boolean(credentials && Object.keys(credentials).length > 0);
  if (userId && !hasInlineCreds && dbAvailable()) {
    try {
      const accountRows = accountId
        ? await sql`
            SELECT * FROM connected_accounts
            WHERE id = ${accountId} AND user_id = ${userId} AND is_enabled = true
            LIMIT 1`
        : await sql`
            SELECT * FROM connected_accounts
            WHERE user_id = ${userId} AND platform = ${platform} AND is_enabled = true
            LIMIT 1`;
      if (accountRows[0]) {
        credentials = decryptCredentials(accountRows[0].credentials);
        accountName = accountName || accountRows[0].channel_name || null;
      }
    } catch (err: any) {
      res.status(500).json({
        status: "error",
        message: "Error cargando credenciales del servidor: " + err.message,
      });
      return;
    }
  }

  // Seguridad: sin sesión Privy válida, solo se permiten tokens sandbox DEMO_
  // cuando Privy está configurado en el servidor.
  if (!userId && isPrivyConfigured() && !isDemoCredentials(credentials)) {
    res.status(401).json({
      status: "error",
      message: "Debes iniciar sesión para publicar con credenciales reales en redes sociales.",
    });
    return;
  }

  console.log(
    `[API] Attempting to publish post ID: ${itemId} to platform: ${platform} (authed=${Boolean(userId)})...`
  );

  try {
    const result = await publishToSocialPlatform({
      platform,
      title,
      body,
      format,
      accountName,
      credentials,
      videoBytes,
      videoMimeType,
      imageUrl,
      videoUrl,
      allowDemo: true,
    });

    res.json({
      status: "success",
      publicationId: result.publicationId,
      url: result.url,
      details: result.details,
      timestamp: new Date().toISOString(),
    });
  } catch (error: any) {
    console.error(`[PUBLISH ERROR] Fail: ${error.message}`);
    res.status(400).json({
      status: "error",
      message: error.message,
      details:
        "No se pudo realizar la publicación en redes sociales. Comprueba los parámetros de configuración de tus APIs en la sección de Conexiones.",
    });
  }
};

import type { VercelRequest, VercelResponse } from "@vercel/node";
import { sql, requireDb } from "../db.js";
import { decryptCredentials } from "../crypto.js";
import { publishToTwitter, type TwitterCredentials } from "../social/twitter.js";
import { publishToLinkedIn, type LinkedInCredentials } from "../social/linkedin.js";
import { publishToYouTube, type YouTubeCredentials } from "../social/youtube.js";
import { publishToInstagram, type InstagramCredentials } from "../social/instagram.js";
import { publishToTikTok, type TikTokCredentials } from "../social/tiktok.js";

export async function handleCronPublishDue(req: VercelRequest, res: VercelResponse) {
  const cronSecret = process.env.CRON_SECRET;
  const auth = req.headers.authorization;
  const token = auth?.startsWith("Bearer ") ? auth.slice(7) : "";
  if (!cronSecret || token !== cronSecret) {
    res.status(401).json({ error: "No autorizado" });
    return;
  }
  if (!requireDb(res)) return;

  const now = new Date();
  const today = now.toISOString().slice(0, 10);
  const currentTime = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;

  const items = await sql`
    SELECT * FROM content_items
    WHERE status = 'scheduled'
      AND (date < ${today} OR (date = ${today} AND time <= ${currentTime}))
    ORDER BY date ASC, time ASC
  `;

  const results: { itemId: string; title: string; platform: string; status: string; message: string }[] = [];

  for (const item of items) {
    const { id, title, platform, body, user_id } = item;
    try {
      const accountRows = await sql`
        SELECT * FROM connected_accounts
        WHERE user_id = ${user_id} AND platform = ${platform} AND is_enabled = true
        LIMIT 1
      `;
      const account = accountRows[0];
      if (!account) {
        results.push({ itemId: id, title, platform, status: "skipped", message: "No hay cuenta conectada activa" });
        continue;
      }

      const credentials: Record<string, any> = decryptCredentials(account.credentials);
      let pubId = "";

      if (platform === "twitter") {
        const result = await publishToTwitter(credentials as TwitterCredentials, { text: body || "" });
        pubId = result.publicationId;
      } else if (platform === "linkedin") {
        const result = await publishToLinkedIn(credentials as LinkedInCredentials, { text: body || "" });
        pubId = result.publicationId;
      } else if (platform === "youtube") {
        const { image_bytes } = item;
        if (!image_bytes) {
          results.push({ itemId: id, title, platform, status: "skipped", message: "YouTube requiere videoBytes (no disponible en cron)" });
          continue;
        }
        const result = await publishToYouTube(credentials as YouTubeCredentials, {
          title: title || "Video sin título",
          description: body || "",
          videoBytes: image_bytes,
          privacyStatus: "private",
        });
        pubId = result.publicationId;
      } else if (platform === "tiktok") {
        const { image_bytes } = item;
        if (!image_bytes) {
          results.push({ itemId: id, title, platform, status: "skipped", message: "TikTok requiere videoBytes (no disponible en cron)" });
          continue;
        }
        const result = await publishToTikTok(credentials as TikTokCredentials, {
          title: title || "Video sin título",
          description: body || "",
          videoBytes: image_bytes,
          privacyLevel: "SELF_ONLY",
        });
        pubId = result.publicationId;
      } else if (platform === "instagram") {
        const { image_bytes } = item;
        if (!image_bytes) {
          results.push({ itemId: id, title, platform, status: "skipped", message: "Instagram requiere imageUrl/videoUrl pública (no disponible en cron)" });
          continue;
        }
        // Nota: Instagram requiere URL pública, no base64. Esto fallará a menos que
        // el usuario haya subido la imagen a un CDN primero.
        const result = await publishToInstagram(credentials as InstagramCredentials, {
          caption: body || "",
          imageUrl: image_bytes, // Esto no funcionará si es base64; se requiere URL
        });
        pubId = result.publicationId;
      } else {
        results.push({ itemId: id, title, platform, status: "skipped", message: `Plataforma ${platform} no soportada en cron` });
        continue;
      }

      await sql`UPDATE content_items SET status = 'published', updated_at = now() WHERE id = ${id}`;

      const logId = `cron-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      await sql`
        INSERT INTO publishing_logs (id, user_id, item_id, post_title, platform, status, message, timestamp, publication_id, account_name)
        VALUES (${logId}, ${user_id}, ${id}, ${title || ""}, ${platform}, 'success',
          ${`Publicado automáticamente por cron en ${platform}`}, ${now.toISOString()}, ${pubId}, ${account.channel_name})
      `;

      results.push({ itemId: id, title, platform, status: "published", message: `Publicado como ${pubId}` });
    } catch (err: any) {
      const logId = `cron-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      await sql`
        INSERT INTO publishing_logs (id, user_id, item_id, post_title, platform, status, message, timestamp, technical_details)
        VALUES (${logId}, ${user_id}, ${id}, ${title || ""}, ${platform}, 'error',
          ${`Error en publicación automática: ${err.message}`}, ${now.toISOString()}, ${err.message})
      `;
      results.push({ itemId: id, title, platform, status: "error", message: err.message });
    }
  }

  res.json({ processed: items.length, results });
}

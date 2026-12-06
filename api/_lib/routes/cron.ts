import type { VercelRequest, VercelResponse } from "@vercel/node";
import { sql, requireDb } from "../db.js";
import { decryptCredentials } from "../crypto.js";
import { publishToTwitter, type TwitterCredentials } from "../social/twitter.js";
import { publishToLinkedIn, type LinkedInCredentials } from "../social/linkedin.js";
import { publishToYouTube, type YouTubeCredentials } from "../social/youtube.js";
import { publishToInstagram, type InstagramCredentials } from "../social/instagram.js";
import { publishToTikTok, type TikTokCredentials } from "../social/tiktok.js";

const MAX_ITEMS_PER_RUN = 50;

/**
 * Formatea `now` en la zona horaria indicada como `{ date: "YYYY-MM-DD", time: "HH:MM" }`.
 * Evita mezclar fecha UTC con hora local del servidor.
 */
export function getDateTimeInZone(
  now: Date,
  timeZone: string = process.env.DEFAULT_TIMEZONE || "UTC"
): { date: string; time: string } {
  let tz = timeZone || "UTC";
  try {
    const parts = new Intl.DateTimeFormat("en-CA", {
      timeZone: tz,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    }).formatToParts(now);

    const map = Object.fromEntries(parts.map((p) => [p.type, p.value]));
    const hour = map.hour === "24" ? "00" : map.hour;
    return {
      date: `${map.year}-${map.month}-${map.day}`,
      time: `${hour}:${map.minute}`,
    };
  } catch {
    // Fallback seguro a UTC si la zona horaria no es válida
    const iso = now.toISOString();
    return { date: iso.slice(0, 10), time: iso.slice(11, 16) };
  }
}

/**
 * Determina si una publicación programada (`date`, `time`) ya venció respecto a `now`
 * dentro de la zona horaria objetivo.
 */
export function isItemDue(
  itemDate: string,
  itemTime: string | null | undefined,
  now: Date,
  timeZone?: string
): boolean {
  if (!itemDate || !/^\d{4}-\d{2}-\d{2}$/.test(itemDate)) return false;
  const scheduledTime = itemTime && /^\d{2}:\d{2}$/.test(itemTime) ? itemTime : "10:00";
  const current = getDateTimeInZone(now, timeZone);
  return itemDate < current.date || (itemDate === current.date && scheduledTime <= current.time);
}

function isPublicHttpUrl(value: unknown): value is string {
  return typeof value === "string" && /^https?:\/\//i.test(value.trim());
}

function isVideoDataUrl(value: unknown): value is string {
  return typeof value === "string" && /^data:video\/[^;]+;base64,/i.test(value.trim());
}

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
  const defaultTz = process.env.DEFAULT_TIMEZONE || "UTC";

  const scheduledItems = await sql`
    SELECT * FROM content_items
    WHERE status = 'scheduled'
    ORDER BY date ASC, time ASC
    LIMIT ${MAX_ITEMS_PER_RUN}
  `;

  const dueItems = scheduledItems.filter((item: any) =>
    isItemDue(item.date, item.time, now, item.timezone || defaultTz)
  );

  const results: { itemId: string; title: string; platform: string; status: string; message: string }[] = [];

  for (const item of dueItems) {
    const { id, title, platform, format, body, user_id } = item;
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
        const result = await publishToTwitter(credentials as TwitterCredentials, {
          text: body || "",
          isThread: format === "thread",
        });
        pubId = result.publicationId;
      } else if (platform === "linkedin") {
        const result = await publishToLinkedIn(credentials as LinkedInCredentials, {
          text: body || "",
        });
        pubId = result.publicationId;
      } else if (platform === "youtube") {
        const videoBytes = item.video_bytes || (isVideoDataUrl(item.image_bytes) ? item.image_bytes : null);
        if (!videoBytes) {
          results.push({
            itemId: id,
            title,
            platform,
            status: "skipped",
            message: "YouTube requiere archivo de video (videoBytes); las imágenes no son válidas en cron",
          });
          continue;
        }
        const result = await publishToYouTube(credentials as YouTubeCredentials, {
          title: title || "Video sin título",
          description: body || "",
          videoBytes,
          privacyStatus: "private",
        });
        pubId = result.publicationId;
      } else if (platform === "tiktok") {
        const videoBytes = item.video_bytes || (isVideoDataUrl(item.image_bytes) ? item.image_bytes : null);
        if (!videoBytes) {
          results.push({
            itemId: id,
            title,
            platform,
            status: "skipped",
            message: "TikTok requiere archivo de video (videoBytes); las imágenes no son válidas en cron",
          });
          continue;
        }
        const result = await publishToTikTok(credentials as TikTokCredentials, {
          title: title || "Video sin título",
          description: body || "",
          videoBytes,
          privacyLevel: "SELF_ONLY",
        });
        pubId = result.publicationId;
      } else if (platform === "instagram") {
        const videoUrl = isPublicHttpUrl(item.video_url) ? item.video_url : undefined;
        const imageUrl = !videoUrl && isPublicHttpUrl(item.image_bytes) ? item.image_bytes : undefined;
        if (!imageUrl && !videoUrl) {
          results.push({
            itemId: id,
            title,
            platform,
            status: "skipped",
            message: "Instagram requiere imageUrl o videoUrl pública HTTPS (no base64) para auto-publicar",
          });
          continue;
        }
        const result = await publishToInstagram(credentials as InstagramCredentials, {
          caption: body || "",
          imageUrl,
          videoUrl,
        });
        pubId = result.publicationId;
      } else {
        results.push({
          itemId: id,
          title,
          platform,
          status: "skipped",
          message: `Plataforma ${platform} no soportada en cron`,
        });
        continue;
      }

      await sql`
        UPDATE content_items
        SET status = 'published', updated_at = now()
        WHERE id = ${id} AND user_id = ${user_id}
      `;

      const logId = `cron-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      await sql`
        INSERT INTO publishing_logs (id, user_id, item_id, post_title, platform, status, message, timestamp, publication_id, account_name)
        VALUES (${logId}, ${user_id}, ${id}, ${title || ""}, ${platform}, 'success',
          ${`Publicado automáticamente por cron en ${platform}`}, ${now.toISOString()}, ${pubId}, ${account.channel_name})
      `;

      results.push({ itemId: id, title, platform, status: "published", message: `Publicado como ${pubId}` });
    } catch (err: any) {
      // Mover a 'needs_review' para evitar reintentos infinitos y alertar al usuario en la UI
      await sql`
        UPDATE content_items
        SET status = 'needs_review', updated_at = now()
        WHERE id = ${id} AND user_id = ${user_id}
      `.catch(console.error);

      const logId = `cron-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      await sql`
        INSERT INTO publishing_logs (id, user_id, item_id, post_title, platform, status, message, timestamp, technical_details)
        VALUES (${logId}, ${user_id}, ${id}, ${title || ""}, ${platform}, 'error',
          ${`Error en publicación automática (movido a revisión): ${err.message}`}, ${now.toISOString()}, ${err.message})
      `;
      results.push({ itemId: id, title, platform, status: "error", message: err.message });
    }
  }

  res.json({
    timezone: defaultTz,
    checked: scheduledItems.length,
    processed: dueItems.length,
    results,
  });
}

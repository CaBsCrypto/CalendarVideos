import type { VercelRequest, VercelResponse } from "@vercel/node";
import { sql } from "../db.js";
import { requireUserId } from "../auth.js";

type Handler = (req: VercelRequest, res: VercelResponse) => Promise<void>;

// ── Mappers fila DB (snake_case) ↔ frontend (camelCase) ──

function rowToItem(r: any) {
  return {
    id: r.id,
    title: r.title,
    idea: r.idea,
    platform: r.platform,
    format: r.format,
    tone: r.tone,
    framework: r.framework,
    date: r.date,
    time: r.time ?? "10:00",
    status: r.status,
    body: r.body,
    imagePrompt: r.image_prompt ?? undefined,
    imageBytes: r.image_bytes ?? undefined,
    tips: r.tips ?? [],
    titleOptions: r.title_options ?? [],
    isLocked: r.is_locked ?? false,
    reachEstimate: r.reach_estimate ?? undefined,
    likesEstimate: r.likes_estimate ?? undefined,
    sharesEstimate: r.shares_estimate ?? undefined,
    assignedTo: r.assigned_to ?? undefined,
    comments: r.comments ?? [],
    channelId: r.channel_id ?? undefined,
    order: r.sort_order ?? 0,
    tags: r.tags ?? [],
    publicationChecklist: r.publication_checklist ?? {},
  };
}

function rowToVersion(r: any) {
  return {
    id: r.id,
    userId: r.user_id,
    itemId: r.item_id,
    title: r.title,
    idea: r.idea,
    body: r.body,
    platform: r.platform,
    format: r.format,
    tone: r.tone,
    tips: r.tips ?? [],
    titleOptions: r.title_options ?? [],
    savedAt: r.saved_at,
    versionLabel: r.version_label ?? undefined,
  };
}

function rowToAsset(r: any) {
  return {
    id: r.id,
    url: r.url,
    prompt: r.prompt,
    createdAt: r.created_at,
    associatedPostId: r.associated_post_id ?? undefined,
    associatedPostTitle: r.associated_post_title ?? undefined,
  };
}

function rowToChannel(r: any) {
  return {
    id: r.id,
    name: r.name,
    color: r.color,
    description: r.description ?? undefined,
    userId: r.user_id,
  };
}

function rowToAccount(r: any) {
  return {
    id: r.id,
    platform: r.platform,
    channelName: r.channel_name,
    avatarUrl: r.avatar_url ?? undefined,
    connectedAt: r.connected_at,
    isEnabled: r.is_enabled ?? true,
    userId: r.user_id,
    credentials: r.credentials ?? {},
  };
}

function rowToLog(r: any) {
  return {
    id: r.id,
    itemId: r.item_id,
    postTitle: r.post_title,
    platform: r.platform,
    status: r.status,
    message: r.message,
    timestamp: r.timestamp,
    publicationId: r.publication_id ?? undefined,
    technicalDetails: r.technical_details ?? undefined,
    accountName: r.account_name ?? undefined,
  };
}

// ── ITEMS ──
export const handleItems: Handler = async (req, res) => {
  const userId = await requireUserId(req, res);
  if (!userId) return;

  if (req.method === "GET") {
    const rows = await sql`SELECT * FROM content_items WHERE user_id = ${userId} ORDER BY date ASC, sort_order ASC`;
    res.json(rows.map(rowToItem));
    return;
  }

  if (req.method === "POST") {
    const i = req.body;
    if (!i?.id) { res.status(400).json({ error: "Falta id del item" }); return; }
    await sql`
      INSERT INTO content_items (id, user_id, title, idea, platform, format, tone, framework, date, time, status, body,
        image_prompt, image_bytes, tips, title_options, is_locked, reach_estimate, likes_estimate, shares_estimate,
        assigned_to, comments, channel_id, sort_order, tags, publication_checklist, updated_at)
      VALUES (${i.id}, ${userId}, ${i.title || ""}, ${i.idea || ""}, ${i.platform || "linkedin"}, ${i.format || "post"},
        ${i.tone || ""}, ${i.framework || ""}, ${i.date || ""}, ${i.time ?? "10:00"}, ${i.status || "idea"}, ${i.body || ""},
        ${i.imagePrompt ?? null}, ${i.imageBytes ?? null}, ${JSON.stringify(i.tips ?? [])}, ${JSON.stringify(i.titleOptions ?? [])},
        ${i.isLocked ?? false}, ${i.reachEstimate ?? null}, ${i.likesEstimate ?? null}, ${i.sharesEstimate ?? null},
        ${i.assignedTo ?? null}, ${JSON.stringify(i.comments ?? [])}, ${i.channelId ?? null}, ${i.order ?? 0},
        ${JSON.stringify(i.tags ?? [])}, ${JSON.stringify(i.publicationChecklist ?? {})}, now())
      ON CONFLICT (id) DO UPDATE SET
        title = EXCLUDED.title, idea = EXCLUDED.idea, platform = EXCLUDED.platform, format = EXCLUDED.format,
        tone = EXCLUDED.tone, framework = EXCLUDED.framework, date = EXCLUDED.date, time = EXCLUDED.time, status = EXCLUDED.status,
        body = EXCLUDED.body, image_prompt = EXCLUDED.image_prompt, image_bytes = EXCLUDED.image_bytes,
        tips = EXCLUDED.tips, title_options = EXCLUDED.title_options, is_locked = EXCLUDED.is_locked,
        reach_estimate = EXCLUDED.reach_estimate, likes_estimate = EXCLUDED.likes_estimate,
        shares_estimate = EXCLUDED.shares_estimate, assigned_to = EXCLUDED.assigned_to, comments = EXCLUDED.comments,
        channel_id = EXCLUDED.channel_id, sort_order = EXCLUDED.sort_order, tags = EXCLUDED.tags,
        publication_checklist = EXCLUDED.publication_checklist, updated_at = now()`;
    res.json({ ok: true, id: i.id });
    return;
  }

  if (req.method === "DELETE") {
    const id = req.query.id as string;
    if (!id) { res.status(400).json({ error: "Falta ?id" }); return; }
    await sql`DELETE FROM content_items WHERE id = ${id} AND user_id = ${userId}`;
    res.json({ ok: true });
    return;
  }

  res.status(405).json({ error: "Método no permitido" });
};

// ── VERSIONS ──
export const handleVersions: Handler = async (req, res) => {
  const userId = await requireUserId(req, res);
  if (!userId) return;

  if (req.method === "GET") {
    const itemId = req.query.itemId as string;
    if (!itemId) { res.status(400).json({ error: "Falta ?itemId" }); return; }
    const rows = await sql`SELECT * FROM content_versions WHERE item_id = ${itemId} AND user_id = ${userId} ORDER BY saved_at DESC`;
    res.json(rows.map(rowToVersion));
    return;
  }

  if (req.method === "POST") {
    const v = req.body;
    if (!v?.id || !v?.itemId) { res.status(400).json({ error: "Faltan id / itemId" }); return; }
    await sql`
      INSERT INTO content_versions (id, item_id, user_id, title, idea, body, platform, format, tone, tips, title_options, saved_at, version_label)
      VALUES (${v.id}, ${v.itemId}, ${userId}, ${v.title || ""}, ${v.idea || ""}, ${v.body || ""}, ${v.platform || ""},
        ${v.format || ""}, ${v.tone || ""}, ${JSON.stringify(v.tips ?? [])}, ${JSON.stringify(v.titleOptions ?? [])},
        ${v.savedAt || ""}, ${v.versionLabel ?? null})
      ON CONFLICT (id) DO UPDATE SET
        title = EXCLUDED.title, idea = EXCLUDED.idea, body = EXCLUDED.body, platform = EXCLUDED.platform,
        format = EXCLUDED.format, tone = EXCLUDED.tone, tips = EXCLUDED.tips, title_options = EXCLUDED.title_options,
        saved_at = EXCLUDED.saved_at, version_label = EXCLUDED.version_label`;
    res.json({ ok: true, id: v.id });
    return;
  }

  if (req.method === "DELETE") {
    const id = req.query.id as string;
    if (!id) { res.status(400).json({ error: "Falta ?id" }); return; }
    await sql`DELETE FROM content_versions WHERE id = ${id} AND user_id = ${userId}`;
    res.json({ ok: true });
    return;
  }

  res.status(405).json({ error: "Método no permitido" });
};

// ── MEDIA ASSETS ──
export const handleAssets: Handler = async (req, res) => {
  const userId = await requireUserId(req, res);
  if (!userId) return;

  if (req.method === "GET") {
    const rows = await sql`SELECT * FROM media_assets WHERE user_id = ${userId} ORDER BY created_at DESC`;
    res.json(rows.map(rowToAsset));
    return;
  }

  if (req.method === "POST") {
    const a = req.body;
    if (!a?.id) { res.status(400).json({ error: "Falta id del asset" }); return; }
    await sql`
      INSERT INTO media_assets (id, user_id, url, prompt, created_at, associated_post_id, associated_post_title)
      VALUES (${a.id}, ${userId}, ${a.url || ""}, ${a.prompt || ""}, ${a.createdAt || ""}, ${a.associatedPostId ?? null}, ${a.associatedPostTitle ?? null})
      ON CONFLICT (id) DO UPDATE SET
        url = EXCLUDED.url, prompt = EXCLUDED.prompt,
        associated_post_id = EXCLUDED.associated_post_id, associated_post_title = EXCLUDED.associated_post_title`;
    res.json({ ok: true, id: a.id });
    return;
  }

  if (req.method === "DELETE") {
    const id = req.query.id as string;
    if (!id) { res.status(400).json({ error: "Falta ?id" }); return; }
    await sql`DELETE FROM media_assets WHERE id = ${id} AND user_id = ${userId}`;
    res.json({ ok: true });
    return;
  }

  res.status(405).json({ error: "Método no permitido" });
};

// ── CONTENT CHANNELS ──
export const handleChannels: Handler = async (req, res) => {
  const userId = await requireUserId(req, res);
  if (!userId) return;

  if (req.method === "GET") {
    const rows = await sql`SELECT * FROM content_channels WHERE user_id = ${userId}`;
    res.json(rows.map(rowToChannel));
    return;
  }

  if (req.method === "POST") {
    const c = req.body;
    if (!c?.id) { res.status(400).json({ error: "Falta id del canal" }); return; }
    await sql`
      INSERT INTO content_channels (id, user_id, name, color, description)
      VALUES (${c.id}, ${userId}, ${c.name || ""}, ${c.color || "#6366f1"}, ${c.description ?? null})
      ON CONFLICT (id) DO UPDATE SET
        name = EXCLUDED.name, color = EXCLUDED.color, description = EXCLUDED.description`;
    res.json({ ok: true, id: c.id });
    return;
  }

  if (req.method === "DELETE") {
    const id = req.query.id as string;
    if (!id) { res.status(400).json({ error: "Falta ?id" }); return; }
    await sql`DELETE FROM content_channels WHERE id = ${id} AND user_id = ${userId}`;
    res.json({ ok: true });
    return;
  }

  res.status(405).json({ error: "Método no permitido" });
};

// ── TEAM MEMBERS ──
export const handleTeam: Handler = async (req, res) => {
  const userId = await requireUserId(req, res);
  if (!userId) return;

  if (req.method === "GET") {
    const rows = await sql`SELECT name FROM team_members WHERE user_id = ${userId}`;
    res.json(rows.map((r: any) => r.name));
    return;
  }

  if (req.method === "POST") {
    const { name } = req.body || {};
    if (!name) { res.status(400).json({ error: "Falta name" }); return; }
    const id = `m-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    await sql`
      INSERT INTO team_members (id, user_id, name) VALUES (${id}, ${userId}, ${name})
      ON CONFLICT (id) DO NOTHING`;
    res.json({ ok: true, id });
    return;
  }

  if (req.method === "DELETE") {
    const name = req.query.name as string;
    if (!name) { res.status(400).json({ error: "Falta ?name" }); return; }
    await sql`DELETE FROM team_members WHERE name = ${name} AND user_id = ${userId}`;
    res.json({ ok: true });
    return;
  }

  res.status(405).json({ error: "Método no permitido" });
};

// ── CONNECTED ACCOUNTS ──
export const handleAccounts: Handler = async (req, res) => {
  const userId = await requireUserId(req, res);
  if (!userId) return;

  if (req.method === "GET") {
    const rows = await sql`SELECT * FROM connected_accounts WHERE user_id = ${userId}`;
    res.json(rows.map(rowToAccount));
    return;
  }

  if (req.method === "POST") {
    const a = req.body;
    if (!a?.id) { res.status(400).json({ error: "Falta id de la cuenta" }); return; }
    await sql`
      INSERT INTO connected_accounts (id, user_id, platform, channel_name, avatar_url, connected_at, is_enabled, credentials)
      VALUES (${a.id}, ${userId}, ${a.platform || ""}, ${a.channelName || ""}, ${a.avatarUrl ?? null},
        ${a.connectedAt || ""}, ${a.isEnabled ?? true}, ${JSON.stringify(a.credentials ?? {})})
      ON CONFLICT (id) DO UPDATE SET
        platform = EXCLUDED.platform, channel_name = EXCLUDED.channel_name, avatar_url = EXCLUDED.avatar_url,
        is_enabled = EXCLUDED.is_enabled, credentials = EXCLUDED.credentials`;
    res.json({ ok: true, id: a.id });
    return;
  }

  if (req.method === "DELETE") {
    const id = req.query.id as string;
    if (!id) { res.status(400).json({ error: "Falta ?id" }); return; }
    await sql`DELETE FROM connected_accounts WHERE id = ${id} AND user_id = ${userId}`;
    res.json({ ok: true });
    return;
  }

  res.status(405).json({ error: "Método no permitido" });
};

// ── PUBLISHING LOGS ──
export const handleLogs: Handler = async (req, res) => {
  const userId = await requireUserId(req, res);
  if (!userId) return;

  if (req.method === "GET") {
    const rows = await sql`SELECT * FROM publishing_logs WHERE user_id = ${userId} ORDER BY timestamp DESC LIMIT 200`;
    res.json(rows.map(rowToLog));
    return;
  }

  if (req.method === "POST") {
    const l = req.body;
    const id = l?.id || `log-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    await sql`
      INSERT INTO publishing_logs (id, user_id, item_id, post_title, platform, status, message, timestamp, publication_id, technical_details, account_name)
      VALUES (${id}, ${userId}, ${l.itemId || ""}, ${l.postTitle || ""}, ${l.platform || ""}, ${l.status || "pending"},
        ${l.message || ""}, ${l.timestamp || new Date().toISOString()}, ${l.publicationId ?? null},
        ${l.technicalDetails ?? null}, ${l.accountName ?? null})`;
    res.json({ ok: true, id });
    return;
  }

  if (req.method === "DELETE") {
    // Limpia todo el historial del usuario
    await sql`DELETE FROM publishing_logs WHERE user_id = ${userId}`;
    res.json({ ok: true });
    return;
  }

  res.status(405).json({ error: "Método no permitido" });
};

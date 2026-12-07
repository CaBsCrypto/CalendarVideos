import fs from "node:fs";
import path from "node:path";
import type { VercelRequest, VercelResponse } from "@vercel/node";
import { sql, requireDb } from "../db.js";

/**
 * Divide un archivo SQL en sentencias individuales limpiando comentarios `--`.
 * Compartido entre db/schema.sql y el endpoint /api/run-schema.
 */
export function splitSqlStatements(sqlText: string): string[] {
  const cleaned = sqlText
    .replace(/\r\n/g, "\n")
    .split("\n")
    .filter((l) => !l.trim().startsWith("--"))
    .join("\n");
  return cleaned
    .split(/;\s*(?:\n|$)/)
    .map((s) => s.trim())
    .filter(Boolean);
}

// DDL embebida de respaldo (idéntica a db/schema.sql por si la lambda no incluye db/).
export const EMBEDDED_STATEMENTS: string[] = [
  `CREATE TABLE IF NOT EXISTS content_items (
  id                   TEXT PRIMARY KEY,
  user_id              TEXT NOT NULL,
  title                TEXT NOT NULL DEFAULT '',
  idea                 TEXT NOT NULL DEFAULT '',
  platform             TEXT NOT NULL DEFAULT 'linkedin',
  format               TEXT NOT NULL DEFAULT 'post',
  tone                 TEXT NOT NULL DEFAULT '',
  framework            TEXT NOT NULL DEFAULT '',
  date                 TEXT NOT NULL DEFAULT '',
  time                 TEXT NOT NULL DEFAULT '10:00',
  status               TEXT NOT NULL DEFAULT 'idea',
  body                 TEXT NOT NULL DEFAULT '',
  image_prompt         TEXT,
  image_bytes          TEXT,
  video_url            TEXT,
  tips                 JSONB NOT NULL DEFAULT '[]'::jsonb,
  title_options        JSONB NOT NULL DEFAULT '[]'::jsonb,
  is_locked            BOOLEAN NOT NULL DEFAULT false,
  reach_estimate       INTEGER,
  likes_estimate       INTEGER,
  shares_estimate      INTEGER,
  assigned_to          TEXT,
  comments             JSONB NOT NULL DEFAULT '[]'::jsonb,
  channel_id           TEXT,
  sort_order           INTEGER NOT NULL DEFAULT 0,
  tags                 JSONB NOT NULL DEFAULT '[]'::jsonb,
  publication_checklist JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at           TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at           TIMESTAMPTZ NOT NULL DEFAULT now()
)`,
  `CREATE INDEX IF NOT EXISTS idx_content_items_user ON content_items(user_id)`,
  `CREATE TABLE IF NOT EXISTS content_versions (
  id            TEXT PRIMARY KEY,
  item_id       TEXT NOT NULL REFERENCES content_items(id) ON DELETE CASCADE,
  user_id       TEXT NOT NULL,
  title         TEXT NOT NULL DEFAULT '',
  idea          TEXT NOT NULL DEFAULT '',
  body          TEXT NOT NULL DEFAULT '',
  platform      TEXT NOT NULL DEFAULT '',
  format        TEXT NOT NULL DEFAULT '',
  tone          TEXT NOT NULL DEFAULT '',
  tips          JSONB NOT NULL DEFAULT '[]'::jsonb,
  title_options JSONB NOT NULL DEFAULT '[]'::jsonb,
  saved_at      TEXT NOT NULL DEFAULT '',
  version_label TEXT
)`,
  `CREATE INDEX IF NOT EXISTS idx_content_versions_item ON content_versions(item_id)`,
  `CREATE TABLE IF NOT EXISTS media_assets (
  id                    TEXT PRIMARY KEY,
  user_id               TEXT NOT NULL,
  url                   TEXT NOT NULL,
  prompt                TEXT NOT NULL DEFAULT '',
  created_at            TEXT NOT NULL DEFAULT '',
  associated_post_id    TEXT,
  associated_post_title TEXT
)`,
  `CREATE INDEX IF NOT EXISTS idx_media_assets_user ON media_assets(user_id)`,
  `CREATE TABLE IF NOT EXISTS team_members (
  id      TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  name    TEXT NOT NULL
)`,
  `CREATE INDEX IF NOT EXISTS idx_team_members_user ON team_members(user_id)`,
  `CREATE UNIQUE INDEX IF NOT EXISTS idx_team_members_user_name ON team_members(user_id, name)`,
  `CREATE TABLE IF NOT EXISTS content_channels (
  id          TEXT PRIMARY KEY,
  user_id     TEXT NOT NULL,
  name        TEXT NOT NULL,
  color       TEXT NOT NULL DEFAULT 'indigo',
  description TEXT
)`,
  `CREATE INDEX IF NOT EXISTS idx_content_channels_user ON content_channels(user_id)`,
  `CREATE TABLE IF NOT EXISTS connected_accounts (
  id           TEXT PRIMARY KEY,
  user_id      TEXT NOT NULL,
  platform     TEXT NOT NULL,
  channel_name TEXT NOT NULL DEFAULT '',
  avatar_url   TEXT,
  connected_at TEXT NOT NULL DEFAULT '',
  is_enabled   BOOLEAN NOT NULL DEFAULT true,
  credentials  JSONB NOT NULL DEFAULT '{}'::jsonb
)`,
  `CREATE INDEX IF NOT EXISTS idx_connected_accounts_user ON connected_accounts(user_id)`,
  `CREATE TABLE IF NOT EXISTS publishing_logs (
  id                TEXT PRIMARY KEY,
  user_id           TEXT,
  item_id           TEXT NOT NULL DEFAULT '',
  post_title        TEXT NOT NULL DEFAULT '',
  platform          TEXT NOT NULL DEFAULT '',
  status            TEXT NOT NULL DEFAULT 'pending',
  message           TEXT NOT NULL DEFAULT '',
  timestamp         TEXT NOT NULL DEFAULT '',
  publication_id    TEXT,
  technical_details TEXT,
  account_name      TEXT
)`,
  `CREATE INDEX IF NOT EXISTS idx_publishing_logs_user ON publishing_logs(user_id)`,
  `ALTER TABLE content_items ADD COLUMN IF NOT EXISTS time TEXT NOT NULL DEFAULT '10:00'`,
  `ALTER TABLE content_items ADD COLUMN IF NOT EXISTS video_url TEXT`,
];

export const EXPECTED_TABLES = [
  "content_items",
  "content_versions",
  "media_assets",
  "team_members",
  "content_channels",
  "connected_accounts",
  "publishing_logs",
];

function loadSchemaStatements(): string[] {
  const candidates = [
    path.join(process.cwd(), "db", "schema.sql"),
    path.resolve(process.cwd(), "CalendarVideos", "db", "schema.sql"),
  ];
  for (const file of candidates) {
    if (fs.existsSync(file)) {
      const parsed = splitSqlStatements(fs.readFileSync(file, "utf8"));
      if (parsed.length > 0) return parsed;
    }
  }
  return EMBEDDED_STATEMENTS;
}

export async function handleRunSchema(req: VercelRequest, res: VercelResponse) {
  const cronSecret = process.env.CRON_SECRET;
  const auth = req.headers.authorization;
  const token = auth?.startsWith("Bearer ") ? auth.slice(7) : "";
  if (!cronSecret || token !== cronSecret) {
    res.status(401).json({ error: "No autorizado" });
    return;
  }
  if (!requireDb(res)) return;

  const statements = loadSchemaStatements();
  const results: { index: number; ok: boolean; statement: string; error?: string }[] = [];
  for (let i = 0; i < statements.length; i++) {
    const stmt = statements[i];
    try {
      await sql.query(stmt, []);
      results.push({ index: i + 1, ok: true, statement: stmt.slice(0, 60).replace(/\n/g, " ") });
    } catch (err: any) {
      results.push({ index: i + 1, ok: false, statement: stmt.slice(0, 60).replace(/\n/g, " "), error: err.message });
    }
  }

  let tables: string[] = [];
  try {
    const rows = await sql.query(
      "SELECT table_name FROM information_schema.tables WHERE table_schema = 'public' ORDER BY table_name",
      []
    );
    tables = rows.map((r: any) => r.table_name);
  } catch {
    tables = [];
  }
  const present = new Set(tables);
  const missing = EXPECTED_TABLES.filter((t) => !present.has(t));
  const failed = results.filter((r) => !r.ok);

  res.json({
    statementsOk: statements.length - failed.length,
    statementsTotal: statements.length,
    failed,
    tables,
    missing,
    status: missing.length === 0 && failed.length === 0 ? "ok" : "incomplete",
  });
}

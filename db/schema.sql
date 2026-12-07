-- ─────────────────────────────────────────────────────────────
-- Calendar Videos — Esquema Neon Postgres
-- Ejecutar una sola vez en: Neon Dashboard → SQL Editor
-- (o: psql $DATABASE_URL -f db/schema.sql)
-- ─────────────────────────────────────────────────────────────

-- Publicaciones planificadas (antes: colección "contentItems")
CREATE TABLE IF NOT EXISTS content_items (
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
);
CREATE INDEX IF NOT EXISTS idx_content_items_user ON content_items(user_id);

-- Versiones de borradores (antes: subcolección contentItems/{id}/versions)
CREATE TABLE IF NOT EXISTS content_versions (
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
);
CREATE INDEX IF NOT EXISTS idx_content_versions_item ON content_versions(item_id);

-- Galería de medios generados (antes: "mediaAssets")
CREATE TABLE IF NOT EXISTS media_assets (
  id                    TEXT PRIMARY KEY,
  user_id               TEXT NOT NULL,
  url                   TEXT NOT NULL,
  prompt                TEXT NOT NULL DEFAULT '',
  created_at            TEXT NOT NULL DEFAULT '',
  associated_post_id    TEXT,
  associated_post_title TEXT
);
CREATE INDEX IF NOT EXISTS idx_media_assets_user ON media_assets(user_id);

-- Miembros del equipo (antes: "teamMembers")
CREATE TABLE IF NOT EXISTS team_members (
  id      TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  name    TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_team_members_user ON team_members(user_id);
CREATE UNIQUE INDEX IF NOT EXISTS idx_team_members_user_name ON team_members(user_id, name);

-- Canales de contenido (antes: "contentChannels")
CREATE TABLE IF NOT EXISTS content_channels (
  id          TEXT PRIMARY KEY,
  user_id     TEXT NOT NULL,
  name        TEXT NOT NULL,
  color       TEXT NOT NULL DEFAULT 'indigo',
  description TEXT
);
CREATE INDEX IF NOT EXISTS idx_content_channels_user ON content_channels(user_id);

-- Cuentas sociales conectadas (antes: "connectedAccounts")
-- ⚠️ credentials contiene tokens sensibles: considera cifrado a nivel app
-- o Neon branch privada si esto crece.
CREATE TABLE IF NOT EXISTS connected_accounts (
  id           TEXT PRIMARY KEY,
  user_id      TEXT NOT NULL,
  platform     TEXT NOT NULL,
  channel_name TEXT NOT NULL DEFAULT '',
  avatar_url   TEXT,
  connected_at TEXT NOT NULL DEFAULT '',
  is_enabled   BOOLEAN NOT NULL DEFAULT true,
  credentials  JSONB NOT NULL DEFAULT '{}'::jsonb
);
CREATE INDEX IF NOT EXISTS idx_connected_accounts_user ON connected_accounts(user_id);

-- Registro de publicaciones (antes: "publishingLogs")
CREATE TABLE IF NOT EXISTS publishing_logs (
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
);
CREATE INDEX IF NOT EXISTS idx_publishing_logs_user ON publishing_logs(user_id);

-- Migraciones idempotentes para tablas existentes
ALTER TABLE content_items ADD COLUMN IF NOT EXISTS time TEXT NOT NULL DEFAULT '10:00';
ALTER TABLE content_items ADD COLUMN IF NOT EXISTS video_url TEXT;

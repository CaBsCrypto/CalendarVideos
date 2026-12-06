// Ejecuta db/schema.sql contra Neon por HTTP (sin dependencias externas).
// Uso:  node scripts/run-schema.mjs [DATABASE_URL]
// Si no se pasa DATABASE_URL, se lee de process.env o de .env.local.
// Finaliza verificando que existan las 7 tablas en information_schema.

import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const EXPECTED_TABLES = [
  "content_items",
  "content_versions",
  "media_assets",
  "team_members",
  "content_channels",
  "connected_accounts",
  "publishing_logs",
];

function getDatabaseUrl() {
  if (process.env.DATABASE_URL) return process.env.DATABASE_URL;
  const envPath = path.join(__dirname, "..", ".env.local");
  if (fs.existsSync(envPath)) {
    const txt = fs.readFileSync(envPath, "utf8");
    const m = txt.match(/^\s*DATABASE_URL\s*=\s*["']?([^"'\r\n]+)["']?\s*$/m);
    if (m) return m[1];
  }
  throw new Error("DATABASE_URL no encontrada (pásala por argumento, env o .env.local)");
}

function parseConnection(urlStr) {
  const u = new URL(urlStr);
  return {
    user: decodeURIComponent(u.username),
    password: decodeURIComponent(u.password),
    host: u.hostname,
  };
}

async function runQuery(conn, query) {
  const endpoint = `https://${conn.host}/sql`;
  const auth = "Basic " + Buffer.from(`${conn.user}:${conn.password}`).toString("base64");
  const res = await fetch(endpoint, {
    method: "POST",
    headers: { "content-type": "application/json", authorization: auth },
    body: JSON.stringify({ query }),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok || json.errors?.length) {
    const detail = json.errors?.[0]?.message || JSON.stringify(json).slice(0, 300);
    throw new Error(`HTTP ${res.status}: ${detail}`);
  }
  return Array.isArray(json) ? json[0] : json;
}

function splitStatements(sqlText) {
  const cleaned = sqlText
    .split("\n")
    .filter((l) => !l.trim().startsWith("--"))
    .join("\n");
  return cleaned
    .split(/;\s*\n/)
    .map((s) => s.trim())
    .filter(Boolean);
}

const databaseUrl = getDatabaseUrl();
const conn = parseConnection(databaseUrl);
console.log(`Conectando a ${conn.host}...`);

const schemaPath = path.join(__dirname, "..", "db", "schema.sql");
const statements = splitStatements(fs.readFileSync(schemaPath, "utf8"));
console.log(`db/schema.sql: ${statements.length} sentencias`);

let errors = 0;
for (let i = 0; i < statements.length; i++) {
  try {
    await runQuery(conn, statements[i]);
    console.log(`  ok   #${i + 1}: ${statements[i].slice(0, 60).replace(/\n/g, " ")}`);
  } catch (err) {
    errors++;
    console.error(`  FAIL #${i + 1}: ${statements[i].slice(0, 60).replace(/\n/g, " ")}\n         ${err.message}`);
  }
}

const rows = await runQuery(
  conn,
  "SELECT table_name FROM information_schema.tables WHERE table_schema = 'public' ORDER BY table_name"
);
const present = new Set((Array.isArray(rows) ? rows : []).map((r) => r.table_name));

let missing = 0;
console.log("\nVerificación de tablas:");
for (const t of EXPECTED_TABLES) {
  const ok = present.has(t);
  if (!ok) missing++;
  console.log(`  ${ok ? "OK  " : "FALTA"}  ${t}`);
}
for (const extra of present) {
  if (!EXPECTED_TABLES.includes(extra)) console.log(`  (extra)     ${extra}`);
}

console.log(`\nResumen: ${statements.length - errors}/${statements.length} sentencias OK, ${missing === 0 ? "7/7 tablas presentes" : missing + " tablas faltan"}`);
process.exit(errors + missing > 0 ? 1 : 0);
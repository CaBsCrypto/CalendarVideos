// Ejecuta db/schema.sql contra Neon usando @neondatabase/serverless.
// Uso:  node scripts/run-schema.mjs [DATABASE_URL]
// Si no se pasa DATABASE_URL por argumento, se lee de process.env o de .env.local.
// Finaliza verificando que existan las 7 tablas en information_schema.

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { neon } from "@neondatabase/serverless";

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
  if (process.argv[2]?.trim()) return process.argv[2].trim();
  if (process.env.DATABASE_URL?.trim()) return process.env.DATABASE_URL.trim();
  const envPath = path.join(__dirname, "..", ".env.local");
  if (fs.existsSync(envPath)) {
    const txt = fs.readFileSync(envPath, "utf8");
    const m = txt.match(/^\s*DATABASE_URL\s*=\s*["']?([^"'\r\n]+)["']?\s*$/m);
    if (m) return m[1];
  }
  throw new Error("DATABASE_URL no encontrada (pásala por argumento, env o .env.local)");
}

function splitStatements(sqlText) {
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

const databaseUrl = getDatabaseUrl();
const host = new URL(databaseUrl).hostname;
console.log(`Conectando a ${host}...`);

const sql = neon(databaseUrl);

const schemaPath = path.join(__dirname, "..", "db", "schema.sql");
const statements = splitStatements(fs.readFileSync(schemaPath, "utf8"));
console.log(`db/schema.sql: ${statements.length} sentencias`);

let errors = 0;
for (let i = 0; i < statements.length; i++) {
  try {
    await sql.query(statements[i], []);
    console.log(`  ok   #${i + 1}: ${statements[i].slice(0, 60).replace(/\n/g, " ")}`);
  } catch (err) {
    errors++;
    console.error(`  FAIL #${i + 1}: ${statements[i].slice(0, 60).replace(/\n/g, " ")}\n         ${err.message}`);
  }
}

const rows = await sql.query(
  "SELECT table_name FROM information_schema.tables WHERE table_schema = 'public' ORDER BY table_name",
  []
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

console.log(
  `\nResumen: ${statements.length - errors}/${statements.length} sentencias OK, ${
    missing === 0 ? "7/7 tablas presentes" : missing + " tablas faltan"
  }`
);
process.exit(errors + missing > 0 ? 1 : 0);

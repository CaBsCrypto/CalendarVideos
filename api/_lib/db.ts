import { neon, type NeonQueryFunction } from "@neondatabase/serverless";
import type { VercelResponse } from "@vercel/node";

if (!process.env.DATABASE_URL) {
  console.warn("⚠️ DATABASE_URL no está definida. Los endpoints de datos devolverán error 503.");
}

type NeonSql = NeonQueryFunction<false, false>;
let _sql: NeonSql | null = null;
let _sqlUrl: string | undefined;

function getSqlClient(): NeonSql {
  const url = process.env.DATABASE_URL;
  if (!url) {
    throw new Error("DATABASE_URL no está configurada en el servidor.");
  }
  if (!_sql || _sqlUrl !== url) {
    _sql = neon(url);
    _sqlUrl = url;
  }
  return _sql;
}

/**
 * Cliente Neon serverless (HTTP) con inicialización lazy.
 * Evita que `@neondatabase/serverless` lance en frío al importar el módulo
 * cuando `DATABASE_URL` no está definida.
 */
export const sql: NeonSql = new Proxy((() => {}) as unknown as NeonSql, {
  apply(_target, thisArg, argArray) {
    return Reflect.apply(getSqlClient() as unknown as Function, thisArg, argArray);
  },
  get(_target, prop, receiver) {
    const client = getSqlClient() as any;
    const value = Reflect.get(client, prop, receiver);
    return typeof value === "function" ? value.bind(client) : value;
  },
});

export function dbAvailable(): boolean {
  return Boolean(process.env.DATABASE_URL);
}

/**
 * Guard para endpoints que dependen de Neon Postgres.
 * Responde 503 y devuelve false si DATABASE_URL no está configurada.
 */
export function requireDb(res: VercelResponse): boolean {
  if (!dbAvailable()) {
    res.status(503).json({
      error: "Base de datos no configurada en el servidor (DATABASE_URL ausente).",
    });
    return false;
  }
  return true;
}

import { neon } from "@neondatabase/serverless";

if (!process.env.DATABASE_URL) {
  console.warn("⚠️ DATABASE_URL no está definida. Los endpoints de datos devolverán error 503.");
}

/**
 * Cliente Neon serverless (HTTP). Seguro para funciones efímeras de Vercel:
 * no mantiene conexiones abiertas entre invocaciones.
 */
export const sql = neon(process.env.DATABASE_URL || "postgresql://unset");

export function dbAvailable(): boolean {
  return Boolean(process.env.DATABASE_URL);
}

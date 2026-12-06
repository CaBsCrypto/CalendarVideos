import { PrivyClient } from "@privy-io/node";
import type { VercelRequest, VercelResponse } from "@vercel/node";
import { enforceRateLimit, getClientIp } from "./rate-limit.js";

let _privy: PrivyClient | null = null;

export function isPrivyConfigured(): boolean {
  return Boolean(process.env.PRIVY_APP_ID && process.env.PRIVY_APP_SECRET);
}

function getPrivy(): PrivyClient {
  if (!_privy) {
    const appId = process.env.PRIVY_APP_ID;
    const appSecret = process.env.PRIVY_APP_SECRET;
    if (!appId || !appSecret) {
      throw new Error("PRIVY_APP_ID / PRIVY_APP_SECRET no configurados");
    }
    _privy = new PrivyClient({ appId, appSecret });
  }
  return _privy;
}

/**
 * Extrae y verifica el access token Privy del header Authorization.
 * Devuelve el user_id (DID de Privy) o null si no hay token válido.
 */
export async function getUserId(req: VercelRequest): Promise<string | null> {
  const header = req.headers.authorization;
  const token = header?.startsWith("Bearer ") ? header.slice(7) : null;
  if (!token) return null;
  if (!isPrivyConfigured()) return null;

  try {
    const claims = await getPrivy().utils().auth().verifyAccessToken(token);
    return claims.user_id;
  } catch {
    return null;
  }
}

/**
 * Guard para endpoints que requieren login.
 * Responde 401 y devuelve null si no hay sesión válida.
 */
export async function requireUserId(
  req: VercelRequest,
  res: VercelResponse
): Promise<string | null> {
  try {
    const userId = await getUserId(req);
    if (!userId) {
      res.status(401).json({ error: "No autenticado. Inicia sesión para sincronizar tus datos." });
      return null;
    }
    return userId;
  } catch (error: any) {
    res.status(500).json({ error: "Error verificando sesión: " + error.message });
    return null;
  }
}

export interface AiAccessResult {
  allowed: boolean;
  userId: string | null;
  /** true si puede consumir APIs pagas externas (OpenRouter / Groq). */
  useExternalAi: boolean;
}

/**
 * Control de acceso y rate limiting para endpoints de IA.
 * - Aplica rate limit por usuario autenticado (60/min) o por IP anónima (15/min).
 * - Si REQUIRE_AUTH_FOR_AI=true, exige sesión válida (401).
 * - Si Privy está configurado y no hay sesión (salvo ALLOW_PUBLIC_AI=true),
 *   evita gastar créditos de OpenRouter/Groq y permite caer al motor fallback local.
 */
export async function resolveAiAccess(
  req: VercelRequest,
  res: VercelResponse
): Promise<AiAccessResult> {
  const userId = await getUserId(req);
  const identifier = userId || getClientIp(req);
  const ok = enforceRateLimit(req, res, {
    scope: userId ? "ai-user" : "ai-anon",
    identifier,
    limit: userId ? 60 : 15,
    windowMs: 60_000,
  });

  if (!ok) {
    return { allowed: false, userId, useExternalAi: false };
  }

  if (process.env.REQUIRE_AUTH_FOR_AI === "true" && !userId) {
    res.status(401).json({ error: "Inicia sesión para utilizar las funciones de IA." });
    return { allowed: false, userId: null, useExternalAi: false };
  }

  const useExternalAi = Boolean(
    userId || !isPrivyConfigured() || process.env.ALLOW_PUBLIC_AI === "true"
  );

  return { allowed: true, userId, useExternalAi };
}

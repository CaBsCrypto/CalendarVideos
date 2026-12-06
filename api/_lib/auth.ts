import { PrivyClient } from "@privy-io/node";
import type { VercelRequest, VercelResponse } from "@vercel/node";

let _privy: PrivyClient | null = null;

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

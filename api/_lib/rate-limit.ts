import type { VercelRequest, VercelResponse } from "@vercel/node";

interface Bucket {
  count: number;
  resetAt: number;
}

const buckets = new Map<string, Bucket>();
let lastPrune = 0;

function pruneExpired(now: number) {
  if (now - lastPrune < 60_000) return;
  lastPrune = now;
  for (const [key, bucket] of buckets.entries()) {
    if (bucket.resetAt <= now) buckets.delete(key);
  }
}

export function getClientIp(req: VercelRequest): string {
  const forwarded = req.headers["x-forwarded-for"];
  if (typeof forwarded === "string" && forwarded.trim()) {
    return forwarded.split(",")[0].trim();
  }
  if (Array.isArray(forwarded) && forwarded[0]) {
    return forwarded[0].trim();
  }
  const realIp = req.headers["x-real-ip"];
  if (typeof realIp === "string" && realIp.trim()) {
    return realIp.trim();
  }
  return req.socket?.remoteAddress || "unknown";
}

/**
 * Rate limiter en memoria por instancia serverless (ventana fija deslizante).
 * Devuelve true si la petición puede continuar; si excede el límite responde 429 y devuelve false.
 */
export function enforceRateLimit(
  req: VercelRequest,
  res: VercelResponse,
  opts: { scope: string; identifier: string; limit: number; windowMs: number }
): boolean {
  const now = Date.now();
  pruneExpired(now);

  const key = `${opts.scope}:${opts.identifier}`;
  const current = buckets.get(key);

  if (!current || current.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + opts.windowMs });
    return true;
  }

  if (current.count >= opts.limit) {
    const retryAfterSec = Math.max(1, Math.ceil((current.resetAt - now) / 1000));
    res.setHeader("Retry-After", String(retryAfterSec));
    res.status(429).json({
      error: `Demasiadas solicitudes. Intenta nuevamente en ${retryAfterSec}s.`,
    });
    return false;
  }

  current.count += 1;
  return true;
}

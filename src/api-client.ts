import { upload } from "@vercel/blob/client";

/**
 * Cliente de datos del frontend → API serverless (Neon via /api/*).
 * Adjunta automáticamente el access token de Privy si hay sesión.
 * Si no hay sesión, las llamadas de datos fallan con 401 y la app sigue
 * funcionando en modo local (localStorage).
 */

let tokenGetter: (() => Promise<string | null>) | null = null;

/** Lo registra main.tsx con el getAccessToken de Privy. */
export function setTokenGetter(fn: (() => Promise<string | null>) | null) {
  tokenGetter = fn;
}

export async function getAuthToken(): Promise<string | null> {
  if (!tokenGetter) return null;
  try {
    return await tokenGetter();
  } catch {
    return null;
  }
}

/** Genera IDs únicos por usuario/sesión para evitar colisiones de PK en Neon. */
export function createUniqueId(prefix: string): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

/**
 * fetch() autenticado contra /api/*.
 * Adjunta Content-Type: application/json y Authorization: Bearer <privyToken> si hay sesión.
 */
export async function apiFetch(url: string, options: RequestInit = {}): Promise<Response> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(options.headers as Record<string, string> || {}),
  };

  const token = await getAuthToken();
  if (token) headers["Authorization"] = `Bearer ${token}`;

  return fetch(url, { ...options, headers });
}

/**
 * Sube un video o imagen directamente desde el navegador a Vercel Blob
 * (sin pasar por el límite de 4.5 MB de funciones serverless; soporta hasta 250 MB).
 */
export async function uploadMediaToBlob(
  file: File,
  opts?: { onProgress?: (percentage: number) => void }
): Promise<{ url: string; contentType: string; pathname: string }> {
  const token = await getAuthToken();
  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 80) || "media.mp4";
  const pathname = `uploads/${Date.now()}-${safeName}`;

  const blob = await upload(pathname, file, {
    access: "public",
    handleUploadUrl: "/api/upload-token",
    headers: token ? { Authorization: `Bearer ${token}` } : undefined,
    multipart: file.size > 5 * 1024 * 1024,
    onUploadProgress: opts?.onProgress
      ? (e) => opts.onProgress?.(Math.round(e.percentage))
      : undefined,
  });

  return {
    url: blob.url,
    contentType: blob.contentType || file.type || "application/octet-stream",
    pathname: blob.pathname,
  };
}

/**
 * Promueve un data URL base64 (ej. imagen generada con IA) a URL HTTPS pública en Vercel Blob.
 */
export async function promoteDataUrlToBlob(
  dataUrl: string,
  filename?: string
): Promise<{ url: string; contentType: string; pathname: string }> {
  return authedFetch("/api/upload-media", {
    method: "POST",
    body: JSON.stringify({ dataUrl, filename }),
  });
}

async function authedFetch<T = any>(url: string, options: RequestInit = {}): Promise<T> {
  const res = await apiFetch(url, options);
  if (!res.ok) {
    const detail = await res.text().catch(() => "");
    throw new Error(`${res.status} ${detail.slice(0, 200)}`);
  }
  return res.json();
}

export const api = {
  // Items de contenido
  getItems: () => authedFetch<any[]>("/api/items"),
  saveItem: (item: any) => authedFetch("/api/items", { method: "POST", body: JSON.stringify(item) }),
  deleteItem: (id: string) => authedFetch(`/api/items?id=${encodeURIComponent(id)}`, { method: "DELETE" }),

  // Versiones de borradores
  getVersions: (itemId: string) => authedFetch<any[]>(`/api/versions?itemId=${encodeURIComponent(itemId)}`),
  saveVersion: (version: any) => authedFetch("/api/versions", { method: "POST", body: JSON.stringify(version) }),
  deleteVersion: (id: string) => authedFetch(`/api/versions?id=${encodeURIComponent(id)}`, { method: "DELETE" }),

  // Media assets
  getAssets: () => authedFetch<any[]>("/api/assets"),
  saveAsset: (asset: any) => authedFetch("/api/assets", { method: "POST", body: JSON.stringify(asset) }),
  deleteAsset: (id: string) => authedFetch(`/api/assets?id=${encodeURIComponent(id)}`, { method: "DELETE" }),

  // Canales
  getChannels: () => authedFetch<any[]>("/api/channels"),
  saveChannel: (channel: any) => authedFetch("/api/channels", { method: "POST", body: JSON.stringify(channel) }),
  deleteChannel: (id: string) => authedFetch(`/api/channels?id=${encodeURIComponent(id)}`, { method: "DELETE" }),

  // Equipo
  getTeam: () => authedFetch<string[]>("/api/team"),
  addTeamMember: (name: string) => authedFetch("/api/team", { method: "POST", body: JSON.stringify({ name }) }),
  removeTeamMember: (name: string) => authedFetch(`/api/team?name=${encodeURIComponent(name)}`, { method: "DELETE" }),

  // Cuentas sociales conectadas
  getAccounts: () => authedFetch<any[]>("/api/accounts"),
  saveAccount: (account: any) => authedFetch("/api/accounts", { method: "POST", body: JSON.stringify(account) }),
  deleteAccount: (id: string) => authedFetch(`/api/accounts?id=${encodeURIComponent(id)}`, { method: "DELETE" }),

  // Logs de publicación
  getLogs: () => authedFetch<any[]>("/api/logs"),
  addLog: (log: any) => authedFetch("/api/logs", { method: "POST", body: JSON.stringify(log) }),
  clearLogs: () => authedFetch("/api/logs", { method: "DELETE" }),
};

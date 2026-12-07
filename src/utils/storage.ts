export const MAX_INLINE_BASE64_LEN = 50_000;

export function safeSetLocalStorage(key: string, value: string): boolean {
  try {
    localStorage.setItem(key, value);
    return true;
  } catch (err) {
    console.warn(`⚠️ No se pudo guardar '${key}' en localStorage (posible cuota excedida):`, err);
    return false;
  }
}

export function safeGetJson<T>(key: string, fallback: T): T {
  try {
    const saved = localStorage.getItem(key);
    if (!saved) return fallback;
    return JSON.parse(saved) as T;
  } catch (err) {
    console.warn(`⚠️ Error leyendo '${key}' de localStorage:`, err);
    return fallback;
  }
}

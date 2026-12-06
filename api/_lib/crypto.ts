import { createCipheriv, createDecipheriv, createHash, randomBytes } from "node:crypto";

const ENVELOPE_VERSION = "v1";
const ALGORITHM = "aes-256-gcm";
const IV_LENGTH = 12;

export interface EncryptedEnvelope {
  __enc: typeof ENVELOPE_VERSION;
  iv: string;
  tag: string;
  data: string;
}

function getSecretSource(): string | null {
  return (
    process.env.CREDENTIALS_ENCRYPTION_KEY ||
    process.env.PRIVY_APP_SECRET ||
    process.env.CRON_SECRET ||
    null
  );
}

function deriveKey(): Buffer | null {
  const secret = getSecretSource();
  if (!secret) return null;
  return createHash("sha256").update(secret, "utf8").digest();
}

export function isEncryptedEnvelope(value: unknown): value is EncryptedEnvelope {
  if (!value || typeof value !== "object") return false;
  const v = value as Record<string, unknown>;
  return (
    v.__enc === ENVELOPE_VERSION &&
    typeof v.iv === "string" &&
    typeof v.tag === "string" &&
    typeof v.data === "string"
  );
}

/**
 * Cifra un objeto de credenciales con AES-256-GCM para guardarlo en JSONB.
 * Si no hay ninguna clave configurada en entorno (dev local sin secretos),
 * guarda el objeto plano y avisa por consola para no romper el flujo local.
 */
export function encryptCredentials(
  creds: Record<string, string>
): EncryptedEnvelope | Record<string, string> {
  const key = deriveKey();
  if (!key) {
    console.warn(
      "⚠️ CREDENTIALS_ENCRYPTION_KEY no está configurada; guardando credenciales sin cifrado en entorno local."
    );
    return creds;
  }

  const iv = randomBytes(IV_LENGTH);
  const cipher = createCipheriv(ALGORITHM, key, iv);
  const plaintext = JSON.stringify(creds);
  const encrypted = Buffer.concat([cipher.update(plaintext, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();

  return {
    __enc: ENVELOPE_VERSION,
    iv: iv.toString("base64"),
    tag: tag.toString("base64"),
    data: encrypted.toString("base64"),
  };
}

/**
 * Descifra credenciales desde JSONB. Soporta retrocompatibilidad con filas
 * guardadas en texto plano antes de activar el cifrado.
 */
export function decryptCredentials(stored: unknown): Record<string, string> {
  if (!stored || typeof stored !== "object") return {};

  if (!isEncryptedEnvelope(stored)) {
    const out: Record<string, string> = {};
    for (const [k, v] of Object.entries(stored as Record<string, unknown>)) {
      if (typeof v === "string") out[k] = v;
    }
    return out;
  }

  const key = deriveKey();
  if (!key) {
    throw new Error(
      "No se pueden descifrar las credenciales: falta CREDENTIALS_ENCRYPTION_KEY en el servidor."
    );
  }

  const iv = Buffer.from(stored.iv, "base64");
  const tag = Buffer.from(stored.tag, "base64");
  const data = Buffer.from(stored.data, "base64");
  const decipher = createDecipheriv(ALGORITHM, key, iv);
  decipher.setAuthTag(tag);

  const decrypted = Buffer.concat([decipher.update(data), decipher.final()]).toString("utf8");
  const parsed = JSON.parse(decrypted);
  return parsed && typeof parsed === "object" ? parsed : {};
}

/**
 * Enmascara credenciales para respuestas hacia el frontend.
 * Nunca expone secretos completos al navegador.
 */
export function maskCredentials(creds: Record<string, string>): {
  hasCredentials: boolean;
  credentialKeys: string[];
  credentialsPreview: Record<string, string>;
  isDemo: boolean;
} {
  const entries = Object.entries(creds).filter(([, v]) => typeof v === "string" && v.trim().length > 0);
  const preview: Record<string, string> = {};
  let isDemo = false;

  for (const [k, v] of entries) {
    if (v.includes("DEMO_")) {
      isDemo = true;
      preview[k] = "DEMO_••••";
    } else if (v.length <= 6) {
      preview[k] = "••••••";
    } else {
      preview[k] = `••••${v.slice(-4)}`;
    }
  }

  return {
    hasCredentials: entries.length > 0,
    credentialKeys: entries.map(([k]) => k),
    credentialsPreview: preview,
    isDemo,
  };
}

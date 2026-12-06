/**
 * Cliente OpenRouter único para toda la IA del backend.
 * Modelos configurables por variables de entorno.
 */

const OPENROUTER_URL = "https://openrouter.ai/api/v1/chat/completions";

export const TEXT_MODEL = process.env.OPENROUTER_TEXT_MODEL || "google/gemini-2.5-flash";
export const TRENDS_MODEL = process.env.OPENROUTER_TRENDS_MODEL || "perplexity/sonar";
export const IMAGE_MODEL = process.env.OPENROUTER_IMAGE_MODEL || "google/gemini-2.5-flash-image";

function getApiKey(): string {
  const key = process.env.OPENROUTER_API_KEY;
  if (!key) throw new Error("OPENROUTER_API_KEY no está configurada");
  return key;
}

/**
 * Extrae el primer objeto/array JSON de un texto, aunque venga
 * envuelto en fences markdown o con texto alrededor.
 */
export function extractJson(text: string): any {
  let clean = text.trim();
  // Quitar fences ```json ... ```
  clean = clean.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "").trim();

  try {
    return JSON.parse(clean);
  } catch {
    // Buscar el primer { ... } o [ ... ] balanceado
    const start = clean.search(/[{[]/);
    if (start === -1) throw new Error("La respuesta del modelo no contiene JSON");
    const open = clean[start];
    const close = open === "{" ? "}" : "]";
    let depth = 0;
    let inString = false;
    let escaped = false;
    for (let i = start; i < clean.length; i++) {
      const ch = clean[i];
      if (escaped) { escaped = false; continue; }
      if (ch === "\\") { escaped = true; continue; }
      if (ch === '"') { inString = !inString; continue; }
      if (inString) continue;
      if (ch === open) depth++;
      if (ch === close) {
        depth--;
        if (depth === 0) {
          return JSON.parse(clean.slice(start, i + 1));
        }
      }
    }
    throw new Error("JSON incompleto en la respuesta del modelo");
  }
}

interface ChatJsonOptions {
  system: string;
  user: string;
  model?: string;
  temperature?: number;
  /**
   * Si true, envía response_format: json_object (lo soportan OpenAI, Gemini, etc.).
   * Poner false para modelos sin soporte de structured output (p.ej. Perplexity Sonar)
   * y confiar en el prompt + extractJson.
   */
  structured?: boolean;
}

/** Chat completion que devuelve JSON parseado. Lanza error si falla la API o el parseo. */
export async function chatJson<T = any>(opts: ChatJsonOptions): Promise<T> {
  const res = await fetch(OPENROUTER_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${getApiKey()}`,
      "Content-Type": "application/json",
      "HTTP-Referer": "https://calendar-videos.vercel.app",
      "X-Title": "Calendar Videos",
    },
    body: JSON.stringify({
      model: opts.model || TEXT_MODEL,
      messages: [
        { role: "system", content: opts.system },
        { role: "user", content: opts.user },
      ],
      ...(opts.structured === false ? {} : { response_format: { type: "json_object" } }),
      temperature: opts.temperature ?? 0.8,
    }),
  });

  if (!res.ok) {
    const detail = await res.text();
    throw new Error(`OpenRouter ${res.status}: ${detail.slice(0, 300)}`);
  }

  const data = await res.json();
  const content: string = data.choices?.[0]?.message?.content || "";
  if (!content) throw new Error("Respuesta vacía del modelo");
  return extractJson(content) as T;
}

/**
 * Chat con búsqueda web (Perplexity Sonar vía OpenRouter).
 * Devuelve el JSON parseado + las citas/fuentes web encontradas.
 * No usa response_format (Sonar no lo soporta): el JSON se extrae del texto.
 */
export async function chatSearchJson<T = any>(opts: {
  system: string;
  user: string;
  model?: string;
  temperature?: number;
}): Promise<{ data: T; citations: string[] }> {
  const res = await fetch(OPENROUTER_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${getApiKey()}`,
      "Content-Type": "application/json",
      "HTTP-Referer": "https://calendar-videos.vercel.app",
      "X-Title": "Calendar Videos",
    },
    body: JSON.stringify({
      model: opts.model || TRENDS_MODEL,
      messages: [
        { role: "system", content: opts.system },
        { role: "user", content: opts.user },
      ],
      temperature: opts.temperature ?? 0.7,
    }),
  });

  if (!res.ok) {
    const detail = await res.text();
    throw new Error(`OpenRouter search ${res.status}: ${detail.slice(0, 300)}`);
  }

  const raw = await res.json();
  const content: string = raw.choices?.[0]?.message?.content || "";
  if (!content) throw new Error("Respuesta vacía del modelo de búsqueda");

  // Perplexity devuelve las fuentes en "citations" a nivel de respuesta
  const citations: string[] = raw.citations || raw.choices?.[0]?.message?.citations || [];
  return { data: extractJson(content) as T, citations };
}

interface ImageGenOptions {
  prompt: string;
  aspectRatio?: string;
  /** Imagen de entrada para edición (base64 sin prefijo data-url) */
  inputImage?: string;
  inputMimeType?: string;
}

/**
 * Genera (o edita) una imagen vía OpenRouter.
 * Devuelve un data-url "data:image/...;base64,...".
 */
export async function generateImage(opts: ImageGenOptions): Promise<string> {
  const fullPrompt = opts.aspectRatio
    ? `${opts.prompt}\n\nAspect ratio: ${opts.aspectRatio}`
    : opts.prompt;

  const content: any[] = [];
  if (opts.inputImage) {
    content.push({
      type: "image_url",
      image_url: {
        url: `data:${opts.inputMimeType || "image/png"};base64,${opts.inputImage}`,
      },
    });
  }
  content.push({ type: "text", text: fullPrompt });

  const res = await fetch(OPENROUTER_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${getApiKey()}`,
      "Content-Type": "application/json",
      "HTTP-Referer": "https://calendar-videos.vercel.app",
      "X-Title": "Calendar Videos",
    },
    body: JSON.stringify({
      model: IMAGE_MODEL,
      modalities: ["image", "text"],
      messages: [{ role: "user", content }],
    }),
  });

  if (!res.ok) {
    const detail = await res.text();
    throw new Error(`OpenRouter image ${res.status}: ${detail.slice(0, 300)}`);
  }

  const data = await res.json();
  const message = data.choices?.[0]?.message;
  const images: any[] = message?.images || [];
  const url: string | undefined = images[0]?.image_url?.url;
  if (!url) throw new Error("El modelo no devolvió imagen");
  return url; // ya viene como data-url base64
}

/**
 * Transcribe audio con Whisper vía Groq (tier gratuito).
 * Acepta base64 del navegador (webm/opus) directamente, sin FFmpeg.
 */
export async function transcribeAudio(audioBytes: string, mimeType: string): Promise<string> {
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) throw new Error("GROQ_API_KEY no está configurada");

  const cleanBase64 = audioBytes.replace(/^data:audio\/[\w+.-]+;base64,/, "");
  const buffer = Buffer.from(cleanBase64, "base64");

  const ext = mimeType.includes("webm") ? "webm"
    : mimeType.includes("mp4") || mimeType.includes("m4a") ? "m4a"
    : mimeType.includes("ogg") ? "ogg"
    : "wav";

  const form = new FormData();
  form.append("file", new Blob([buffer], { type: mimeType }), `audio.${ext}`);
  form.append("model", process.env.GROQ_WHISPER_MODEL || "whisper-large-v3-turbo");
  form.append("language", "es");
  form.append("response_format", "json");

  const res = await fetch("https://api.groq.com/openai/v1/audio/transcriptions", {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}` },
    body: form,
  });

  if (!res.ok) {
    const detail = await res.text();
    throw new Error(`Groq Whisper ${res.status}: ${detail.slice(0, 300)}`);
  }

  const data = await res.json();
  return (data.text || "").trim();
}

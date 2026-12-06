// Smoke-test de regresión contra la API desplegada en Vercel (demo/fallback, sin DB).
// Uso: node scripts/smoke.mjs [BASE_URL]   (default: https://calendar-videos.vercel.app)

const BASE = process.argv[2] || "https://calendar-videos.vercel.app";
const results = [];
let passed = 0;
let failed = 0;

function record(name, ok, detail = "") {
  results.push({ name, ok, detail });
  if (ok) passed++;
  else failed++;
  console.log(`  ${ok ? "PASS" : "FAIL"}  ${name}${detail ? "  -> " + detail : ""}`);
}

async function post(pathname, body) {
  const res = await fetch(BASE + pathname, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
  const json = await res.json().catch(() => ({}));
  return { status: res.status, body: json };
}

async function get(pathname) {
  const res = await fetch(BASE + pathname, { method: "GET" });
  const json = await res.json().catch(() => ({}));
  return { status: res.status, body: json };
}

console.log(`Smoke-test vs ${BASE}\n`);

// 1. Health
try {
  const { status, body } = await get("/api/health");
  record("/api/health", status === 200 && body.status === "ok", `HTTP ${status}`);
} catch (e) {
  record("/api/health", false, e.message);
}

// 2. Trends (fallback web)
try {
  const { status, body } = await post("/api/trends", { platform: "twitter", limit: 3 });
  const items = Array.isArray(body) ? body : body.trends;
  const n = Array.isArray(items) ? items.length : 0;
  record("/api/trends", status === 200 && n > 0, `HTTP ${status}, ${n} ítems`);
} catch (e) {
  record("/api/trends", false, e.message);
}

// 3. Generate content (fallback local)
try {
  const { status, body } = await post("/api/generate-content", {
    idea: "Lanzamiento de un curso de fotografía móvil",
    platform: "instagram",
    format: "post",
  });
  record(
    "/api/generate-content",
    status === 200 && Array.isArray(body.titleOptions) && body.titleOptions.length > 0 && !!body.body,
    `HTTP ${status}${body.isOfflineSimulated ? " (simulado)" : " (IA real)"}`
  );
} catch (e) {
  record("/api/generate-content", false, e.message);
}

// 4. Publish demo (5 redes en 1: twitter)
try {
  const { status, body } = await post("/api/publish-content", {
    itemId: "smoke-" + Date.now(),
    title: "Publicación smoke-test",
    body: "Mensaje de verificación automática",
    platform: "twitter",
    format: "post",
    accountName: "MiCuentaDemo",
    credentials: {
      apiKey: "DEMO_API_KEY_987654321",
      apiSecret: "DEMO_SECRET_1",
      accessToken: "DEMO_TOKEN_ACTIVE_1234567890",
      tokenSecret: "DEMO_SECRET_2",
    },
  });
  record("/api/publish-content (twitter demo)", status === 200 && body.status === "success", `HTTP ${status}, ${body.publicationId || ""}`);
} catch (e) {
  record("/api/publish-content", false, e.message);
}

// 5. Cron auth (debe 401 sin token)
try {
  const { status } = await get("/api/cron/publish-due");
  record("/api/cron/publish-due sin token", status === 401, `HTTP ${status}`);
} catch (e) {
  record("/api/cron/publish-due", false, e.message);
}

// 6. Resto de endpoints IA (fallbacks locales)
try {
  const { status, body } = await post("/api/analyze-tone", { text: "¡Vamos a crecer increíblemente este año con esta oportunidad única!" });
  record("/api/analyze-tone", status === 200 && !!body.tone && typeof body.confidence === "number", `HTTP ${status}, tono=${body.tone}`);
} catch (e) {
  record("/api/analyze-tone", false, e.message);
}

try {
  const { status, body } = await post("/api/analyze-keywords", {
    title: "Guía de fotografía móvil",
    text: "Aprende fotografía móvil, edición con IA y estrategia de contenido para redes sociales.",
  });
  record("/api/analyze-keywords", status === 200 && Array.isArray(body.suggestedTags) && body.suggestedTags.length > 0, `HTTP ${status}, ${body.suggestedTags?.length} tags`);
} catch (e) {
  record("/api/analyze-keywords", false, e.message);
}

try {
  const { status, body } = await post("/api/generate-meme-text", { imagePrompt: "gato con lentes de sol", customTheme: "programador" });
  record("/api/generate-meme-text", status === 200 && Array.isArray(body.memeOptions) && body.memeOptions.length > 0, `HTTP ${status}, ${body.memeOptions?.length} memes`);
} catch (e) {
  record("/api/generate-meme-text", false, e.message);
}

try {
  const { status, body } = await post("/api/generate-image", { prompt: "ilustración 3D de un calendario flotante", aspectRatio: "1:1" });
  record("/api/generate-image", status === 200 && typeof body.imageUrl === "string" && body.imageUrl.length > 50, `HTTP ${status}${body.isOfflineSimulated ? " (simulada)" : " (IA real)"}`);
} catch (e) {
  record("/api/generate-image", false, e.message);
}

try {
  const { status, body } = await post("/api/generate-advanced-image", { prompt: "edición premium del logo existente" });
  record("/api/generate-advanced-image", status === 200 && typeof body.imageUrl === "string" && body.imageUrl.length > 50, `HTTP ${status}${body.isOfflineSimulated ? " (simulada)" : ""}`);
} catch (e) {
  record("/api/generate-advanced-image", false, e.message);
}

try {
  const { status, body } = await post("/api/transcribe-audio", { audioBytes: "bm90LXJlYWwtYXVkaW8=", mimeType: "audio/webm" });
  const ok = status === 503 && /GROQ_API_KEY/.test(body.error || "");
  record("/api/transcribe-audio sin GROQ key", ok, `HTTP ${status}${ok ? " (503 descriptivo esperado)" : ""}`);
} catch (e) {
  record("/api/transcribe-audio", false, e.message);
}

try {
  const { status, body } = await post("/api/process-voice-command", { commandText: "Programa un post de LinkedIn sobre IA para mañana a las 10am", currentDate: "2026-08-12" });
  record("/api/process-voice-command", status === 200 && !!body.title && !!body.body && !!body.date, `HTTP ${status}, ${body.title || ""}`);
} catch (e) {
  record("/api/process-voice-command", false, e.message);
}

try {
  const { status, body } = await post("/api/generate-campaign", { transcriptionText: "Quiero una campaña sobre hábitos de productividad para creativos", campaignTone: "Inspirador" });
  record("/api/generate-campaign", status === 200 && Array.isArray(body.campaign) && body.campaign.length >= 2, `HTTP ${status}, ${body.campaign?.length} posts`);
} catch (e) {
  record("/api/generate-campaign", false, e.message);
}

try {
  const { status, body } = await post("/api/transform-content", {
    currentBody: "Comparto las lecciones de mi último proyecto y cómo mejoré mis procesos.",
    currentTitle: "Lecciones aprendidas",
    targetPlatform: "twitter",
    targetFormat: "thread",
  });
  record("/api/transform-content", status === 200 && !!body.body && Array.isArray(body.titleOptions), `HTTP ${status}`);
} catch (e) {
  record("/api/transform-content", false, e.message);
}

try {
  const { status, body } = await post("/api/recommendations", { category: "Marketing con IA", currentItems: [] });
  record("/api/recommendations", status === 200 && Array.isArray(body.recommendations) && body.recommendations.length === 3, `HTTP ${status}, ${body.recommendations?.length} ideas`);
} catch (e) {
  record("/api/recommendations", false, e.message);
}

try {
  const { status, body } = await post("/api/estimate-kpis", { body: "Guía completa de fotografía móvil con consejos de edición y lighting.", platform: "linkedin", format: "post", tone: "Profesional" });
  record("/api/estimate-kpis", status === 200 && typeof body.reach === "number" && typeof body.likes === "number", `HTTP ${status}, reach=${body.reach}`);
} catch (e) {
  record("/api/estimate-kpis", false, e.message);
}

// 7. Datos con auth: hoy sin Privy en prod -> 500 configurado (documentado); con Privy pasará a 401/200
try {
  const { status } = await get("/api/items");
  const ok = status === 500 || status === 401;
  record("/api/items (sin sesión)", ok, `HTTP ${status}${status === 500 ? " (sin PRIVY_APP_ID/SECRET, esperado hoy)" : " (401, Privy activo)"}`);
} catch (e) {
  record("/api/items", false, e.message);
}

console.log(`\n${passed} PASS / ${failed} FAIL`);
process.exit(failed === 0 ? 0 : 1);
import type { VercelRequest, VercelResponse } from "@vercel/node";
import * as ai from "./_lib/routes/ai.js";
import * as data from "./_lib/routes/data.js";
import { handleCronPublishDue } from "./_lib/routes/cron.js";
import { handleRunSchema } from "./_lib/routes/schema.js";
import { handleUploadToken, handleUploadMedia } from "./_lib/routes/media.js";

/**
 * ÚNICA función serverless (catch-all) para toda la API.
 * Vercel Hobby limita a 12 funciones por deploy: consolidamos aquí.
 * Las URLs del frontend se mantienen: /api/<endpoint> → router interno.
 */
export const config = {
  maxDuration: 60,
  api: {
    bodyParser: {
      sizeLimit: "4mb", // audio base64 para Whisper (límite Vercel: 4.5mb/request)
    },
  },
};

type Handler = (req: VercelRequest, res: VercelResponse) => Promise<void>;

// Endpoints de IA (POST) — mismas rutas que usaba el Express original
const aiPostRoutes: Record<string, Handler> = {
  "/generate-content": ai.handleGenerateContent,
  "/analyze-tone": ai.handleAnalyzeTone,
  "/analyze-keywords": ai.handleAnalyzeKeywords,
  "/generate-meme-text": ai.handleGenerateMemeText,
  "/generate-image": ai.handleGenerateImage,
  "/generate-advanced-image": ai.handleGenerateAdvancedImage,
  "/transcribe-audio": ai.handleTranscribeAudio,
  "/process-voice-command": ai.handleProcessVoiceCommand,
  "/generate-campaign": ai.handleGenerateCampaign,
  "/transform-content": ai.handleTransformContent,
  "/trends": ai.handleTrends,
  "/recommendations": ai.handleRecommendations,
  "/estimate-kpis": ai.handleEstimateKpis,
  "/publish-content": ai.handlePublishContent,
  "/upload-token": handleUploadToken,
  "/upload-media": handleUploadMedia,
};

// Endpoints de datos (GET/POST/DELETE) contra Neon
const dataRoutes: Record<string, Handler> = {
  "/items": data.handleItems,
  "/versions": data.handleVersions,
  "/assets": data.handleAssets,
  "/channels": data.handleChannels,
  "/team": data.handleTeam,
  "/accounts": data.handleAccounts,
  "/logs": data.handleLogs,
};

export default async function handler(req: VercelRequest, res: VercelResponse) {
  // Cálculo robusto de la ruta interna:
  // 1) Preferimos req.url (funciona en todos los runtimes de Vercel).
  // 2) Fallback a req.query.slug por si algún runtime no expone req.url.
  const fromUrl = (() => {
    try {
      const u = new URL(req.url || "", "http://internal");
      const p = u.pathname;
      return p.startsWith("/api") ? p.slice(4) || "/" : p;
    } catch {
      return null;
    }
  })();
  const slug = req.query.slug;
  const fromSlug = "/" + (Array.isArray(slug) ? slug.join("/") : slug || "");
  const path = fromUrl && fromUrl !== "/" ? fromUrl : fromSlug;

  console.log(`[API] ${req.method} ${req.url} -> path=${path} (url=${fromUrl}, slug=${JSON.stringify(slug)})`);

  try {
    // Health check
    if (path === "/health") {
      res.json({ status: "ok", time: new Date() });
      return;
    }

    // Cron (Vercel invoca con GET; verifica CRON_SECRET internamente)
    if (path === "/cron/publish-due") {
      await handleCronPublishDue(req, res);
      return;
    }

    // Ejecución del DDL embebido (protegido con CRON_SECRET)
    // 1 segmento: el catch-all de Vercel no cubre rutas /api/a/b
    if (path === "/run-schema") {
      await handleRunSchema(req, res);
      return;
    }

    // IA (solo POST)
    if (req.method === "POST" && aiPostRoutes[path]) {
      await aiPostRoutes[path](req, res);
      return;
    }

    // Datos (GET/POST/DELETE según recurso)
    if (dataRoutes[path]) {
      await dataRoutes[path](req, res);
      return;
    }

    res.status(404).json({ error: `Ruta no encontrada: ${req.method} ${path}` });
  } catch (error: any) {
    console.error(`[API ERROR] ${req.method} ${path}:`, error);
    if (!res.headersSent) {
      res.status(500).json({ error: error.message || "Error interno del servidor" });
    }
  }
}

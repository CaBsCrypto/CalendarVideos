import type { VercelRequest, VercelResponse } from "@vercel/node";
import { chatJson, generateImage, transcribeAudio } from "../openrouter.js";
import { generateLocalImageFallback } from "../fallbacks.js";
import { resolveAiAccess } from "../auth.js";
import { blobAvailable, uploadDataUrlToBlob } from "./media.js";

type Handler = (req: VercelRequest, res: VercelResponse) => Promise<void>;

// ── GENERATE MEME CAPTIONS ──
export const handleGenerateMemeText: Handler = async (req, res) => {
  const access = await resolveAiAccess(req, res);
  if (!access.allowed) return;

  const { imagePrompt, customTheme } = req.body || {};

  try {
    if (!access.useExternalAi) {
      throw new Error("Sesión requerida para IA en la nube (usando memes locales).");
    }
    const systemInstruction = `Eres un redactor creativo, humorista digital y creador de memes virales experto en Internet.
Tu tarea es proponer ideas súper divertidas, sarcásticas y ultra-relatables para memes basadas en la descripción de una imagen o un tema indicado por el usuario.
Debes proveer exactamente un par de textos para cada opción de meme: un "topText" (texto superior, que establece la premisa) y un "bottomText" (texto inferior, que da el golpe de gracia o punchline).
Los textos deben ser concisos, ingeniosos, y apelar a emociones reales de creadores, programadores, marketers, emprendedores o usuarios de redes sociales en general.
IMPORTANTE: Devuelve la respuesta en español estrictamente en formato JSON con la clave memeOptions (array de objetos con topText, bottomText y description), sin ningún formato markdown extra.`;

    const contextText = `Detalles de la imagen: "${imagePrompt || ''}"\nTema/Idea adicional del usuario: "${customTheme || ''}"`;

    const data = await chatJson({
      system: systemInstruction,
      user: `Por favor genera ideas de memes muy ocurrentes utilizando esta información:\n${contextText}`
    });
    res.json(data);
  } catch (error: any) {
    console.info("ℹ️ Generador Meme Fallback: opciones locales activadas.");

    const keywords = `${imagePrompt || ''} ${customTheme || ''}`.toLowerCase();

    let customizedFallback = [
      { topText: "DICE QUE ES RECREO CREATIVO", bottomText: "LLEVA 3 HORAS BUSCANDO LA FUENTE PERFECTA", description: "Obsesión de creadores de contenido." },
      { topText: "CUANDO EXPORTAS TU PROYECTO", bottomText: "Y FUNCIONA AL PRIMER INTENTO SIN ERRORES", description: "Felicidad pura e inesperada." },
      { topText: "PLANIFICANDO CONTENIDO EN CALENDARIO", bottomText: "TERMINO HACIENDO MEMES DE GATITOS", description: "Distración clásica del estratega." },
      { topText: "MI CARA CUANDO EL ALGORITMO", bottomText: "DECIDE RECOMENDAR UN CONTENIDO DE HACE UN AÑO", description: "El caprichoso algoritmo de redes." }
    ];

    if (keywords.includes("ia") || keywords.includes("ai") || keywords.includes("inteligencia")) {
      customizedFallback = [
        { topText: "LE PIDO A LA IA QUE RESUELVA MI VIDA", bottomText: "ME DEVUELVE UNA LISTA DE TAREAS PENDIENTES", description: "La cruda realidad asistida por IA." },
        { topText: "CREANDO UN BORRADOR CON IA", bottomText: "Y DICIÉNDOLE 'SÉ MÁS DIVERTIDO Y MENOS CORPORATIVO'", description: "Típico afinamiento de prompts de IA." },
        { topText: "PROBANDO EL CÓDIGO GENERADO POR IA", bottomText: "FUNCIONA, PERO NO SÉ CÓMO NI POR QUÉ", description: "Misterio del código autogenerado." },
        { topText: "CUANDO LE DICES 'SÓLO CORRIGE EL TONO'", bottomText: "Y LA IA REESCRIBE TU ARTÍCULO ENTERO", description: "Exceso de entusiasmo sintético." }
      ];
    } else if (keywords.includes("diseño") || keywords.includes("imagen") || keywords.includes("logo") || keywords.includes("foto")) {
      customizedFallback = [
        { topText: "DICE QUE ES UN DISEÑO PREMIUM", bottomText: "ES SÓLO UN GATO CON LENTES DE SOL Y FONDO NEÓN", description: "Sarcasmo de la estética moderna." },
        { topText: "YO MIRANDO LA IMAGEN GENERADA", bottomText: "TRATANDO DE CONTAR CÓMO TIENE 7 DEDOS", description: "Detalles curiosos del arte con IA." },
        { topText: "EL CLIENTE ENVIANDO EL NUEVO LOGOTIPO", bottomText: "Viene pegado en un archivo Word (.docx)", description: "Histórica pesadilla de todo diseñador." },
        { topText: "CUANDO PREGUNTAS SI ESTÁ EN ALTA RESOLUCIÓN", bottomText: "Y TE MANDAN UNA CAPTURA DE PANTALLA DE WHATSAPP", description: "Calidad de imagen y optimizaciones virtuales." }
      ];
    }

    res.json({ memeOptions: customizedFallback });
  }
};

// ── GENERATE IMAGE (básico) ──
export const handleGenerateImage: Handler = async (req, res) => {
  const access = await resolveAiAccess(req, res);
  if (!access.allowed) return;

  const { prompt, aspectRatio } = req.body || {};
  if (!prompt) {
    res.status(400).json({ error: "El campo 'prompt' es obligatorio." });
    return;
  }

  try {
    if (!access.useExternalAi) {
      throw new Error("Sesión requerida para generación de imágenes con IA (usando SVG local).");
    }
    let imageUrl = await generateImage({ prompt, aspectRatio: aspectRatio || "1:1" });
    if (blobAvailable() && access.userId && imageUrl.startsWith("data:image/")) {
      try {
        const uploaded = await uploadDataUrlToBlob(imageUrl, { prefix: "ai-images" });
        imageUrl = uploaded.url;
      } catch (blobErr: any) {
        console.warn("⚠️ No se pudo promover imagen IA a Vercel Blob:", blobErr.message);
      }
    }
    res.json({ imageUrl });
  } catch (error: any) {
    console.info("ℹ️ Image Generator: fallback SVG local activado. " + error.message);
    const base64Svg = generateLocalImageFallback(prompt);
    res.json({ imageUrl: `data:image/svg+xml;base64,${base64Svg}`, isOfflineSimulated: true });
  }
};

// ── GENERATE ADVANCED IMAGE / EDICIÓN ──
export const handleGenerateAdvancedImage: Handler = async (req, res) => {
  const access = await resolveAiAccess(req, res);
  if (!access.allowed) return;

  const { prompt, aspectRatio, inputImage, inputMimeType } = req.body || {};
  if (!prompt) {
    res.status(400).json({ error: "El campo 'prompt' es obligatorio." });
    return;
  }

  try {
    if (!access.useExternalAi) {
      throw new Error("Sesión requerida para edición avanzada con IA (usando SVG local).");
    }
    const cleanBase64 = inputImage
      ? inputImage.replace(/^data:image\/[\w+.-]+;base64,/, "")
      : undefined;

    let imageUrl = await generateImage({
      prompt,
      aspectRatio: aspectRatio || "1:1",
      inputImage: cleanBase64,
      inputMimeType: inputMimeType || "image/png",
    });
    if (blobAvailable() && access.userId && imageUrl.startsWith("data:image/")) {
      try {
        const uploaded = await uploadDataUrlToBlob(imageUrl, { prefix: "ai-images" });
        imageUrl = uploaded.url;
      } catch (blobErr: any) {
        console.warn("⚠️ No se pudo promover imagen avanzada IA a Vercel Blob:", blobErr.message);
      }
    }
    res.json({ imageUrl });
  } catch (error: any) {
    console.warn("⚠️ Advanced Image falló, usando generador SVG local:", error.message);
    const base64Svg = generateLocalImageFallback(prompt);
    res.json({ imageUrl: `data:image/svg+xml;base64,${base64Svg}`, isOfflineSimulated: true });
  }
};

// ── TRANSCRIBE AUDIO (Whisper vía Groq) ──
export const handleTranscribeAudio: Handler = async (req, res) => {
  const access = await resolveAiAccess(req, res);
  if (!access.allowed) return;

  const { audioBytes, mimeType } = req.body || {};
  if (!audioBytes) {
    res.status(400).json({ error: "El campo 'audioBytes' es obligatorio (base64)." });
    return;
  }

  if (!process.env.GROQ_API_KEY) {
    res.status(503).json({ error: "Transcripción por voz no disponible: GROQ_API_KEY no está configurada en el servidor." });
    return;
  }

  if (!access.useExternalAi) {
    res.status(401).json({ error: "Inicia sesión para utilizar la transcripción por voz con Whisper." });
    return;
  }

  try {
    const text = await transcribeAudio(audioBytes, mimeType || "audio/webm");
    res.json({ text });
  } catch (error: any) {
    console.error("Error transcribing audio:", error);
    res.status(500).json({ error: "No se pudo transcribir el audio: " + error.message });
  }
};

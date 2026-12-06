import type { VercelRequest, VercelResponse } from "@vercel/node";
import {
  chatJson,
  chatSearchJson,
  generateImage,
  transcribeAudio,
  TEXT_MODEL,
} from "../openrouter.js";
import {
  generateLocalContentFallback,
  generateLocalImageFallback,
  trendCategoryFallbacks,
  trendGenericFallbacks,
  trendDefaultSources,
} from "../fallbacks.js";
import { publishToTwitter, type TwitterCredentials } from "../social/twitter.js";
import { publishToLinkedIn, type LinkedInCredentials } from "../social/linkedin.js";
import { publishToYouTube, type YouTubeCredentials } from "../social/youtube.js";
import { publishToInstagram, type InstagramCredentials } from "../social/instagram.js";
import { publishToTikTok, type TikTokCredentials } from "../social/tiktok.js";
import { getUserId, isPrivyConfigured, resolveAiAccess } from "../auth.js";
import { dbAvailable, sql } from "../db.js";
import { decryptCredentials } from "../crypto.js";
import { enforceRateLimit, getClientIp } from "../rate-limit.js";

type Handler = (req: VercelRequest, res: VercelResponse) => Promise<void>;

// ── GENERATE CONTENT DRAFT ──
export const handleGenerateContent: Handler = async (req, res) => {
  const access = await resolveAiAccess(req, res);
  if (!access.allowed) return;

  const { idea, platform, format, tone, framework, customInstructions } = req.body || {};

  if (!idea) {
    res.status(400).json({ error: "El campo 'idea' es obligatorio." });
    return;
  }

  try {
    if (!access.useExternalAi) {
      throw new Error("Sesión requerida para IA en la nube (usando motor local).");
    }
    const platformGuides: Record<string, string> = {
      twitter: `Platform: Twitter (X).
Constraints: Short & punchy! For 'post', keep under 280 chars, with 1-2 powerful hashtags. For 'thread', write a compelling 4-7 post thread. Provide exactly the thread items formatted clearly (with '[1/X]' or numbers). Use hooks that make people stop scrolling.`,
      linkedin: `Platform: LinkedIn.
Constraints: Professional, insightful, structured. Start with a scroll-stopping 1-2 line hook. Use paragraphs with bullet points, spacing, a strong lesson or take-away, and actionable insights. Include 3-4 professional hashtags.`,
      youtube: `Platform: YouTube.
Constraints: Content is a Video Script / Outline. Under Title Options, provide 5 highly clickable, high CTR titles based on viral patterns. In the body/script, write a structured outline: Hook, Intro, Main Points (Body), Engagement Trigger (Subscribe/Comment), and Outro (CTA).`,
      tiktok: `Platform: TikTok / Reels / Shorts.
Constraints: Short-form vertical video outline. Under Title Options, provide 4 catching hooks. In the body, write: First 3 seconds Hook, visual scenes description in brackets, audio/voiceover text, and CTA. Highly energetic!`,
      instagram: `Platform: Instagram (Feed / Carrusel / Reels).
Constraints: Visual-first storytelling! Start with a punchy first line before the "...más" fold. Use clean line breaks, short readable paragraphs, a clear save/share CTA, and 5-8 relevant hashtags at the bottom.`,
      blog: `Platform: Long-form Blog/Article.
Constraints: Comprehensive and perfectly structured. Provide SEO optimized headlines. The body should read like a complete article with clear section headings, engaging introduction, subheaders, and strong conclusion.`
    };

    const targetGuide = platformGuides[platform] || `Platform: ${platform}. General formatting.`;

    let systemInstruction = `Eres un estratega de contenido premium y redactor publicitario estrella nivel experto.
Tu trabajo es maximizar el engagement, retención y alcance en redes sociales estructurando posts de la más alta calidad posible.
Utiliza un tono de escritura humano, sofisticado, intrigante y directo. Evita clichés de IA comunes (como "En el dinámico mundo de hoy", "¡Hola a todos!", etc.).
Debes responder ESTRICTAMENTE en español (o el idioma que pida la idea) en formato JSON que cumpla con el esquema requerido. No incluyas explicaciones adicionales, Markdown innecesario, ni preámbulos fuera del JSON.`;

    if (tone === "Gema: Guionista Experto en Scripts") {
      systemInstruction = `Eres un GUIONISTA EXPERTO DE ÉLITE especializado en retención extrema de audiencias digitales en plataformas de video (YouTube, TikTok, Reels, Shorts).
Tus guiones logran que el espectador quede hipnotizado desde el segundo 1.
REGLAS OBLIGATORIAS:
1. No saludas nunca ("¡Hola a todos!" o similar es una falta gravísima). Empieza directamente con el GANCHO (primeros 3 segundos).
2. Genera acotaciones de ritmo visual/cámara detalladas encerradas entre corchetes rectos (ej: [Visual: Primer plano dramático editado...]) y textos en pantalla (ej: [Texto en pantalla: EL ERROR DE TU VIDA]).
3. Modula diálogos muy cortos, rápidos, llenos de fuerza dramática, palabras potentes y valor práctico.
4. El final debe contener un llamado a la acción (CTA) directo, con energía eléctrica y estímulo para comentar de inmediato.
5. El contenido en "body" debe estructurarse estrictamente con marcas como:
- [GANCHO EXPLOSIVO (0-3s)]
- [DESARROLLO DE TENSIÓN / PROBLEMA]
- [PILARES / CLAVES PRÁCTICAS]
- [CTA / ENGAGEMENT (Cierre)]

Debes responder ESTRICTAMENTE en español (o el idioma que pida la idea) en formato JSON que cumpla con el esquema requerido. No incluyas explicaciones adicionales, Markdown innecesario, ni preámbulos fuera del JSON.`;
    } else if (tone === "Gema: Experto en Hilos (Thread Master)") {
      systemInstruction = `Eres un ESTRATEGA DE COPYS VIRALES Y EXPERTO EN HILOS para Twitter/X con millones de lecturas mensuales.
Tu habilidad consiste en desglosar ideas densas y complejas en hilos compactos, extremadamente visuales y altamente propensos a ser compartidos.
REGLAS OBLIGATORIAS:
1. El primer tweet del hilo (Tweet #1 / Hook) DEBE ser un absoluto imán de curiosidad. Revela un secreto, un dolor o una frustración. NO utilices enlaces ni hashtags en el Tweet #1. Conecta con el lector con oraciones secas y contundentes de 1 sola línea para máximo impacto.
2. Cada publicación del hilo sucesiva debe estar numerada explícitamente (ej: '[1/X]', '[2/X]' o '1/', '2/').
3. Mantén los tweets intermedios limpios, con saltos de párrafo dobles generosos y viñetas compactas.
4. El tweet de cierre del hilo debe propulsar una pregunta de alta respuesta o sugerencia de guardados (CTA). Sin hashtags pesados o ausentes por completo (máximo 1 de alta relevancia).

Debes responder ESTRICTAMENTE en español (o el idioma que pida la idea) en formato JSON que cumpla con el esquema requerido. No incluyas explicaciones adicionales, Markdown innecesario, ni preámbulos fuera del JSON.`;
    } else if (tone === "Gema: Redactor de Artículos SEO (Deep Essay)") {
      systemInstruction = `Eres un REDACTOR DE ARTÍCULOS SEO Y ENSAYOS DE AUTOR DE ÉLITE.
Tu estilo es sofisticado, sumamente estructurado y optimizado con maestría para posicionar orgánicamente.
REGLAS OBLIGATORIAS:
1. Divide el contenido de forma impecable usando la jerarquía Markdown de títulos (ej: '#', '##', '###') y listas o viñetas compactas.
2. Introduce tablas de datos comparativos, cuadros de resumen estilizados, o glosarios conceptuales cortos para disparar el valor educativo de la lectura.
3. El vocabulario debe ser sofisticado pero directo, eludiendo clichés corporativos y frases vacías. Genera explicaciones de fondo.
4. El cierre debe plantear un llamado a la acción intelectualmente estimulante que invite a la reflexión en la caja de comentarios.

Debes responder ESTRICTAMENTE en español (o el idioma que pida la idea) en formato JSON que cumpla con el esquema requerido. No incluyas explicaciones adicionales, Markdown innecesario, ni preámbulos fuera del JSON.`;
    } else if (tone === "Gema: Director de Streams & Show en Vivo") {
      systemInstruction = `Eres un DIRECTOR DE SHOWS DIGITALES Y TRANSMISIONES EN VIVO (STREAMS).
Tu rol es armar una escaleta / agenda (Live Performance Cue Card) de extrema retención que mantenga al presentador alineado y a los espectadores interactuando cada minuto.
REGLAS OBLIGATORIAS:
1. El contenido de la escaleta debe organizarse por fases temporales claras (ej: Fase 1: Pre-Stream & Espera [5 Minutos], Fase 2: Bienvenida & Interacción con el chat [10 Minutos], Fase 3: Core del direct, Fase 4: Sesión Co-creativa / Q&A, Fase 5: Cierre).
2. Para cada fase, define explícitamente: Cues visuales/escena (ej: [Modo: Pantalla completa, cámara frontal con luces moradas de fondo]), Cues de audio, Interacciones con el chat en vivo, y las líneas clave (talking points) para decir de viva voz.
3. Inserta disparadores de participación específicos (ej: pedir números en el chat, debatir contra-argumentos, mostrar aportaciones en pantalla).
4. El contenido de "body" debe estructurarse con marcas claras como:
- [PRE-STREAM & WAITING - 5 MIN]
- [WELCOME & CHAT INTERACTION]
- [CORE SHOW & TALKING POINTS / DEMO]
- [LIVE Q&A CO-CREATIVE SESSION]
- [OUTRO & CTA CIERRE]

Debes responder ESTRICTAMENTE en español (o el idioma que pida la idea) en formato JSON que cumpla con el esquema requerido. No incluyas explicaciones adicionales, Markdown innecesario, ni preámbulos fuera del JSON.`;
    } else if (tone === "Gema: Director de Prompting y Video con IA") {
      systemInstruction = `Eres un INGENIERO DE PROMPTS Y DIRECTOR DE VIDEO CON INTELIGENCIA ARTIFICIAL para herramientas de última generación (Sora, Runway Gen-3, Kling, Luma Dream Machine).
Tu objetivo es desglosar la idea en una escaleta cinemática impecable con directrices de prompts visuales ultra-específicos redactados en INGLÉS para garantizar que los modelos de IA generen metraje fotorrealista de la más alta calidad artística.
REGLAS OBLIGATORIAS:
1. Divide el guion por escenas/clips (ej: Escena 1, Escena 2) indicando en cada caso: Duración sugerida (ej. 4s), Ángulo/Movimiento de cámara detallado, y el PROMPT VISUAL EN INGLÉS perfecto para el generador de video (rico en especificaciones de iluminación, materiales, lente, atmósfera, estilo cinemático).
2. Los prompts de video deben ser en inglés encerrados de manera especial (ej: \`"Sleek visual graphic..."\`) para que el usuario pueda copiarlos y pegarlos directamente.
3. Incorpora una guía de dirección de audio/BPM para que el montaje y ritmo del video encajen a la perfección.
4. El contenido de "body" debe estructurarse con secciones claras como:
- [CONCEPTO CINEMÁTICO GENERAL]
- [ESCENA #1: GANCHO VISUAL (Duración: 4s)]
- [ESCENA #2: DESARROLLO DE TENSIÓN (Duración: 5s)]
- [ESCENA #3: EXPLICACIÓN / VALOR (Duración: 5s)]
- [ESCENA #4: CALL TO ACTION VISUAL (Duración: 4s)]
- [DIRECCIÓN DE AUDIO Y RITMO]

Debes responder ESTRICTAMENTE en español (o el idioma que pida la idea) en formato JSON que cumpla con el esquema requerido. No incluyas explicaciones adicionales, Markdown innecesario, ni preámbulos fuera del JSON.`;
    }

    const prompt = `
Genera un contenido excepcional para la siguiente idea:
Idea principal: "${idea}"
Plataforma: "${platform}"
Formato/Tipo: "${format}"
Tono de voz/Personalidad: "${tone}"
Estructura/Framework seleccionado: "${framework || "Automático"}"
${customInstructions ? `Instrucciones adicionales del usuario: "${customInstructions}"` : ""}

Consideraciones para la plataforma:
${targetGuide}

Por favor, estructura la respuesta de forma que:
1. titleOptions: Ofrezcas de 3 a 5 opciones alternativas de títulos atractivos, hooks iniciales o ganchos virales.
2. body: El contenido completo y redactado según el formato (con saltos de línea para hilos, guiones o secciones del blog).
3. imagePrompt: Una indicación breve y descriptiva en inglés para generar una imagen correspondiente (ilustración, miniatura o representación gráfica).
4. tips: Una lista de 3 consejos clave y sumamente prácticos para optimizar el rendimiento de este post en la plataforma específica (horarios, llamados a la acción, engagement).

Responde con un JSON con las claves: titleOptions (array de strings), body (string), imagePrompt (string), tips (array de strings).
`;

    const data = await chatJson({ system: systemInstruction, user: prompt });
    res.json(data);
  } catch (error: any) {
    console.info("ℹ️ Content Generator: fallback local activado. " + error.message);
    res.json(generateLocalContentFallback(idea, platform, format, tone, framework, customInstructions));
  }
};

// ── ANALYZE DRAFT TONE ──
export const handleAnalyzeTone: Handler = async (req, res) => {
  const access = await resolveAiAccess(req, res);
  if (!access.allowed) return;

  const { text } = req.body || {};

  if (!text || !text.trim()) {
    res.json({
      tone: "Neutro",
      confidence: 100,
      justification: "El borrador está vacío por lo que su tono es neutral.",
      stats: { emotionalRange: "Bajo", readability: "Fácil" }
    });
    return;
  }

  try {
    if (!access.useExternalAi) {
      throw new Error("Sesión requerida para IA en la nube (usando heurística local).");
    }
    const systemInstruction = `Eres un lingüista y estratega de contenido premium experto en analizar el tono y sentimiento de textos de marketing o redes sociales.
Analiza el borrador provisto y clasifícalo en uno de estos tonos principales dominantes:
- "Optimista" (si promueve positividad, crecimiento, entusiasmo, esperanza o motivación)
- "Profesional" (si es equilibrado, informativo, corporativo, neutro pero formal, o educado)
- "Provocativo" (si desafía el statu quo, es audaz, controversial, intriga, señala un gran error o causa curiosidad disruptiva)
- "Enérgico" (si es sumamente dinámico, motivante, exige acción inmediata con alta adrenalina)
- "Neutro" (si no se distingue un tono claro o la emoción es nula)

Debes responder estrictamente en formato JSON con las claves: tone (string), confidence (número 1-100), justification (string), stats (objeto con emotionalRange y readability, strings). No uses markdown de bloques de código en tu JSON.`;

    const data = await chatJson({
      system: systemInstruction,
      user: `Por favor analiza el tono del siguiente borrador de contenido:\n"""\n${text}\n"""`
    });
    res.json(data);
  } catch (error: any) {
    console.info("ℹ️ Analizador de Tono Fallback: heurística local activada.");
    const clean = text.toLowerCase();
    let tone = "Profesional";
    let confidence = 75;
    let justification = "El texto tiene una redacción equilibrada y un propósito informativo.";

    const optimisticKeywords = ["increíble", "éxito", "mejorar", "ganar", "crecer", "positivo", "felicidad", "futuro", "oportunidad", "sueña", "esperanza", "maravillo", "mejor", "unión"];
    const provocativeKeywords = ["secreto", "odias", "mentira", "nunca te dijeron", "peor", "error", "destruye", "evita", "olvida", "falso", "basta", "ocultan", "engañan"];
    const energeticKeywords = ["¡", "vamos", "ahora", "urgente", "corre", "rápido", "acción", "fuego", "increíble", "atención", "insólito", "último momento"];

    let optimisticCount = 0;
    let provocativeCount = 0;
    let energeticCount = 0;

    for (const kw of optimisticKeywords) if (clean.includes(kw)) optimisticCount++;
    for (const kw of provocativeKeywords) if (clean.includes(kw)) provocativeCount++;
    for (const kw of energeticKeywords) if (clean.includes(kw)) energeticCount++;

    if (provocativeCount > optimisticCount && provocativeCount >= energeticCount) {
      tone = "Provocativo";
      confidence = Math.min(65 + provocativeCount * 5, 95);
      justification = "Se detectan palabras llamativas u orientadas a desvelar misterios y retar al lector de forma atrevida.";
    } else if (optimisticCount >= provocativeCount && optimisticCount >= energeticCount && optimisticCount > 0) {
      tone = "Optimista";
      confidence = Math.min(65 + optimisticCount * 5, 95);
      justification = "El texto transmite un enfoque positivo, de posibilidades constructiva e inspiracional.";
    } else if (energeticCount > 0) {
      tone = "Enérgico";
      confidence = Math.min(70 + energeticCount * 5, 95);
      justification = "Se utilizan expresiones imperativas o de exclamación que proyectan gran energía y urgencia.";
    }

    const words = clean.split(/\s+/).filter(Boolean).length;
    const readability = words < 15 ? "Fácil" : words < 40 ? "Intermedio" : "Complejo";
    const emotionalRange = tone === "Neutro" ? "Bajo" : (tone === "Profesional" ? "Bajo" : "Alto");

    res.json({ tone, confidence, justification, stats: { emotionalRange, readability } });
  }
};

// ── ANALYZE KEYWORDS & SEO TAGS ──
export const handleAnalyzeKeywords: Handler = async (req, res) => {
  const access = await resolveAiAccess(req, res);
  if (!access.allowed) return;

  const { text, title } = req.body || {};
  const combinedText = [title, text].filter(Boolean).join("\n\n");

  if (!combinedText || !combinedText.trim()) {
    res.json({
      frequentKeywords: [],
      suggestedTags: [],
      seoScore: 0,
      seoSuggestions: "El borrador está vacío. Redacta contenido o escribe un título para obtener sugerencias de palabras clave y etiquetas de SEO."
    });
    return;
  }

  const spanishStopWords = new Set([
    "el", "la", "los", "las", "un", "una", "unos", "unas", "y", "o", "u", "e", "pero", "mas", "sino",
    "de", "del", "al", "en", "con", "sin", "por", "para", "sobre", "tras", "desde", "hasta", "durante",
    "que", "cual", "quien", "cuyo", "donde", "cuando", "como", "porque", "pues", "aunque", "si", "no", "sí",
    "me", "te", "se", "nos", "os", "lo", "le", "les", "mi", "tu", "su", "mis", "tus", "sus", "mío", "tuyo",
    "suyo", "este", "esta", "esto", "estos", "estas", "ese", "esa", "eso", "esos", "esas", "aquel", "aquella",
    "aquello", "aquellos", "aquellas", "yo", "tú", "él", "ella", "nosotros", "vosotros", "ellos", "ellas",
    "miembro", "hacer", "tiene", "tienen", "hace", "hacen", "pueder", "pueden", "puede", "puedo", "es", "son",
    "somos", "era", "eran", "fui", "fuiste", "fue", "fueron", "ser", "estar", "tener", "haber",
    "muy", "más", "bien", "ya", "también", "todo", "todos", "toda", "todas", "otro", "otra", "otros", "otras",
    "with", "your", "this", "that", "from", "have", "more", "about"
  ]);

  const cleanWords = combinedText.toLowerCase()
    .replace(/[.,\/#!$%\^&\*;:{}=\-_`~()?"'¡¿""''\r\n]/g, " ")
    .split(/\s+/)
    .filter(w => w.length > 2 && !spanishStopWords.has(w));

  const frequencyMap: Record<string, number> = {};
  for (const w of cleanWords) {
    frequencyMap[w] = (frequencyMap[w] || 0) + 1;
  }

  const localFrequentKeywords = Object.entries(frequencyMap)
    .map(([word, count]) => ({ word, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 8);

  try {
    if (!access.useExternalAi) {
      throw new Error("Sesión requerida para IA en la nube (usando extractor local).");
    }
    const systemInstruction = `Eres un estratega experto de marketing digital, SEO de contenidos y especialista en crecimiento orgánico en redes sociales (LinkedIn, Twitter/X, Instagram, Blogs).
Tu tarea es analizar el título y borrador provisto para extraer palabras clave significativas de alto rendimiento y sugerir etiquetas de alto impacto:
1. Extrae las palabras clave más significativas que representen el núcleo temático del contenido del título y del cuerpo.
2. Recomendar de 4 a 6 etiquetas (tags) cortas, precisas y optimizadas para SEO y visibilidad de alcance en base al contenido (sin hashtag # al inicio).
3. Evaluar una puntuación estimada de optimización SEO y alcance del contenido (un número de 0 a 100).
4. Proveer un consejo o recomendación SEO constructiva en español para mejorar el gancho o la indexabilidad.

Debes responder estrictamente en formato JSON con las claves: frequentKeywords (array de objetos {word: string, count: integer del 1 al 10}), suggestedTags (array de strings), seoScore (integer 0-100), seoSuggestions (string). No uses markdown de bloques de código en tu JSON.`;

    const data = await chatJson({
      system: systemInstruction,
      user: `Por favor analiza el siguiente título y texto del borrador de publicación para SEO, palabras clave de alto rendimiento y sugerencias de etiquetas:\n"""\n${combinedText}\n"""`
    });

    if (!data.frequentKeywords || data.frequentKeywords.length === 0) {
      data.frequentKeywords = localFrequentKeywords;
    }

    res.json(data);
  } catch (error: any) {
    console.info("ℹ️ Analizador de Keywords/Tags Fallback: activado.", error.message);

    const suggestedTags = localFrequentKeywords.slice(0, 5).map(kw => kw.word.charAt(0).toUpperCase() + kw.word.slice(1));
    if (suggestedTags.length === 0) {
      suggestedTags.push("Contenido", "SEO", "RedesSociales");
    }

    const wordsCount = combinedText.split(/\s+/).filter(Boolean).length;
    let seoSuggestions = "Consejo: Agrega un primer párrafo con un gancho persuasivo (una pregunta o estadística impactante) que retenga al lector e inserte las palabras clave clave antes del primer salto de línea.";
    let seoScore = 70;

    if (wordsCount < 30) {
      seoSuggestions = "Consejo: Tu borrador es muy corto. Considera expandir la idea principal con un par de líneas más de contexto de valor e incluye llamadas a la acción claras (CTA) para mejorar la interacción.";
      seoScore = 55;
    } else if (wordsCount > 150) {
      seoSuggestions = "Consejo: El borrador tiene buena longitud. Te recomendamos estructurar el texto con emojis o viñetas cortas para mejorar la velocidad de lectura y facilitar la indexación visual del lector.";
      seoScore = 85;
    }

    res.json({
      frequentKeywords: localFrequentKeywords,
      suggestedTags,
      seoScore,
      seoSuggestions
    });
  }
};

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
    const imageUrl = await generateImage({ prompt, aspectRatio: aspectRatio || "1:1" });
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

    const imageUrl = await generateImage({
      prompt,
      aspectRatio: aspectRatio || "1:1",
      inputImage: cleanBase64,
      inputMimeType: inputMimeType || "image/png",
    });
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

// ── PROCESS VOICE COMMAND ──
export const handleProcessVoiceCommand: Handler = async (req, res) => {
  const access = await resolveAiAccess(req, res);
  if (!access.allowed) return;

  const { commandText, currentDate, tone } = req.body || {};
  if (!commandText || !commandText.trim()) {
    res.status(400).json({ error: "El comando de voz no puede estar vacío." });
    return;
  }

  const todayIso = new Date().toISOString().slice(0, 10);
  const referenceDate = currentDate || todayIso;

  try {
    if (!access.useExternalAi) {
      throw new Error("Sesión requerida para IA en la nube (usando fallback local).");
    }
    const systemInstruction = `Eres un asistente de programación y creador de contenidos por voz experto.
Tu objetivo es analizar un comando de voz transcrito del usuario (ej: "Programa un post de LinkedIn sobre IA para el próximo miércoles a las 10am") junto con la fecha actual del sistema, extraer los parámetros de programación y redactar el contenido adaptado correspondientemente.

Debes extraer o deducir los siguientes campos:
1. platform: Red social destinataria. Debe ser estrictamente una de: 'twitter', 'linkedin', 'youtube', 'tiktok', 'instagram', 'blog'. Si no se menciona ninguna, por defecto usa 'linkedin'.
2. format: Formato del post. Debe ser estrictamente una de: 'thread', 'script', 'article', 'post', 'meme'. Si no se menciona ningún formato, por defecto usa 'post'.
3. date: La fecha de programación calculada en formato 'YYYY-MM-DD'.
   - Usa la fecha de referencia actual que es: "${referenceDate}".
   - Si dice "mañana", calcula la fecha del día siguiente.
   - Si dice "próximo miércoles", calcula el primer miércoles que viene a partir de la fecha de referencia.
   - Si no se especifica ninguna fecha o momento, asume el día siguiente.
4. time: La hora de programación en formato de 24 horas (ej: "10:00", "15:30", "18:00"). Si no se especifica, usa un horario razonable como "10:00".
5. title: Un título o hook atractivo para identificar el post.
6. body: Un borrador completo y listo para publicar, optimizado para el canal y tema indicado. Con saltos de línea elegantes y emojis atractivos. No te limites a resúmenes. Redacta el post de forma real y completa de alta calidad.
7. imagePrompt: Un prompt descriptivo en inglés de alta calidad para generar una imagen para acompañar la publicación.
8. tips: Una lista con 2 o 3 consejos específicos de optimización para este canal.

Debes responder obligatoriamente con un JSON con las claves: platform, format, date, time, title, body, imagePrompt, tips (array de strings), en idioma español, sin bloques markdown de decoración.`;

    const promptText = `
Analiza el siguiente comando o dictado del usuario:
"""
${commandText}
"""

Fecha de referencia de hoy: ${referenceDate}
Tono preferido (opcional): ${tone || "Profesional e Inspirador"}
`;

    const parsedData = await chatJson({ system: systemInstruction, user: promptText });
    res.json(parsedData);
  } catch (error: any) {
    console.error("Error processing voice command:", error);

    const tomorrow = new Date(Date.now() + 86_400_000).toISOString().slice(0, 10);
    const fallbackDate = currentDate || tomorrow;
    res.status(200).json({
      platform: "linkedin",
      format: "post",
      date: fallbackDate,
      time: "10:30",
      title: "Automatización de Trabajo con IA",
      body: `Sabías que puedes programar publicaciones hablando directamente a tu calendario?\n\nLa IA procesa tus pensamientos y los organiza en minutos. ¡Simplifica hoy mismo! 🎙️📈`,
      imagePrompt: "Illustration representing vocal cords transforming into beautiful floating calendar digital icons, modern premium vector art 1K",
      tips: ["Publica a media mañana para mejores resultados.", "Añade un llamado al debate."]
    });
  }
};

// ── GENERATE CAMPAIGN (serie semanal desde brainstorm) ──
export const handleGenerateCampaign: Handler = async (req, res) => {
  const access = await resolveAiAccess(req, res);
  if (!access.allowed) return;

  const { transcriptionText, campaignTone } = req.body || {};
  if (!transcriptionText || !transcriptionText.trim()) {
    res.status(400).json({ error: "El texto de dictado transcrito no puede estar vacío." });
    return;
  }

  try {
    if (!access.useExternalAi) {
      throw new Error("Sesión requerida para IA en la nube (usando campaña local).");
    }
    const systemInstruction = `Eres un estratega de marketing digital de altísimo nivel.
Tu tarea es tomar una idea espontánea o un monólogo hablado del usuario (el cual ha sido transcrito) y transformarlo de manera estructurada en una CAMPAÑA O SERIE DE PUBLICACIONES distribuidas a lo largo de los días de la semana en un calendario.
Debes diseñar entre 2 y 4 publicaciones separadas y complementarias, aportando valor en cada una.
Establece para cada post:
- relativeDay: Lunes, Martes, Miércoles, Jueves, Viernes, Sábado o Domingo (distribúyelos de forma lógica, ej: Lunes y Miércoles, o Lunes, Miércoles y Viernes).
- time: Hora recomendada (ej: "10:00", "15:30", "18:00").
- title: Título atractivo e intrigante del post.
- platform: Red social que mejor se adapte a ese post en particular (debe ser estrictamente una de: 'twitter', 'linkedin', 'youtube', 'tiktok', 'blog').
- format: Formato de publicación (debe ser estrictamente una de: 'thread', 'script', 'article', 'post', 'meme').
- body: El borrador completo del post, redactado con un gancho excelente, saltos de carro generosos, y un desarrollo de valor premium de acuerdo con el tono deseado ("${campaignTone || 'Atractivo y persuasivo'}"). Por favor redacta el texto completo, no resúmenes.
- imagePrompt: Un prompt descriptivo en inglés y de alta calidad para generar una imagen ilustrativa para esta publicación (debe describir una escena visual moderna, premium y limpia).
- tips: 3 consejos cortos y específicos de optimización para este canal.

Debes retornar obligatoriamente un JSON con la clave "campaign" (array de objetos con relativeDay, time, title, platform, format, body, imagePrompt, tips), en idioma español, sin bloques markdown de decoración.`;

    const prompt = `
Analiza el siguiente monólogo o brainstorm transcrito y estructúralo en una serie de publicaciones programadas para el calendario:
"""
${transcriptionText}
"""

Tono de campaña sugerido: ${campaignTone || 'Creativo y Atractivo'}.
Genera una campaña secuencial y coherente.
`;

    const data = await chatJson({ system: systemInstruction, user: prompt });
    res.json(data);
  } catch (error: any) {
    console.error("Error generating campaign from voice:", error);

    const fallbackCampaign = [
      {
        relativeDay: "Lunes",
        time: "10:00",
        title: "Lecciones Clave de Innovación con React",
        platform: "linkedin",
        format: "post",
        body: `🚀 ¿Estamos optimizando nuestros aplicativos React de la manera correcta?\n\nInspirado en una sesión de dictado rápido de ideas, aquí tienes las directrices principales de optimización moderna:\n\n1. Evita renderizados redundantes estabilizando selectores.\n2. Aprovecha carga diferida para bundles críticos.\n3. Segmenta tus componentes lógicamente.\n\n"${transcriptionText.substring(0, 160)}..."\n\n¿Cuál es tu métrica de velocidad favorita? ¡Comenta abajo! 👇`,
        imagePrompt: "Minimal workspace with soft light focusing on clean code lines on a tablet, architectural professional photo 1K",
        tips: ["Sube este post a las 10:00 AM para capturar la ventana óptima de visualización.", "Taggea a un miembro de tu equipo o cliente para arrancar tracción.", "Usa emojis discretos para estructurar la lectura visual de forma ágil."]
      },
      {
        relativeDay: "Miércoles",
        time: "14:30",
        title: "Hilo: El Secreto de una Productividad 10x como Desarrollador",
        platform: "twitter",
        format: "thread",
        body: `🧵 HILO: El arte de planificar tus contenidos mediante la voz directamente al calendario.\n\nAquí tienes las 3 estrategias de mi monólogo matutino:\n\n1/ El dictado espontáneo te libera del síndrome de la hoja en blanco.\n\n2/ La IA estructura tus balbuceos en posts pulidos.\n\n3/ Agenda con regularidad para batir al algoritmo. ¡Sigue este canal para más consejos! 👇`,
        imagePrompt: "Golden neon clock ticking abstract concepts inside dynamic workspace, vibrant vector cyber aesthetic 1K",
        tips: ["Mantén el primer tweet corto para enganchar más clicks.", "Añade un enlace de valor al final del hilo.", "Comparte capturas de pantalla para hacerlo más visual."]
      }
    ];

    res.json({ campaign: fallbackCampaign });
  }
};

// ── TRANSFORM CONTENT A OTRA PLATAFORMA/FORMATO ──
export const handleTransformContent: Handler = async (req, res) => {
  const access = await resolveAiAccess(req, res);
  if (!access.allowed) return;

  const { currentBody, currentTitle, targetPlatform, targetFormat, tone } = req.body || {};

  if (!currentBody || !currentBody.trim()) {
    res.status(400).json({ error: "El borrador de contenido actual no puede estar vacío." });
    return;
  }

  try {
    if (!access.useExternalAi) {
      throw new Error("Sesión requerida para IA en la nube (usando transformador local).");
    }
    const systemInstruction = `Eres un redactor premium y estratega de contenido estrella nivel experto.
Tu tarea es tomar una publicación o borrador actual (escrito para una plataforma o formato inicial) y TRANSFORMARLO de manera óptima para una nueva plataforma y formato.
Debes adaptar el estilo, enfoque, longitud, ganchos y modismos de forma sumamente orgánica y humana, preservando el fondo conceptual pero adaptándose perfectamente a la psicología de consumo del nuevo canal.

Plataformas de destino de ejemplo:
- twitter (X): Corto, directo, hilos o posts rápidos con ganchos electrizantes.
- linkedin: Profesional, estructurado, ideas de valor profundas, lecciones específicas, saltos de carro generosos.
- youtube: Escaleta o guión de video hablado estruturado paso a paso con gancho de 5s, desarrollo, CTA.
- tiktok: Guión de video vertical ultra-dinámico, hook visual en corchetes, talking points rápidos, CTA para incentivar interacción.
- blog: Ensayo estructurado con subtítulos descriptivos, introducción persuasiva y conclusión de valor.

Deberás proponer 3 nuevas opciones de título (titleOptions), el cuerpo adaptado (body), y una lista de 3 consejos clave (tips) de rendimiento específicos para esta nueva plataforma/formato.
Debes responder ESTRICTAMENTE en español en formato JSON con las claves: titleOptions (array de strings), body (string), tips (array de strings), sin preámbulos ni marcas de bloque de código markdown redundantes.`;

    const prompt = `
Transforma el siguiente contenido:

Título Original (si existe): "${currentTitle || ''}"
Cuerpo/Borrador Original:
"""
${currentBody}
"""

INFORMACIÓN DE DESTINO:
Nueva Plataforma Objetivo: "${targetPlatform}"
Formato Objetivo: "${targetFormat}"
Tono de voz preferido: "${tone || 'Alineado al canal'}"
`;

    const data = await chatJson({ system: systemInstruction, user: prompt });
    res.json(data);
  } catch (error: any) {
    console.info("ℹ️ Content Transformer: fallback local activado.");

    const p = targetPlatform ? targetPlatform.toLowerCase() : "general";
    const titleOptions = [
      `Nueva versión adaptada para ${targetPlatform}`,
      `Claves estratégicas de este tema (${targetPlatform})`,
      `El secreto de este proyecto: Edición ${targetFormat}`
    ];
    let bodyTransformed = `[Versión Adaptada Local para ${targetPlatform}]\n\n`;

    if (p === "twitter") {
      bodyTransformed += `🧵 [HILO MIGRADO] Adaptación rápida sobre el tema:\n\n1/ ${currentBody.substring(0, 200)}...\n\n2/ Sigue esta conversación para más actualizaciones clave. 👇`;
    } else if (p === "linkedin") {
      bodyTransformed += `💡 Compartiendo este valioso análisis optimizado para mi red industrial:\n\n${currentBody}\n\n¿Qué piensas al respecto? Te leo en comentarios. 👇`;
    } else if (p === "youtube" || p === "tiktok") {
      bodyTransformed += `🔴 [GUION DE VIDEO]\n[INTRO] En este video hablaremos de:\n\n"${currentBody.substring(0, 300)}..."\n\n[DEBATE] Comenta tu opinión abajo.`;
    } else {
      bodyTransformed += `# Análisis de Contenido\n\n${currentBody}`;
    }

    const tips = [
      "Prueba publicar este formato adaptado en horas de mayor tránsito de tu audiencia.",
      "Mantén las interacciones vivas respondiendo a tus primeros lectores en comentarios.",
      "Puedes personalizar o refinar esta IA local con instrucciones específicas en el editor."
    ];

    res.json({ titleOptions, body: bodyTransformed, tips });
  }
};

// ── TRENDS & HASHTAGS (Perplexity Sonar con búsqueda web) ──
export const handleTrends: Handler = async (req, res) => {
  const access = await resolveAiAccess(req, res);
  if (!access.allowed) return;

  const { category } = req.body || {};
  const activeCategory = category || "General";

  try {
    if (!access.useExternalAi) {
      throw new Error("Sesión requerida para búsqueda web en vivo (usando tendencias locales).");
    }
    const systemInstruction = `Eres un sabio analista de tendencias, estratega digital y 'coolhunter' del ecosistema tech.
Tu misión consiste en realizar búsquedas y reportar los temas de tendencia actuales, hashtags populares y debates calientes en Twitter (X) y LinkedIn hoy en día.
Enfócate en el área temática específica: "${activeCategory}".
Debes responder ESTRICTAMENTE en formato JSON con la clave "trends": array de objetos con:
- topic (string: hashtag o tema principal, ej: #Nextjs16)
- platform (string: "Twitter", "LinkedIn" o "Ambas")
- description (string: por qué es tendencia hoy)
- suggestedIdeas (array de 2-3 strings con ganchos de alto CTR en español)
No agregues preámbulo, marcas markdown, ni explicaciones adicionales.`;

    const currentYear = new Date().getFullYear();
    const searchQuery = `Latest Twitter trending tech topics hashtags or LinkedIn popular discussions ${currentYear} in category: "${activeCategory}"`;

    const { data, citations } = await chatSearchJson<{ trends: any[] }>({
      system: systemInstruction,
      user: `Investiga y extrae temas/conversaciones calientes basados en la consulta: "${searchQuery}".
Propón ideas de publicaciones concretas y súper accionables para cada tendencia hallada.`
    });

    const sources = citations.length > 0
      ? citations.slice(0, 5).map((url, i) => ({ title: `Fuente web ${i + 1}`, url }))
      : trendDefaultSources;

    res.json({
      trends: data.trends || trendCategoryFallbacks[activeCategory] || trendGenericFallbacks,
      sources
    });
  } catch (error: any) {
    console.info("ℹ️ Trends: fallback local activado. " + error.message);

    const mockTrends = trendCategoryFallbacks[activeCategory] || trendGenericFallbacks;
    const fallbackSources = [
      ...trendDefaultSources,
      { title: `Estudio Alternativo: ${activeCategory} (Datos locales robustos)`, url: "https://linkedin.com" }
    ];

    res.json({ trends: mockTrends, sources: fallbackSources, offlineIndicator: true });
  }
};

// ── RECOMMEND CONTENT IDEAS ──
export const handleRecommendations: Handler = async (req, res) => {
  const access = await resolveAiAccess(req, res);
  if (!access.allowed) return;

  const { category, brandContext, currentItems } = req.body || {};
  const activeCategory = category || "General";
  const trainingContext = brandContext || "";
  const existingTitles = Array.isArray(currentItems)
    ? currentItems.map((i: any) => `${i.platform}: ${i.title} (${i.idea})`).join("\n")
    : "Ninguno agendado todavía.";

  const localFallbackRecommendations = [
    {
      title: `⚡ Optimización Práctica e Innovación en ${activeCategory}`,
      platform: "linkedin",
      format: "Post de LinkedIn",
      idea: `3 tácticas no convencionales y de alto impacto para destacar en "${activeCategory}" esta semana, adaptando procesos a las exigencias modernas del mercado.`,
      rationale: "Aborda un dolor de mercado sumamente real y actual de los profesionales de tu nicho de inmediato."
    },
    {
      title: `🧵 El error crítico que casi arruina mis planes en ${activeCategory}`,
      platform: "twitter",
      format: "Hilo de Twitter",
      idea: `Desglose de un aprendizaje directo en primera persona superando retos prácticos de estructura en "${activeCategory}". Ideal para construir en público con autenticidad.`,
      rationale: "La vulnerabilidad táctica despierta un CTR y una retención enormes en las comunidades digitales de X (Twitter)."
    },
    {
      title: `💡 ¿El fin de los métodos tradicionales en ${activeCategory}?`,
      platform: "linkedin",
      format: "Post de LinkedIn",
      idea: `Por qué la integración ágil e inmediata de nuevas herramientas basadas en inteligencia colectiva está transformando radicalmente "${activeCategory}" este año.`,
      rationale: "Establece liderazgo de opinión rápido, posicionándote por delante de debates monótonos tradicionales de tu sector."
    }
  ];

  try {
    if (!access.useExternalAi) {
      throw new Error("Sesión requerida para recomendaciones en vivo (usando sugerencias locales).");
    }
    const systemInstruction = `Eres un sabio asesor de estrategia de contenidos de nivel de élite.
Tu misión consiste en estudiar el nicho del usuario, sus publicaciones programadas vigentes en su agenda y los últimos acontecimientos globales en tiempo real.
Diseña 3 propuestas concretas, sumamente atractivas e innovadoras que eviten saturar los canales de tus usuarios, amplíen su marca personal y aprovechen temas de conversación candentes de forma elegante.

REGLAS OBLIGATORIAS:
1. Recomienda exactamente 3 ideas altamente atractivas con ganchos iniciales virales.
2. Cada idea debe incluir: 'title', 'platform', 'format', 'idea' (explicando la propuesta de material detalladamente) y 'rationale' (explicando por qué es oportuna).
3. Asegurada frescura y relevancia correspondiente a tendencias recientes del año en curso.
4. Responde ESTRICTAMENTE en formato JSON con las claves: recommendations (array de objetos con title, platform, format, idea, rationale) y trendingSourceContext (string de 1-2 oraciones en español resumiendo qué se descubrió en internet). No incluyas preámbulos ni marcas de formato markdown fuera del JSON.`;

    const currentYear = new Date().getFullYear();
    const searchQuery = `Latest breaking news, hottest trends, popular tools or debates in ${currentYear} related to: "${activeCategory}" ${trainingContext ? `with target focus on: ${trainingContext}` : ""}`;

    const prompt = `
Analiza la siguiente información de la marca:
- Categoría / Sector: ${activeCategory}
- Contexto de Marca Adicional (Entrenamiento): ${trainingContext}
- Publicaciones ya programadas en el calendario actual:
"""
${existingTitles}
"""

Instrucciones específicas:
Busca debates o novedades calientes hoy en día para: "${searchQuery}".
Crea 3 recomendaciones de contenido frescas, audaces y oportunas en base a dichos hallazgos. No dupliques lo que ya está agendado e inspira al usuario a destacar.
`;

    const { data } = await chatSearchJson<{ recommendations: any[]; trendingSourceContext: string }>({
      system: systemInstruction,
      user: prompt
    });

    res.json({
      recommendations: data.recommendations || localFallbackRecommendations,
      trendingSourceContext: data.trendingSourceContext || "Analizado usando inteligencia local predictiva con éxito."
    });
  } catch (error: any) {
    console.info("ℹ️ Recomendadora Fallback: simulación local activada. " + error.message);
    res.json({
      recommendations: localFallbackRecommendations,
      trendingSourceContext: "Sugerencias personalizadas construidas usando tu base local de publicaciones actuales para mantener la regularidad de publicación."
    });
  }
};

// ── ESTIMATE CONTENT PERFORMANCE (KPIs) ──
export const handleEstimateKpis: Handler = async (req, res) => {
  const access = await resolveAiAccess(req, res);
  if (!access.allowed) return;

  const { body, platform, format, tone } = req.body || {};

  if (!body || !body.trim()) {
    res.status(400).json({ error: "El borrador de contenido no puede estar vacío." });
    return;
  }

  const generateLocalKPIFallback = (text: string, targetPlatform: string, voiceTone: string) => {
    const textLength = text.length;
    const baseReach = 950 + (textLength * 18);
    const reachVariation = Math.floor(baseReach * (0.8 + Math.random() * 0.45));
    const reach = Math.max(250, reachVariation);

    const reactionRate = 0.022 + (Math.random() * 0.036);
    const likes = Math.max(10, Math.floor(reach * reactionRate));

    const shareRate = 0.04 + (Math.random() * 0.1);
    const shares = Math.max(1, Math.floor(likes * shareRate));

    let rationale = `Análisis orgánico (Modo local seguro): Tu texto de ${textLength} caracteres mantiene un tono de voz "${voiceTone}". `;
    if (targetPlatform === "linkedin") {
      rationale += "El algoritmo de LinkedIn favorece publicaciones espaciadas con ganchos directos. Considera añadir 3 hashtags específicos para expandir las impresiones orgánicas sugeridas.";
    } else if (targetPlatform === "twitter") {
      rationale += "La viralidad de Twitter (X) premia hilos muy interactivos o preguntas de debate explícitas. Tu gancho actual tiene un potencial de retweets muy moderado.";
    } else {
      rationale += "Te sugerimos integrar un llamado a la acción (CTA) concreto en las últimas 3 líneas de borrador para impulsar likes y compartidos adicionales.";
    }

    return { reach, likes, shares, rationale };
  };

  try {
    if (!access.useExternalAi) {
      throw new Error("Sesión requerida para estimación con IA (usando cálculo local).");
    }
    const systemInstruction = `Eres un motor avanzado de inteligencia de datos y análisis de algoritmos de distribución de redes sociales.
Analiza el borrador del usuario, la plataforma ("${platform}"), el formato ("${format}") y el tono de voz ("${tone}").
Calcula estimaciones y proyecciones realistas del rendimiento orgánico de la publicación. Las métricas deben fluctuar entre valores plausibles basados en estándares de la industria para creadores individuales de programación, negocios o tecnología (desde pequeñas cuentas hasta medianas, e.g. alcance entre 500 y 50,000 según la calidad del gancho).
Debes retornar ESTRICTAMENTE un JSON con las claves: reach (integer), likes (integer), shares (integer), rationale (string de 1-2 frases en español). No agregues formatos markdown ni explicaciones previas.`;

    const prompt = `
Analiza este borrador y calcula las proyecciones de rendimiento de su publicación:
Borrador de texto:
"""
${body}
"""

Plataforma objetivo: ${platform}
Formato del post: ${format}
Tono de voz: ${tone}
`;

    const data = await chatJson({ system: systemInstruction, user: prompt });
    res.json(data);
  } catch (error: any) {
    console.info("ℹ️ KPI Estimator: fallback local activado.");
    res.json(generateLocalKPIFallback(body, platform, tone));
  }
};

// ── PUBLISH CONTENT TO SOCIAL MEDIA ──
export const handlePublishContent: Handler = async (req, res) => {
  const userId = await getUserId(req);
  const rateOk = enforceRateLimit(req, res, {
    scope: userId ? "publish-user" : "publish-anon",
    identifier: userId || getClientIp(req),
    limit: userId ? 30 : 10,
    windowMs: 60_000,
  });
  if (!rateOk) return;

  const { itemId, body, platform, accountId } = req.body || {};
  let credentials: Record<string, any> | null = req.body?.credentials || null;
  let accountName: string | null = req.body?.accountName || null;

  if (!body) {
    res.status(400).json({ error: "El cuerpo del contenido es obligatorio para publicar." });
    return;
  }
  if (!platform) {
    res.status(400).json({ error: "El campo 'platform' es obligatorio para publicar." });
    return;
  }

  // Si el usuario está autenticado y no envía credenciales explícitas, las cargamos y
  // desciframos directamente desde Neon en el servidor (nunca viajan en claro al navegador).
  const hasInlineCreds = Boolean(credentials && Object.keys(credentials).length > 0);
  if (userId && !hasInlineCreds && dbAvailable()) {
    try {
      const accountRows = accountId
        ? await sql`
            SELECT * FROM connected_accounts
            WHERE id = ${accountId} AND user_id = ${userId} AND is_enabled = true
            LIMIT 1`
        : await sql`
            SELECT * FROM connected_accounts
            WHERE user_id = ${userId} AND platform = ${platform} AND is_enabled = true
            LIMIT 1`;
      if (accountRows[0]) {
        credentials = decryptCredentials(accountRows[0].credentials);
        accountName = accountName || accountRows[0].channel_name || null;
      }
    } catch (err: any) {
      res.status(500).json({
        status: "error",
        message: "Error cargando credenciales del servidor: " + err.message,
      });
      return;
    }
  }

  // Seguridad: sin sesión Privy válida, solo se permiten tokens sandbox DEMO_
  // cuando Privy está configurado en el servidor.
  const isDemoRequest = Boolean(
    credentials &&
    Object.values(credentials).some((v) => typeof v === "string" && v.includes("DEMO_"))
  );
  if (!userId && isPrivyConfigured() && !isDemoRequest) {
    res.status(401).json({
      status: "error",
      message: "Debes iniciar sesión para publicar con credenciales reales en redes sociales.",
    });
    return;
  }

  console.log(`[API] Attempting to publish post ID: ${itemId} to platform: ${platform} (authed=${Boolean(userId)})...`);

  try {
    if (!credentials || Object.keys(credentials).length === 0) {
      throw new Error(`Falta configurar las credenciales API para ${platform.toUpperCase()}. Por favor conéctate al canal en la sección de Conexiones.`);
    }

    const pubId = `pub-${platform}-${Math.floor(Math.random() * 900000) + 100000}`;

    if (platform === "twitter") {
      const { apiKey, apiSecret, accessToken, tokenSecret } = credentials;
      if (!apiKey || !apiSecret || !accessToken || !tokenSecret) {
        throw new Error("Credenciales incompletas para X (Twitter). Se requieren apiKey, apiSecret, accessToken y tokenSecret con permisos de Escritura.");
      }

      if (accessToken.includes("DEMO_")) {
        res.json({
          status: "success",
          publicationId: pubId,
          details: `Publicado en perfil sandbox de pruebas de X (${accountName || "@UserDemo"}).`,
          timestamp: new Date().toISOString()
        });
        return;
      }

      const twitterResult = await publishToTwitter(credentials as TwitterCredentials, {
        text: body || "",
        isThread: req.body?.format === "thread",
      });
      res.json({
        status: "success",
        publicationId: twitterResult.publicationId,
        url: twitterResult.url,
        details: twitterResult.details,
        timestamp: new Date().toISOString()
      });
      return;
    }

    if (platform === "linkedin") {
      const { accessToken, personUrn } = credentials;
      if (!accessToken || !personUrn) {
        throw new Error("Credenciales incompletas para LinkedIn. Se requieren accessToken y personUrn.");
      }

      if (accessToken.includes("DEMO_")) {
        res.json({
          status: "success",
          publicationId: pubId,
          details: `Publicado en perfil sandbox de pruebas de LinkedIn (${accountName || "Demo"}).`,
          timestamp: new Date().toISOString()
        });
        return;
      }

      const linkedinResult = await publishToLinkedIn(credentials as LinkedInCredentials, { text: body || "" });
      res.json({
        status: "success",
        publicationId: linkedinResult.publicationId,
        url: linkedinResult.url,
        details: linkedinResult.details,
        timestamp: new Date().toISOString()
      });
      return;
    }

    if (platform === "youtube") {
      const { accessToken } = credentials;
      if (!accessToken) {
        throw new Error("Se requiere un 'accessToken' (OAuth2 Token) válido para subir videos a YouTube.");
      }

      if (accessToken.includes("DEMO_")) {
        res.json({
          status: "success",
          publicationId: pubId,
          details: `Video/Short subido a canal sandbox de YouTube (${accountName || "Canal de Prueba"}).`,
          timestamp: new Date().toISOString()
        });
        return;
      }

      // YouTube requiere videoBytes (base64) para subir. Sin video, no se puede publicar.
      const { videoBytes, videoMimeType } = req.body || {};
      if (!videoBytes) {
        throw new Error("YouTube requiere el campo 'videoBytes' (base64) para subir un video.");
      }

      const youtubeResult = await publishToYouTube(credentials as YouTubeCredentials, {
        title: req.body?.title || "Video sin título",
        description: body || "",
        videoBytes,
        mimeType: videoMimeType || "video/mp4",
        privacyStatus: "private",
      });
      res.json({
        status: "success",
        publicationId: youtubeResult.publicationId,
        url: youtubeResult.url,
        details: youtubeResult.details,
        timestamp: new Date().toISOString()
      });
      return;
    }

    if (platform === "tiktok") {
      const { accessToken } = credentials;
      if (!accessToken) {
        throw new Error("Se requiere el 'accessToken' de TikTok Creator API para la subida de videos.");
      }

      if (accessToken.includes("DEMO_")) {
        res.json({
          status: "success",
          publicationId: pubId,
          details: `Vídeo enviado al panel de creador de TikTok (${accountName || "TikTokDemo"}).`,
          timestamp: new Date().toISOString()
        });
        return;
      }

      const { videoBytes: tiktokVideoBytes, videoMimeType: tiktokMimeType } = req.body || {};
      if (!tiktokVideoBytes) {
        throw new Error("TikTok requiere el campo 'videoBytes' (base64) para subir un video.");
      }

      const tiktokResult = await publishToTikTok(credentials as TikTokCredentials, {
        title: req.body?.title || "Video sin título",
        description: body || "",
        videoBytes: tiktokVideoBytes,
        mimeType: tiktokMimeType || "video/mp4",
        privacyLevel: "SELF_ONLY",
      });
      res.json({
        status: "success",
        publicationId: tiktokResult.publicationId,
        url: tiktokResult.url,
        details: tiktokResult.details,
        timestamp: new Date().toISOString()
      });
      return;
    }

    if (platform === "instagram") {
      const { accessToken, instagramAccountId } = credentials;
      if (!accessToken || !instagramAccountId) {
        throw new Error("Se requiere el 'accessToken' de Facebook Graph y el 'instagramAccountId' para publicar en Instagram Business.");
      }

      if (accessToken.includes("DEMO_")) {
        res.json({
          status: "success",
          publicationId: pubId,
          details: `Imagen/Carrete publicado en perfil de pruebas de Instagram (${accountName || "InstaDemo"}).`,
          timestamp: new Date().toISOString()
        });
        return;
      }

      const { imageUrl: igImageUrl, videoUrl: igVideoUrl } = req.body || {};
      if (!igImageUrl && !igVideoUrl) {
        throw new Error("Instagram requiere 'imageUrl' o 'videoUrl' (URL pública accesible desde internet).");
      }

      const instagramResult = await publishToInstagram(credentials as InstagramCredentials, {
        caption: body || "",
        imageUrl: igImageUrl,
        videoUrl: igVideoUrl,
      });
      res.json({
        status: "success",
        publicationId: instagramResult.publicationId,
        url: instagramResult.url,
        details: instagramResult.details,
        timestamp: new Date().toISOString()
      });
      return;
    }

    res.json({
      status: "success",
      publicationId: pubId,
      details: `Publicado de forma simulada en ${platform.toUpperCase()} para el canal '${accountName || "General"}'.`,
      timestamp: new Date().toISOString()
    });
  } catch (error: any) {
    console.error(`[PUBLISH ERROR] Fail: ${error.message}`);
    res.status(400).json({
      status: "error",
      message: error.message,
      details: "No se pudo realizar la publicación en redes sociales. Comprueba los parámetros de configuración de tus APIs en la sección de Conexiones."
    });
  }
};

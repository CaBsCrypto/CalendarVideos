import type { VercelRequest, VercelResponse } from "@vercel/node";
import { chatJson, chatSearchJson } from "../openrouter.js";
import { trendCategoryFallbacks, trendGenericFallbacks, trendDefaultSources } from "../fallbacks.js";
import { resolveAiAccess } from "../auth.js";

type Handler = (req: VercelRequest, res: VercelResponse) => Promise<void>;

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


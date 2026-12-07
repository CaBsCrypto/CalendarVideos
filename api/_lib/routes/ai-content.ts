import type { VercelRequest, VercelResponse } from "@vercel/node";
import { chatJson } from "../openrouter.js";
import { generateLocalContentFallback } from "../fallbacks.js";
import { resolveAiAccess } from "../auth.js";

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


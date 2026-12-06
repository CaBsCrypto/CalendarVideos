/**
 * MOTORES LOCALES DE SIMULACIÓN (FALLBACKS)
 * Extraídos de server.ts original. Garantizan que la app responda
 * aunque OpenRouter falle, no haya API key, o se agote la cuota.
 */

export function generateLocalContentFallback(
  idea: string,
  platform: string,
  format: string,
  tone: string,
  framework?: string,
  customInstructions?: string
) {
  const p = platform ? platform.toLowerCase() : "general";
  const hashtags = ["#EstrategiaDigital", "#ContenidoPro", `#${p.toUpperCase()}`];
  if (idea.toLowerCase().includes("ia") || idea.toLowerCase().includes("inteligencia") || idea.toLowerCase().includes("ai")) {
    hashtags.push("#InteligenciaArtificial", "#TechInnovacion");
  } else if (idea.toLowerCase().includes("negocio") || idea.toLowerCase().includes("marketing") || idea.toLowerCase().includes("dinero")) {
    hashtags.push("#Corporativo", "#MarketingDigital");
  } else {
    hashtags.push("#CreatividadDigital", "#Productividad");
  }

  const titleOptions = [
    `🔥 Cómo dominar el sector hoy: El secreto detrás de "${idea}"`,
    `💡 La guía definitiva para entender "${idea}" en 3 pasos simples`,
    `⚠️ El error crítico con "${idea}" que drena tus resultados (y la solución)`,
    `🚀 "${idea}": Qué revela el verdadero éxito estratégico en 2026`
  ];

  let body = "";
  let tips: string[] = [];
  const imagePrompt = `A high-quality 3D digital illustration representing the concept of "${idea}" with a clean tech background, warm ambient lighting, highly detailed vector assets, 1k resolution`;

  if (p === "twitter" && tone === "Gema: Experto en Hilos (Thread Master)") {
    body = `🧵 [1/5] La inteligencia local descentralizada está cambiando las reglas del juego de la creación.\n\n` +
           `Sin embargo, el 95% de los profesionales sigue cometiendo un error crítico en el flujo de '${idea}'...\n\n` +
           `Aquí tienes el secreto paso a paso para dominarlo: 👇\n\n` +
           `[2/5] 🧩 Clave 1: No consiste en añadir más complejidad externa. Simplifica y estructura cada unidad de valor en entregables modulares independientes.\n\n` +
           `[3/5] 🧩 Clave 2: Lanza borradores rápidos sin miedo a la imperfección. Recopila feedback real en caliente e itera de inmediato.\n\n` +
           `[4/5] 🧩 Clave 3: No intentes abarcar todos los frentes. Enfócate exclusivamente en dominar un único dolor o molestia principal de tu audiencia.\n\n` +
           `[5/5] ¿Te has enfrentado a este reto al gestionar esto? Deja tu opinión abajo y comparte este hilo si te sirvió. ¡Los leo a todos! 🚀\n\n` +
           `${hashtags.slice(0, 2).join(" ")}`;
    tips = [
      "Libera el primer tweet de enlaces externos para evitar penalizaciones del algoritmo de X.",
      "Usa saltos de párrafo doble generosos para facilitar la lectura móvil rápida.",
      "Responde interactivamente a los primeros 5 comentarios de inmediato para incentivar el alcance."
    ];
  } else if (tone === "Gema: Experto en Hilos (Thread Master)") {
    body = `🧵 [1/5] El gran secreto para dominar '${idea}' y convertirlo en contenido recurrente.\n\n` +
           `Muchos creadores se complican la vida. Hoy te revelo el método simplificado de 3 partes que cambiará tus métricas semanales: 👇\n\n` +
           `[2/5] 1️⃣ SISTEMATIZA EL CONTENIDO: Trata cada segmento de tu material como un bloque de construcción reutilizable. No crees nada desde cero.\n\n` +
           `[3/5] 2️⃣ MANTÉN FORMATOS CORTOS: El hook inicial define el 85% de tu audiencia. Sé directo y de alto impacto visual.\n\n` +
           `[4/5] 3️⃣ ITERA CON DATOS: No debatas eternamente en privado. Suelta la versión alfa en la arena pública y que sea tu comunidad la que determine el rumbo.\n\n` +
           `[5/5] ¿Prefieres este enfoque estructurado o la inspiración libre? Hablemos en comentarios. RT al primer tweet si te ha aportado valor hoy. 💎`;
    tips = [
      "Evita usar emojis en el hook si quieres un tono sumamente sofisticado.",
      "Ofrece un entregable breve y descargable como Call to Action para capturar leads.",
      "Re-comparte el primer tweet de tu hilo 10 horas después para duplicar el alcance orgánico."
    ];
  } else if (tone === "Gema: Guionista Experto en Scripts") {
    body = `🎬 [GANCHO EXPLOSIVO (0-3s)]\n` +
           `[Visual: Plano medio frontal con zoom rápido. Textos coloridos emergiendo rápido en el centro]\n` +
           `"¡Detén todo lo que estás haciendo! Si estás cometiendo el gran error tradicional con '${idea}', estás perdiendo tiempo y dinero sin darte cuenta..."\n\n` +
           `🚨 [DESARROLLO DE TENSIÓN / PROBLEMA]\n` +
           `"Casi todos intentan solucionar esto sobre-diseñando sus procesos, en lugar de aplicar una estrategia ágil e inmediata. Así es como se rompe de verdad el ciclo..."\n\n` +
           `💡 [PILARES / CLAVES PRÁCTICAS]\n` +
           `- Pilar 1: Descompón el problema en micro-tareas de menos de 10 minutos.\n` +
           `- Pilar 2: Crea plantillas modulares para evitar duplicar esfuerzos.\n` +
           `- Pilar 3: Automatiza la fricción diaria con scripts cortos.\n\n` +
           `🔔 [CTA / ENGAGEMENT (Cierre)]\n` +
           `"¿Cuál es el dolor que más te frena? Comenta abajo la palabra 'CRAFT' y te paso las herramientas. ¡Y sígueme para seguir optimizando!"`;
    tips = [
      "No saludes de entrada; la retención orgánica cae hasta un 35% en los primeros segundos si dices 'hola'.",
      "Edita aplicando cortes rápidos para eliminar baches de respiración, elevando la retención global.",
      "Utiliza un audio o canción trendy a un volumen sumamente bajo (entre el 3% y el 5%) de fondo."
    ];
  } else if (tone === "Gema: Redactor de Artículos SEO (Deep Essay)") {
    body = `# El Arte del Flujo de Trabajo Semanal: Dominando "${idea}" con Enfoque de Autor\n\n` +
           `## Introducción\n` +
           `En un ecosistema digital saturado, donde se producen miles de publicaciones genéricas cada minuto, la única alternativa para destacar no es la cantidad de contenido, sino la **profundidad** y la **claridad de estructuración** de nuestro material. Hoy desglosamos la metodología detrás de "${idea}" paso a paso, aplicando principios de posicionamiento orgánico permanente.\n\n` +
           `--- \n\n` +
           `## El Error Crítico en la Creación de Contenido para "${idea}"\n` +
           `La mayoría de redactores comete siempre el mismo tropiezo: intentan redactar de forma descriptiva o superficial en lugar de abordar de manera analítica los principales dolores y tensiones del negocio.\n\n` +
           `| Dimensión Estratégica | Enfoque Común (Ineficiente) | Enfoque de Autor (Eficaz) |\n` +
           `| :--- | :--- | :--- |\n` +
           `| **Planificación** | Improvisar posts en caliente | Diseñar micro-módulos temáticos |\n` +
           `| **Ejecución** | Redactar párrafos interminables | Aplicar tipografía legible y jerarquizada |\n` +
           `| **Validación** | Esperar el 'like' aleatorio | Medir el número de 'Guardados' reales |\n\n` +
           `--- \n\n` +
           `## Las 3 Reglas de Oro para un Flujo Semanal de Éxito\n\n` +
           `### 1. Descomposición Modular Completa\n` +
           `No pienses en grandes manuales tediosos de asimilar. Divide tu tesis principal sobre "${idea}" en pequeñas lecciones prácticas autónomas de rápida asimilación visual.\n\n` +
           `### 2. Eliminación Activa del Ruido Metodológico\n` +
           `La verdadera sofisticación consiste en depurar las ideas principales eliminando tecnicismos innecesarios o autopromoción que diluyan el tiempo del lector.\n\n` +
           `### 3. Red de Enlaces Cruzados Inteligentes\n` +
           `Todo artículo excelente debe actuar como catalizador de tu biblioteca general de contenidos, invitando al lector a expandir su curiosidad en links internos.\n\n` +
           `--- \n\n` +
           `## Conclusión e Instrucción Práctica\n` +
           `Consolidar tu proceso semanal de "${idea}" es más sencillo de lo que aparenta. Exige rigor de síntesis y respeto total por la atención de la audiencia.\n\n` +
           `### 📣 ¡Súmate a la Conversación!\n` +
           `¿Cuál de estos tres marcos metodológicos resuena más con tu forma actual de planificar contenidos? Cuéntame tu experiencia en el cajón de comentarios de abajo.`;
    tips = [
      "Utiliza encabezados H2 y H3 ricos en intención de búsqueda semántica de largo alcance.",
      "Introduce siempre una tabla comparativa o bloque de datos estructurado para romper el cansancio visual del scroll.",
      "Integra una sección de preguntas frecuentes breves hacia la parte final para capturar fragmentos destacados (featured snippets)."
    ];
  } else if (tone === "Gema: Director de Streams & Show en Vivo") {
    body = `🎤 **ESQUEMA Y AGENDA DETALLADA PARA STREAM / DIRECTO EN VIVO:**\n\n` +
           `🎬 **[FASE 1: PRE-STREAM & CALENTAMIENTO - 5 MINUTOS]**\n` +
           `- **Visual:** Pantalla de espera interactiva animada con chat de los espectadores flotando en pantalla.\n` +
           `- **Audio:** Música lo-fi de fondo con volumen medio. Micrófono silenciado temporalmente.\n` +
           `- **Acciones:** Avisar en grupos de soporte y redes sociales: *"¡Ya estamos en vivo analizando '${idea}'!"*\n\n` +
           `🗣️ **[FASE 2: LA BIENVENIDA Y JUEGO CON CHAT - 10 MINUTOS]**\n` +
           `- **Acción de Cámara:** Plano de primer plano dinámico, iluminación cálida de estudio.\n` +
           `- **Guión Hablado:** *"¡Qué tal a todos! Bienvenidos al show de hoy. El día de hoy no vamos a andarnos por las ramas: vamos a destrozar el mito de '${idea}'... Pero antes, ponme un número 1 en el chat si me escuchas fuerte y claro y cuéntame desde qué ciudad estás conectado..."*\n\n` +
           `💡 **[FASE 3: EL CORE DE LA SESIÓN - 30 MINUTOS]**\n` +
           `- **Acciones:** Pantalla compartida en modo lienzo interactivo o slides de alta densidad visual.\n` +
           `- **Secciones del Tema:**\n` +
           `  1. *El gran cambio estratégico:* Revelando el valor de "${idea}" este año.\n` +
           `  2. *Análisis táctico:* El truco que aplican las marcas punteras paso a paso.\n` +
           `  3. *Error en directo:* Mostrar lo que NO debes hacer para evitar perder tu audiencia.\n\n` +
           `💬 **[FASE 4: SESIÓN CO-CREATIVA DE PREGUNTAS Y COMENTARIOS - 15 MINUTOS]**\n` +
           `- **Guión Hablado:** *"Vamos a abrir el chat de inmediato. Si tienes una duda sobre tu proceso con '${idea}', es el momento de ponerla detallada. Las mejores las pongo directamente en portada..."*\n\n` +
           `🚀 **[FASE 5: CALL TO ACTION FINAL Y CIERRE - 5 MINUTOS]**\n` +
           `- **Cierre:** *"Si te ha gustado, dale un buen like al directo, suscríbete para estar al tanto del contenido semanal y bájate la plantilla gratuita del link fijado. ¡Nos vemos en el próximo show!"*`;
    tips = [
      "Prueba tu señal de retorno y conexión de internet subiendo a 1080p, 60fps con bitrate estable de 6000kbps.",
      "Coloca un moderador de chat dedicado que recopile preguntas clave y filtre spam o enlaces oscuros.",
      "Premia a los suscriptores más activos mandándoles saludos de inmediato en el minuto de bienvenida."
    ];
  } else if (tone === "Gema: Director de Prompting y Video con IA") {
    body = `🤖 **DIRECTORIO DINÁMICO DE PROMPTING DE VIDEO CON IA:**\n\n` +
           `🎬 **CONCEPTO CINEMÁTICO GENERAL:**\n` +
           `Un viaje abstracto, visualmente majestuoso y de corte tecnológico representando: **"${idea}"**.\n` +
           `*Vibe:* Minimalista, moderno, con iluminación de estudio cinematográfico dramática y texturas hiper-detalladas.\n\n` +
           `--- \n\n` +
           `📹 **PISTA / ESCENA #1: EL GANCHO VISUAL (Duración: 4 segundos)**\n` +
           `- **Acción de Cámara:** Orbiting lento y ascendente de 360 grados.\n` +
           `- **Prompt sugerido en Inglés (Sora / Kling AI / Runway Gen-3):**\n` +
           `  \`"Sleek minimalist 3D asset representing the concept of ${idea} resting on a glowing glass surface, soft ambient volumetric neon cyan lights, intricate digital light particles swirling slowly, shot on 85mm lens, depth of field, sharp focus, architectural digest feel, 4k resolution"\`\n\n` +
           `📹 **PISTA / ESCENA #2: DESARROLLO DE TENSIÓN (Duración: 5 segundos)**\n` +
           `- **Acción de Cámara:** Zoom in continuo y dramático.\n` +
           `- **Prompt sugerido en Inglés (Sora / Kling AI / Runway Gen-3):**\n` +
           `  \`"Macro extreme close-up of computer chip fibers pulsing warm golden light, microscale wires merging together to form complex nodes, dark editorial technological laboratory background, ultra detailed mechanical textures, cozy studio lighting"\`\n\n` +
           `📹 **PISTA / ESCENA #3: EXPLICACIÓN / VALOR (Duración: 5 segundos)**\n` +
           `- **Acción de Cámara:** Paneo horizontal deslizante rápido.\n` +
           `- **Prompt sugerido en Inglés (Sora / Kling AI / Runway Gen-3):**\n` +
           `  \`"A hand tapping a futuristic glass tablet displaying clean user interaction interfaces, clean pastel orange and teal colors, bright creative modern workspace, floating hologram graphs of digital strategy, high-end commercial style"\`\n\n` +
           `📹 **PISTA / ESCENA #4: CALL TO ACTION VISUAL (Duración: 4 segundos)**\n` +
           `- **Acción de Cámara:** Steady static cam, slow fade into text overlay.\n` +
           `- **Prompt sugerido in Inglés (Sora / Kling AI / Runway Gen-3):**\n` +
           `  \`"Abstract cinematic background of soft undulating silk fabrics in deep indigo shades, futuristic studio spotlight shining subtly, clean space for text overlay, elegant premium corporate look"\`\n\n` +
           `🎵 **DIRECCIÓN DE AUDIO Y RITMO (BPM):**\n` +
           `- *Estilo:* Deep House elegante o Electrónica melódica (120 - 124 BPM).\n` +
           `- *Ritmo de Edición:* Realiza las transiciones de escena exactamente en los acentos de bombo para elevar la atención neuro-visual.`;
    tips = [
      "Para lograr transiciones limpias entre escenas de IA, utiliza prompts con la misma paleta de color base (ej: 'neon cyan and deep indigo' en todos tus clips).",
      "Si utilizas generadores como Runway Gen-3, mantén la cámara estable en el prompt escribiendo palabras como 'slow camera motion' para evitar que se distorsionen los elementos.",
      "Combina las imágenes estáticas previas de tu galería con la herramienta Image-to-Video de Luma Dream Machine para dotar a tus diseños de movimiento realista."
    ];
  } else if (p === "twitter") {
    body = `🧵 [HILO MÁSTER] ¿Por qué "${idea}" está revolucionando las reglas de juego hoy? 👇\n\n` +
           `1/ 🤔 Se habla muchísimo sobre esto en todas partes, pero el 90% ignora el factor clave: la persistencia inteligente y la agilidad de adaptación.\n\n` +
           `2/ El pilar fundamental no consiste en más complejidad, sino en simplificar y estructurar cada entrega de valor de manera modular.\n\n` +
           `3/ 💡 Tip práctico: No esperes a tener la idea perfecta. Lanza un borrador directo, recopila feedback en caliente y itera de inmediato.\n\n` +
           `4/ ¿Te has enfrentado a este reto al gestionar "${idea}"? Me encantaría conocer tu opinión aquí abajo. ¡Los leo a todos! ↘️\n\n` +
           `${hashtags.slice(0, 3).join(" ")}`;
    tips = [
      "Publica este formato de hilo de 4 tweets entre las 12 PM y las 3 PM para maximizar impresiones.",
      "Mantén el primer tweet libre de enlaces externos para evitar penalizaciones del algoritmo de X.",
      "Responde interactivamente a los primeros 5 comentarios de inmediato para forzar un empuje orgánico."
    ];
  } else if (p === "linkedin") {
    body = `La mayoría de profesionales está abordando el desarrollo de "${idea}" de forma equivocada...\n\n` +
           `Hoy quiero compartirte una lección crítica basada en nuestra última auditoría de procesos.\n\n` +
           `Cuando nos encontramos con trabas en este ámbito, tendemos a complicar los flujos de trabajo en lugar de eliminar fricción.\n\n` +
           `Aquí tienes los ganchos tácticos para transformarlo hoy mismo:\n` +
           `📌 Análisis Puro: Divide el problema en micro-entregables independientes.\n` +
           `📌 Validación en Vivo: Permite que los datos reales de los usuarios decidan el camino.\n` +
           `📌 Iteración Constante: Corrige en caliente sin miedo a la imperfección.\n\n` +
           `Aplicar este marco a tu propuesta de "${idea}" multiplicará tu engagement y el de tu marca.\n\n` +
           `¿Cuál ha sido tu mayor aprendizaje trabajando en esto?\n\n` +
           `${hashtags.join(" ")}`;
    tips = [
      "No incorpores el enlace final en el cuerpo de la publicación; colócalo siempre en el primer comentario.",
      "Usa saltos de párrafo dobles generosos para facilitar la lectura rápida desde el celular.",
      "El tono social profesional e inspirador genera hasta un 45% más de 'Guardados' que el meramente informativo."
    ];
  } else if (p === "youtube") {
    body = `🔴 ESTRUCTURA DE GUION / OUTLINE DETALLADO:\n\n` +
           `[0:00 - 0:15] ¡EL MEJOR HOOK POSIBLE!\n` +
           `"Si estás intentando descifrar cómo resolver la cuestión de '${idea}', detente de inmediato. Casi todos cometen un error clave que sabotea su alcance. En este video te explico el secreto para dominarlo..."\n\n` +
           `[0:15 - 1:30] INTRODUCCIÓN CONFLICTIVA:\n` +
           `- Plantea el problema de no implementar esto correctamente.\n` +
           `- Por qué es de vital importancia tomar acción hoy en 2026.\n\n` +
           `[1:30 - 5:00] PILARES PRINCIPALES (DESARROLLO):\n` +
           `1. El Pilar Base: Desglosando la estructura fundamental de la idea.\n` +
           `2. La Acción Real: Caso práctico de implementación paso a paso.\n` +
           `3. El Hack Oculto: El pequeño ajuste que multiplica por 10 tus retornos orgánicos.\n\n` +
           `[5:00 - 6:00] CTA & ENGAGEMENT:\n` +
           `- Deja tu opinión abajo sobre este enfoque.\n` +
           `- Suscríbete al canal si quieres seguir optimizando tu estrategia digital.\n\n`;
    tips = [
      "Utiliza expresiones fuertes y caras emotivas en las miniaturas digitales con textos de 4 palabras.",
      "Integra la palabra clave principal de tu idea en los primeros 30 segundos del video hablado.",
      "Haz una pregunta desafiante en el minuto central del video para incentivar debates en comentarios."
    ];
  } else if (p === "tiktok") {
    body = `🎥 GUION VERTICAL DINÁMICO (TikTok / Reels):\n\n` +
           `[TEXTO EN PANTALLA: ¿El gran error con "${idea}"? 😨]\n\n` +
           `[AUDIO - Hook rápido (0s - 3s)]:\n` +
           `"¡Oye! Deja de cometer este gravísimo error cada vez que intentas trabajar en esto: si estás haciendo lo tradicional, estás perdiendo tiempo."\n\n` +
           `[ESCENA 1 - Dinámica y Zoom (3s - 15s)]:\n` +
           `Comienza el video con un zoom rápido a la cámara. Explicación directa y entusiasta. Señala los textos emergentes destacando la importancia de "${idea}".\n\n` +
           `[ESCENA 2 - Acción o demostración móvil (15s - 30s)]:\n` +
           `Muestra tu pantalla o el resultado inmediato. "Así es como se soluciona el problema de raíz en la práctica diaria."\n\n` +
           `[ESCENA 3 - CTA explosivo (30s - 45s)]:\n` +
           `Señala hacia abajo del video: "Comenta la palabra 'CRAFT' aquí abajo y te enviaré un checklist optimizado para arrancar de inmediato!"\n\n` +
           `${hashtags.slice(0, 4).join(" ")}`;
    tips = [
      "Coloca un audio o canción trendy a un volumen sumamente bajo (entre el 3% y el 5%) de fondo.",
      "Asegúrate de que el gancho visual y auditivo ocurra en el primer segundo de reproducción.",
      "Edita aplicando cortes rápidos para eliminar baches de respiración, elevando la retención del video."
    ];
  } else {
    body = `# Guía Maestra de Innovación: ${idea}\n\n` +
           `En la actualidad, dominar nuevas tácticas es imperativo para sostener la competitividad de tus proyectos digitales.\n\n` +
           `## El Desafío de "${idea}"\n` +
           `A menudo subestimamos los elementos que de verdad involucra desarrollar "${idea}". Tratamos de abarcar múltiples canales sin un orden lógico ni prioridades claras.\n\n` +
           `## El Proceso en 3 Etapas Robustas\n` +
           `1. **Claridad Estratégica**: Acotar con total precisión qué quieres lograr.\n` +
           `2. **Prototipado Práctico**: Construir bases visuales y ágiles reutilizables.\n` +
           `3. **Análisis de Reacciones**: Tomar datos del feedback de la audiencia y adaptar.\n\n` +
           `## Conclusión\n` +
           `Sistematizar tus publicaciones sobre "${idea}" es el paso más inteligente para liderar tu sector.\n\n` +
           `${hashtags.join(" ")}`;
    tips = [
      "Optimiza la jerarquía web de cabeceras H2 y H3 utilizando palabras clave populares.",
      "Integra enlaces cruzados a publicaciones previas para forzar la circulación de los lectores.",
      "Termina con un llamado a la acción explícito y fácil de comentar por usuarios neófitos."
    ];
  }

  if (customInstructions) {
    body += `\n\n💡 *Adaptación por instrucción de refinamiento: "${customInstructions}"*`;
  }

  return {
    titleOptions,
    body,
    imagePrompt,
    tips,
    isOfflineSimulated: true
  };
}

export function escapeXml(unsafe: string): string {
  if (!unsafe) return "";
  return unsafe
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

export function generateLocalImageFallback(prompt: string): string {
  const p = prompt ? prompt.toLowerCase() : "";

  let primaryColor = "#4cc9f0";
  let secondaryColor = "#7209b7";
  let accentColor = "#f72585";
  let themeName = "CRAFT EDITORIAL DECK";
  let platformIcon = "✨";

  if (p.includes("twitter") || p.includes("x.com")) {
    primaryColor = "#0f172a";
    secondaryColor = "#3b82f6";
    accentColor = "#f8fafc";
    themeName = "STRATEGY SYSTEM (X)";
    platformIcon = "✦";
  } else if (p.includes("linkedin")) {
    primaryColor = "#0077b5";
    secondaryColor = "#0f172a";
    accentColor = "#00a0dc";
    themeName = "PROFESSIONAL HUB";
    platformIcon = "⬢";
  } else if (p.includes("youtube") || p.includes("video") || p.includes("script")) {
    primaryColor = "#e61c1c";
    secondaryColor = "#1f1f1f";
    accentColor = "#f43f5e";
    themeName = "PREMIUM VIDEO COIL";
    platformIcon = "▶";
  } else if (p.includes("tech") || p.includes("code") || p.includes("ai") || p.includes("inteligencia") || p.includes("desarrollo")) {
    primaryColor = "#030712";
    secondaryColor = "#4f46e5";
    accentColor = "#10b981";
    themeName = "AGENTIC WORKSPACE";
    platformIcon = "🧬";
  } else if (p.includes("blog") || p.includes("article") || p.includes("escribir")) {
    primaryColor = "#451a03";
    secondaryColor = "#b45309";
    accentColor = "#fbbf24";
    themeName = "CREATIVE ESSAY GRAPHIC";
    platformIcon = "✎";
  }

  const words = p.replace(/[^a-zA-Z\s]/g, "").split(/\s+/).filter(w => w.length > 4);
  const keyword1 = words[0] ? words[0].toUpperCase() : "CREATORS";
  const keyword2 = words[1] ? words[1].toUpperCase() : "STRATEGY";
  const dateStr = new Date().toLocaleDateString("es-ES", { year: "numeric", month: "short", day: "numeric" });
  const escapedPrompt = escapeXml(prompt.length > 55 ? prompt.substring(0, 55) + "..." : prompt);

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1080 1080" width="100%" height="100%" style="font-family:'Inter',system-ui,sans-serif;">
    <defs>
      <linearGradient id="bg-grad" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="${primaryColor}" />
        <stop offset="50%" stop-color="${secondaryColor}" />
        <stop offset="100%" stop-color="#090d16" />
      </linearGradient>
      <linearGradient id="text-grad" x1="0%" y1="0%" x2="100%" y2="0%">
        <stop offset="0%" stop-color="#ffffff" />
        <stop offset="100%" stop-color="${accentColor}" />
      </linearGradient>
      <filter id="glow" x="-20%" y="-20%" width="140%" height="140%">
        <feGaussianBlur stdDeviation="60" result="blur" />
        <feComposite in="SourceGraphic" in2="blur" operator="over" />
      </filter>
      <filter id="glass-shadow">
        <feDropShadow dx="0" dy="25" stdDeviation="35" flood-color="#000000" flood-opacity="0.45"/>
      </filter>
    </defs>
    <rect width="1080" height="1080" fill="url(#bg-grad)" />
    <g stroke="rgba(255, 255, 255, 0.05)" stroke-width="1">
      <pattern id="grid" width="60" height="60" patternUnits="userSpaceOnUse">
        <path d="M 60 0 L 0 0 0 60" fill="none" />
      </pattern>
      <rect width="1080" height="1080" fill="url(#grid)" />
    </g>
    <circle cx="540" cy="540" r="380" fill="none" stroke="rgba(255, 255, 255, 0.04)" stroke-width="2" />
    <circle cx="540" cy="540" r="280" fill="none" stroke="${accentColor}" stroke-opacity="0.2" stroke-width="2" stroke-dasharray="10, 15" />
    <circle cx="850" cy="230" r="140" fill="${accentColor}" opacity="0.3" filter="url(#glow)" />
    <circle cx="180" cy="850" r="160" fill="${secondaryColor}" opacity="0.2" filter="url(#glow)" />
    <line x1="80" y1="80" x2="1000" y2="80" stroke="rgba(255, 255, 255, 0.15)" stroke-width="1.5" stroke-dasharray="10, 5" />
    <circle cx="80" cy="80" r="4" fill="${accentColor}" />
    <text x="100" y="72" fill="rgba(255, 255, 255, 0.4)" font-size="12" font-family="monospace" letter-spacing="4">SYSTEM: LOCAL RESILIENT ENGINE // STATUS: SECURE</text>
    <rect x="140" y="240" width="800" height="600" rx="40" fill="rgba(15, 23, 42, 0.65)" stroke="rgba(255, 255, 255, 0.12)" stroke-width="2" filter="url(#glass-shadow)" />
    <text x="190" y="310" fill="${accentColor}" font-size="15" font-family="monospace" font-weight="700" letter-spacing="6">[ ${themeName} ]</text>
    <text x="890" y="310" fill="rgba(255, 255, 255, 0.5)" font-size="14" font-family="monospace" text-anchor="end" letter-spacing="2">DRAFT ASSET</text>
    <g transform="translate(540, 420)">
      <rect x="-60" y="-60" width="120" height="120" rx="30" fill="rgba(255, 255, 255, 0.08)" stroke="rgba(255, 255, 255, 0.2)" stroke-width="2" />
      <text x="0" y="22" fill="#ffffff" font-size="64" text-anchor="middle" font-weight="900" style="alignment-baseline: middle;">${platformIcon}</text>
    </g>
    <text x="540" y="590" fill="url(#text-grad)" font-size="44" font-weight="800" text-anchor="middle" letter-spacing="2">${keyword1}</text>
    <text x="540" y="650" fill="#ffffff" font-size="30" font-weight="400" text-anchor="middle" letter-spacing="1" opacity="0.9">${keyword2}</text>
    <rect x="220" y="700" width="640" height="60" rx="16" fill="rgba(255, 255, 255, 0.04)" stroke="rgba(255, 255, 255, 0.06)" stroke-width="1" />
    <text x="540" y="736" fill="rgba(255, 255, 255, 0.7)" font-size="13" text-anchor="middle" font-style="italic">
      Borrador: &quot;${escapedPrompt}&quot;
    </text>
    <circle cx="190" cy="790" r="5" fill="${accentColor}" />
    <text x="210" y="795" fill="rgba(255, 255, 255, 0.45)" font-size="14" font-family="monospace">AUTOR: IA LOCAL AUTÓNOMA</text>
    <text x="890" y="795" fill="rgba(255, 255, 255, 0.45)" font-size="14" font-family="monospace" text-anchor="end">FECHA: ${dateStr}</text>
    <text x="540" y="1025" fill="rgba(255, 255, 255, 0.3)" font-size="12" font-family="monospace" text-anchor="middle" letter-spacing="2">// SISTEMA EN CASO DE CUOTA EXCEDIDA DE GENERACION DE IMAGEN //</text>
  </svg>`;

  return Buffer.from(svg).toString("base64");
}

// ── Tendencias: fallbacks por categoría ──

export interface TrendFallback {
  topic: string;
  platform: string;
  description: string;
  suggestedIdeas: string[];
}

export const trendCategoryFallbacks: Record<string, TrendFallback[]> = {
  "Tecnología e IA": [
    {
      topic: "#Nextjs16 & ServerActions",
      platform: "Ambas",
      description: "Debate masivo sobre la madurez de los Server Actions de Next.js y el renacimiento de la arquitectura monolítica frente a microservicios excesivos en el frontend.",
      suggestedIdeas: [
        "Por qué odiar Next.js se volvió la tendencia favorita (y por qué están equivocados en producción)",
        "Dile adiós a las APIs tradicionales: Mi experiencia con Server Actions optimizados",
        "El regreso del Monolito: Cuándo dejar React Server Components y cuándo adoptarlos"
      ]
    },
    {
      topic: "#AgenticSDK",
      platform: "Twitter",
      description: "Lanzamiento de nuevos SDKs agénticos. Los desarrolladores celebran las llamadas a funciones nativas y el control granular de tareas sin librerías pesadas.",
      suggestedIdeas: [
        "El fin de LangChain: Cómo construir agentes listos para producción usando standalone SDKs nativos",
        "Probé el nuevo SDK agéntico y reescribió mi concepción sobre automatización"
      ]
    },
    {
      topic: "#LocalLLMs",
      platform: "LinkedIn",
      description: "Adopción corporativa acelerada de modelos de lenguaje pequeños locales (SLMs) por cumplimiento normativo, privacidad y latencia cero.",
      suggestedIdeas: [
        "Privacidad de datos total: Guía para desplegar modelos locales en servidores internos",
        "La era de la IA de $0 dólares: Menos APIs de pago y más modelos open-source locales"
      ]
    }
  ],
  "Productividad y Trabajo": [
    {
      topic: "#DeepWorkVSMeetings",
      platform: "LinkedIn",
      description: "Fuerte descontento global con la fatiga del zoom. El concepto de 'Sprints de Enfoque Asíncrono' y semanas cortas se vuelve viral en la industria IT.",
      suggestedIdeas: [
        "Cómo mi equipo de desarrollo redujo las reuniones en un 80% y duplicó el código liberado",
        "Estimados mánagers de IT: Si no cabemos todos en una sola pantalla, ese Daily no es asíncrono ni productivo"
      ]
    },
    {
      topic: "#DevOpsAutomation",
      platform: "Ambas",
      description: "Ingenieros compartiendo sus scripts cotidianos preferidos para automatizar despliegues de contenedores y limpiezas de logs pesados en la nube.",
      suggestedIdeas: [
        "El programador más perezoso es el más valioso: 5 cosas del servidor que automaticé esta semana",
        "Por qué deberías pasar de scripts bash complejos a automatizaciones declarativas en 2026"
      ]
    },
    {
      topic: "#SolopreneurIT",
      platform: "Twitter",
      description: "Auge sobresaliente de ingenieros que lanzan micro-ventas y SaaS unipersonales gracias a generadores de plantillas ultrarrápidas y asistentes inteligentes.",
      suggestedIdeas: [
        "De empleado corporativo de software a facturar $4,500/mes de manera individual como Solopreneur",
        "El stack tecnológico definitivo para lanzar un producto hoy mismo sin socios de negocio"
      ]
    }
  ],
  "Marketing y Negocios": [
    {
      topic: "#MicroSaaSGPTeconomy",
      platform: "LinkedIn",
      description: "Voces críticas comentando la saturación de los sencillos wraps de IA en el mercado y detallando por qué el negocio real actual yace en la integración de nicho.",
      suggestedIdeas: [
        "La burbuja de la IA estalló de nuevo: Por qué hacer otro wrapper de chat PDF ya no tiene clientes",
        "Cómo encontré un nicho 'aburrido' de plomería y lo sistematicé con IA obteniendo retornos gigantes"
      ]
    },
    {
      topic: "#SEOvsGenerativeSearch",
      platform: "Ambas",
      description: "Adaptación masiva de creadores ante motores generativos (SGE). Ahora la carrera de marketing es posicionarse en las recomendaciones directas de IAs conversacionales.",
      suggestedIdeas: [
        "Cómo optimizar tu software para que la IA lo recomiende por encima de toda tu competencia hoy",
        "El SEO de buscadores ya no es suficiente: Bienvenido a la optimización de referencias sintéticas"
      ]
    },
    {
      topic: "#BootstrappingTech",
      platform: "LinkedIn",
      description: "Retroceso notable ante capitales de riesgo gigantescos. Emprendedores celebran la belleza de ser Bootstrap, rentables y dueños de su propio destino corporativo.",
      suggestedIdeas: [
        "No necesitas capital de riesgo millonario: La belleza táctica de ser Bootstrapped de nicho",
        "Por qué preferí crecer con el flujo de mis clientes reales en lugar de inversionistas externos"
      ]
    }
  ],
  "Desarrollo y Arquitectura": [
    {
      topic: "#MonolithicResurgence",
      platform: "Ambas",
      description: "El péndulo tecnológico de arquitectura regresa con fuerza: abandono masivo de microservicios sobre-diseñados en favor de Monolitos Modulares robustos.",
      suggestedIdeas: [
        "Por qué rompimos nuestros 12 microservicios y regresamos a un solo monolito modular con alegría",
        "El costo oculto de la distribución innecesaria: Diseña monolitos elegantes antes de fragmentar"
      ]
    },
    {
      topic: "#PostgresIsAllYouNeed",
      platform: "Twitter",
      description: "Desarrolladores asombrados por el superpoder de PostgreSQL consolidando almacenamiento relacional, pgvector para Inteligencia Artificial y colas de mensajes rápidas.",
      suggestedIdeas: [
        "¿Para qué gestionar 5 bases de datos complejas cuando PostgreSQL hace literalmente todo en tu backend?",
        "Guía paso a paso para utilizar PostgreSQL como almacenamiento nativo de tus embeddings de IA"
      ]
    },
    {
      topic: "#EdgeDBandSync",
      platform: "LinkedIn",
      description: "Creación de experiencias de usuario sin conexión intermitente. Incremento de librerías locales y sincronización asíncrona robusta.",
      suggestedIdeas: [
        "Por qué crear una aplicación sin capacidades Offline es perder el 30% de tus usuarios móviles",
        "La guía definitiva de sincronización entre base de datos edge y tu backend central"
      ]
    }
  ],
  "Educación y Tendencias": [
    {
      topic: "#LearningInPublic",
      platform: "LinkedIn",
      description: "Estrategias de desarrollo profesional basadas en documentar experimentos cotidianos, errores resueltos en foros y arquitecturas en tiempo real.",
      suggestedIdeas: [
        "Escribí un post sobre cómo rompí la base de datos de pruebas... y me consiguió 2 entrevistas de trabajo",
        "Construye en público: El mejor portfolio interactivo no es un papel, es tu hilo de Twitter explicando tu software"
      ]
    },
    {
      topic: "#PromptEngineeringDemystified",
      platform: "Twitter",
      description: "Desmitificación del prompt engineering rudimentario. Críticas sobre por qué programar de verdad reside en pipelines, lógica robusta y validación tipada.",
      suggestedIdeas: [
        "Por qué escribir ganchos mágicos no te hace ingeniero. Diseña sistemas verdaderos",
        "El verdadero poder de la automatización: Orquestar asistentes programables en lugar de simples chats de texto"
      ]
    },
    {
      topic: "#NoCodeCoding",
      platform: "Ambas",
      description: "Feroz debate sobre si herramientas No-code potenciadas por IA sustituirán a los ingenieros de software o si simplemente expandirán el número de creadores en el mundo.",
      suggestedIdeas: [
        "Por qué la IA no te quitará el puesto de software si sabes resolver problemas de negocio reales y complejos",
        "Cómo programar 3 veces más rápido: Las extensiones y asistentes integrales que utilizo en 2026"
      ]
    }
  ]
};

export const trendGenericFallbacks: TrendFallback[] = [
  {
    topic: "#AIConsulting",
    platform: "LinkedIn",
    description: "Conversación enérgica sobre cómo monetizar servicios reales de integración de inteligencia artificial para comercios locales.",
    suggestedIdeas: ["Cómo vender consultoría práctica en IA paso a paso", "Errores garrafales al automatizar flujos corporativos"]
  },
  {
    topic: "#ServerlessCostScaling",
    platform: "Twitter",
    description: "Optimización de arquitectura Serverless para evitar facturas millonarias inesperadas en nubes públicas.",
    suggestedIdeas: ["La trampa del pago por uso: Cómo un loop infinito del SDK casi me cuesta $5k dólares", "Estrategia para contener el consumo en tus lambdas y edge functions"]
  }
];

export const trendDefaultSources = [
  { title: "The Modular Monolith Architecture Evolution", url: "https://news.ycombinator.com" },
  { title: "AI Ecosystem Developments", url: "https://ai.google.dev" },
  { title: "SaaS Trends in 2026: The Rise of Solopreneurs", url: "https://techcrunch.com" }
];

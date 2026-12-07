import type { Platform } from "../types";

export interface ChecklistItem {
  id: string;
  label: string;
  description: string;
}

export const PLATFORM_CHECKLISTS: Record<Platform, ChecklistItem[]> = {
  twitter: [
    { id: "hashtags", label: "Hashtags clave", description: "Añadir 1 o 2 hashtags estratégicos integrados en el texto" },
    { id: "mentions", label: "Menciones estratégicas", description: "Mencionar a cuentas relevantes o colaboradores (@usuario)" },
    { id: "cta", label: "Llamada a la Acción (CTA)", description: "Incluir un gancho al final para interactuar o hilo entero 👇" },
    { id: "visual", label: "Imagen o GIF adjunto", description: "Asegurar un recurso gráfico para maximizar la tasa de clics" }
  ],
  linkedin: [
    { id: "hashtags", label: "Hashtags de nicho (3-5)", description: "Incluir de 3 a 5 etiquetas al final del post para distribución SEO" },
    { id: "engagement_cta", label: "CTA de debate profesional", description: "Finalizar con una pregunta abierta para generar comentarios de valor" },
    { id: "expert_mentions", label: "Menciones corporativas o de expertos", description: "Etiquetar a personas o empresas clave para tracción inicial" },
    { id: "formatting", label: "Espaciado y párrafos limpios", description: "Utilizar saltos de línea estratégicos para evitar el bloque compacto de texto" }
  ],
  youtube: [
    { id: "video_hook", label: "Script: Gancho en primeros 3-5 seg.", description: "Garantizar que el guion empiece con una promesa/gancho explosivo" },
    { id: "cta_subscribe", label: "CTA de suscripción y campana", description: "Colocar un llamado a suscribirse y dar like a mitad o al final del guion" },
    { id: "search_keywords", label: "Palabras clave en el título y descripción", description: "Asegurar que la keyword principal esté en la primera frase" },
    { id: "visual_asset", label: "Ideación de miniatura (Thumbnail)", description: "Definir el elemento principal que tendrá la miniatura del video" }
  ],
  tiktok: [
    { id: "trending_audio", label: "Preselección de audio viral", description: "Anotar el uso de alguna pista o sonido en tendencia para el algoritmo" },
    { id: "retaining_subtitles", label: "Texto en pantalla o subtítulos dinámicos", description: "Verificar que el guion cuente con soporte de textos visuales rápidos" },
    { id: "strong_hook", label: "Gancho auditivo y visual inmediato", description: "Capturar la atención antes del primer segundo" },
    { id: "cta_engage", label: "CTA rápido de compartir/guardar", description: "Incentivar al usuario a guardar el video para consultarlo después" }
  ],
  instagram: [
    { id: "visual", label: "Imagen o Reel en URL pública", description: "Contar con recurso visual listo en alta resolución o URL HTTPS pública" },
    { id: "hashtags", label: "Hashtags relevantes (5-8)", description: "Añadir etiquetas de nicho para impulsar descubrimiento orgánico" },
    { id: "cta", label: "Llamada a la Acción (Guardar/Compartir)", description: "Incluir un CTA claro para impulsar guardados y envíos por DM" },
    { id: "formatting", label: "Gancho inicial y saltos de línea", description: "Optimizar la primera frase antes del corte '...más'" }
  ],
  blog: [
    { id: "h2_h3_structure", label: "Estructura de encabezados H2 / H3", description: "Verificar la jerarquía visual del artículo usando títulos SEO legibles" },
    { id: "newsletter_cta", label: "Llamada de captura de leads/newsletter", description: "Integrar un banner o enlace claro de suscripción al newsletter" },
    { id: "meta_description", label: "Borrador de meta descripción (150-160 caracteres)", description: "Redactar el resumen que indexará Google para atraer clics" },
    { id: "internal_linking", label: "Enlaces sugeridos de valor añadido", description: "Sugerir al menos dos enlaces anteriores o recursos para profundizar" }
  ]
};

export interface ContentTemplate {
  id: string;
  name: string;
  description: string;
  category: string;
  icon: string;
  body: string;
}

export const CONTENT_TEMPLATES: ContentTemplate[] = [
  {
    id: "lanzamiento",
    name: "Post de Lanzamiento",
    description: "Ideal para presentar nuevos productos, funciones o proyectos con alto impacto.",
    category: "linkedin",
    icon: "🚀",
    body: `🚀 ¡Damos el gran salto! Hoy presentamos [Nombre del Proyecto/Producto]

¿Te ha pasado alguna vez que [describir problema doloroso]? Es frustrante, quita tiempo y afecta a [área afectada].

Por eso creamos [Nombre del Proyecto], una solución diseñada para:
✨ [Beneficio clave 1 - ej: Automatizar procesos manuales]
📈 [Beneficio clave 2 - ej: Duplicar tu velocidad de entrega]
🔒 [Beneficio clave 3 - ej: Todo bajo control y 100% seguro]

¿Cómo funciona en 3 simples pasos?
1️⃣ [Paso 1]
2️⃣ [Paso 2]
3️⃣ [Paso 3]

Para celebrar el lanzamiento, estamos abriendo [beneficio de acceso, ej: 50 accesos gratuitos de prueba].

🔗 Haz clic en el enlace para probarlo de forma prioritaria: [Insertar URL]

¿Qué te parece esta solución? ¡Te leo en los comentarios! 👇

#Lanzamiento #Productividad #Tecnologia #Emprendimiento`
  },
  {
    id: "hilo",
    name: "Hilo de Opinión / Técnico",
    description: "Una estructura guiada paso a paso para hilos educativos en X (Twitter).",
    category: "twitter",
    icon: "🧵",
    body: `🧵 HILO: Quien domine [Habilidad/Tema] dominará los próximos 5 años. 

Pero el 95% de las personas comete el mismo error clásico: [Mencionar error común].

Aquí tienes un roadmap de 4 pasos prácticos que puedes aplicar desde hoy para destacar y automatizar tus flujos con IA: 👇

1/ El Gran Error de Concepto:
[Detallar por qué el método clásico ya no funciona]
💡 Clave: No se trata de trabajar más duro, sino de delegar a la IA.

2/ Paso 1 — [Título del Paso 1]:
[Explicación simple de la primera acción]
🔧 Herramientas recomendadas: [Herramienta 1] y [Herramienta 2].

3/ Paso 2 — [Título del Paso 2]:
[Explicación simple de la segunda acción]
⚠️ Cuidado con: [Consejo de advertencia].

4/ Paso 3 — [Título del Paso 3]:
[Explicación simple de la tercera acción]
Esto optimiza tu tiempo de [X] horas a [Y] minutos.

5/ Paso 4 — [Título del Paso 4] (La Clave Secreta):
[Explicación del último paso fundamental]

6/ Resumen para llevar a casa:
• [Takeaway 1]
• [Takeaway 2]
• [Takeaway 3]

¿Qué paso te ha parecido más desafiante o útil?

Si te ha aportado valor, apoya el primer post con un RT 🔁 para ayudar a otros desarrolladores. ¡Sigue creando! 🦾`
  },
  {
    id: "guion",
    name: "Guion Educativo / Tutorial",
    description: "Estructura de 4 fases para guiones cortos o largos de YouTube, TikTok o Reels.",
    category: "youtube",
    icon: "🎬",
    body: `🎬 [TÍTULO DEL VIDEO: Cómo Hacer X en Menos de 5 Minutos]

⏱️ [0:00 - 0:30] GANCHO / INTRODUCCIÓN IMPACTANTE
(La cámara empieza enfocando de cerca. Expresión rápida y directa):
"¡No utilices más [método antiguo] en 2026! Está devorando tus horas de productividad y hoy te voy a enseñar el truco exacto que usan los profesionales para solucionar [problema] usando Inteligencia Artificial. ¡Y lo mejor es que es completamente gratis!"
(Entran títulos o transiciones dinámicas en pantalla).

⏱️ [0:30 - 1:30] EL PROBLEMA Y POR QUÉ SUCEDE
(Tono conversacional y empático):
"Todos hemos estado ahí. Intentas [acción] pero todo lo que obtienes es [resultado fallido]. La razón es muy sencilla: [explicar teoría brevememente en términos muy sencillos]. Hoy romperemos ese ciclo."

⏱️ [1:30 - 3:30] TUTORIAL PASO A PASO (NÚCLEO DEL VIDEO)
• Paso 1: [Describir acción exacta en pantalla] - "Haz clic en..."
• Paso 2: [Configuración sugerida] - "Asegúrate de marcar la casilla..."
• Paso 3: [El truco de oro] - "Y aquí viene el truco secreto que nadie te cuenta..."

⏱️ [3:30 - 4:15] CONCLUSIÓN Y LLAMADO A LA ACCIÓN (CTA)
"Como has visto, te toma menos de un minuto resolver lo que antes te llevaba una mañana entera. 

Si te ha servido este truco rápido, dale un me gusta al video 👍 y suscríbete para no perderte la próxima guía de automatización. ¡Te dejo los enlaces en la descripción! Nos vemos en el próximo video."`
  },
  {
    id: "storytelling",
    name: "Storytelling / Historia Inspiradora",
    description: "Basado en el framework 'Viaje del Héroe': ideal para LinkedIn y Blogs del nicho.",
    category: "linkedin",
    icon: "📖",
    body: `📖 Hace exactamente [X meses/años], toqué fondo con [un proyecto / una situación laboral].

Trabajaba [X horas], me esforzaba al máximo, pero los resultados simplemente no llegaban. Me sentía estancado, exhausto y con ganas de tirar la toalla.

Entonces tomé una decisión arriesgada: [Describir la decisión de cambio o pivote, ej: automatizar con IA / despedir clientes problemáticos / reinventar el nicho].

No fue un camino fácil. Enfrenté [Obstáculo 1] y [Obstáculo 2]. De hecho, estuve a punto de fallar en [Mencionar un momento crítico].

Pero persistí. Y esto fue lo que aprendí en el proceso:

1️⃣ [Lección 1: ej: La consistencia supera al talento crudo.]
2️⃣ [Lección 2: ej: Lo que no se mide no se puede mejorar.]
3️⃣ [Lección 3: ej: Tu red de contactos es tu mayor activo.]

Hoy las cosas se ven muy diferentes: [Mencionar logro cuantitativo o de satisfacción, ej: el negocio creció un 200% / recuperé mi tiempo libre].

La moraleja de mi historia es clara: No tengas miedo de cambiar las reglas de tu propio juego cuando sientas que las cosas no avanzan. El mayor riesgo es quedarse exactamente en el mismo lugar de siempre.

¿Te has enfrentado a un momento de reinvención similar en tu carrera? Te leo abajo en los comentarios 👇`
  },
  {
    id: "lista_blog",
    name: "Artículo de Blog 'Listicle' (X Razones)",
    description: "Estructura atractiva, didáctica y súper fácil de leer optimizada para Indexación / SEO.",
    category: "blog",
    icon: "📝",
    body: `📝 [Título Atractivo: X Consejos Probados para Dominar [Tema/Herramienta]]

En la era digital actual, la velocidad y la eficiencia lo son todo. Sin embargo, la gran mayoría de profesionales siguen perdiendo valioso tiempo porque desconocen [técnica/enfoque clave].

Si quieres cambiar esta dinámica y posicionarte en el top 5% de tu industria, aquí tienes [X] estrategias clave con ejemplos reales que puedes empezar a implementar de inmediato.

---

### 1. [Nombre de la Estrategia 1]
[Explicación de por qué esta estrategia es fundamental. Qué beneficios aporta y cómo cambia tu flujo de trabajo ordinario.]

*Ejemplo Práctico:* Al aplicar [Estrategia 1], logras reducir el tiempo de ejecución en un [X]%.

### 2. [Nombre de la Estrategia 2]
[Desglose del segundo punto táctico. Incluye un consejo sobre qué herramientas automatizan este paso.]

### 3. [Nombre de la Estrategia 3]
[Continuar con el tercer pilar o recomendación especial. Hacer hincapié en el error común que se evita aquí.]

---

### Conclusión y Siguientes Pasos
Dominar [Tema] no ocurre de la noche a la mañana, pero centrarte en estos pilares aumentará exponencialmente tus probabilidades de éxito y liberará un tiempo de enorme valor estratégico.

*¿Quieres profundizar más?* Te invitamos a descargar nuestra guía gratuita o agendar una consulta con nuestro equipo técnico haciendo clic en [Enlace de Contacto].`
  },
  {
    id: "meme",
    name: "Meme Técnico / Humor",
    description: "Formato de alta interacción centrado en expectativas contra realidad del sector.",
    category: "twitter",
    icon: "🤡",
    body: `🤡 [Meme: Expectativa vs. Realidad en Desarrollo/IA]

Expectativa 🌟:
"Voy a integrar Gemini 1.5 Pro en mi flujo de trabajo para que me automatice toda la escritura del backend de forma perfecta en segundos"

Realidad 💀:
"Pasando 4 horas depurando una llave que faltaba en el esquema JSON de respuesta de mi prompt de prompt engineering"

---

Yo en el proceso:
👉 [Describe la imagen o gif con el que vas a acompañar el post, ej: Spiderman señalando a Spiderman / El perro en llamas diciendo 'This is fine']

¿Quién más ha estado atrapado en este bucle infinito esta semana? ¡Hagamos catarsis en comentarios! 👇🏽`
  }
];

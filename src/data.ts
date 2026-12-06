import { PlatformConfig, ContentFramework, ContentItem } from "./types";

export const platforms: PlatformConfig[] = [
  {
    id: "youtube",
    name: "YouTube",
    color: "bg-rose-500 hover:bg-rose-600 text-white border-rose-600",
    icon: "Youtube",
    placeholderIdea: "Ej: 5 mitos sobre programar con Inteligencia Artificial que te impiden crecer",
    formats: [
      { id: "script", name: "Guion / Estructura de Video", description: "Esquema completo con gancho, desarrollo estructurado y llamado a la acción" },
      { id: "post", name: "Post de Comunidad", description: "Mensaje textual para interactuar con tus suscriptores en la pestaña de comunidad" }
    ]
  },
  {
    id: "twitter",
    name: "Twitter (X)",
    color: "bg-zinc-900 hover:bg-zinc-800 text-white border-zinc-950",
    icon: "Twitter",
    placeholderIdea: "Ej: Los 10 principios de copywriting que me permitieron facturar $5k como freelancer",
    formats: [
      { id: "thread", name: "Hilo Atrapante (Thread)", description: "Sarta de tweets enlazados con ganchos iniciales y desarrollo secuencial" },
      { id: "post", name: "Tweet Individual", description: "Mensaje corto de alta viralidad menor a 280 caracteres" },
      { id: "meme", name: "Idea de Meme + Copiado", description: "Descripción humorística enfocada en tu nicho para generar empatía" }
    ]
  },
  {
    id: "linkedin",
    name: "LinkedIn",
    color: "bg-blue-600 hover:bg-blue-700 text-white border-blue-800",
    icon: "Linkedin",
    placeholderIdea: "Ej: Cómo migramos nuestra base de datos SQL a NoSQL sin perder un solo cliente",
    formats: [
      { id: "article", name: "Artículo de Opinión", description: "Publicación profesional de alto valor técnico y narrativa empresarial" },
      { id: "post", name: "Post Informativo", description: "Publicación con salto de línea de fácil lectura y alta interacción profesional" }
    ]
  },
  {
    id: "tiktok",
    name: "TikTok / Reels",
    color: "bg-gradient-to-r from-teal-500 via-pink-500 to-black hover:opacity-90 text-white border-zinc-900",
    icon: "Video",
    placeholderIdea: "Ej: Un día de mi vida como creador de videojuegos independientes en América Latina",
    formats: [
      { id: "script", name: "Gancho + Escala de Retención", description: "Guion dinámico enfocado en retener la atención en los primeros 3 segundos" },
      { id: "meme", name: "Reto / Trend del Día", description: "Idea creativa adaptada a audios en tendencia" }
    ]
  },
  {
    id: "instagram",
    name: "Instagram",
    color: "bg-gradient-to-r from-purple-600 via-pink-500 to-amber-500 hover:opacity-90 text-white border-pink-600",
    icon: "Instagram",
    placeholderIdea: "Ej: Carrusel visual de 5 hábitos clave para organizar tu semana creativa",
    formats: [
      { id: "post", name: "Post / Carrusel Feed", description: "Pieza visual con caption estructurado, gancho inicial y llamado a guardar" },
      { id: "script", name: "Guion de Reel", description: "Video vertical corto enfocado en alcance orgánico y retención visual" }
    ]
  },
  {
    id: "blog",
    name: "Blog Personal",
    color: "bg-amber-600 hover:bg-amber-700 text-white border-amber-800",
    icon: "BookOpen",
    placeholderIdea: "Ej: Guía definitiva para aprender a utilizar Tailwind CSS 4.0 desde cero",
    formats: [
      { id: "article", name: "Artículo SEO Completo", description: "Contenido profundo para blog bien estructurado con títulos H2 y H3" }
    ]
  }
];

export const frameworks: ContentFramework[] = [
  {
    id: "aida",
    name: "Estructura AIDA",
    description: "Atención, Interés, Deseo, Acción. Clásico infalible del marketing de contenidos.",
    structure: "1. Atención (Hook irresistible) -> 2. Interés (Planteamiento del problema/curiosidad) -> 3. Deseo (La solución ideal y sus beneficios) -> 4. Acción (LLamado claro a comentar/hacer clic)",
    example: "Atención: ¿Estás cometiendo este error al escribir código? Interés: El 90% de los juniors no estructuran bien sus commits... Deseo: Con commits profesionales tus PR se aprobarán 3x más rápido. Acción: Guarda este post para tu próxima jornada."
  },
  {
    id: "pas",
    name: "Problema, Agitación, Solución (PAS)",
    description: "Genera empatía tocando un dolor crítico del usuario, eleva la tensión y presenta tu contenido como el alivio.",
    structure: "1. Problema (Identificación clara de una molestia) -> 2. Agitación (Explicar por qué es peor de lo que creen) -> 3. Solución (Tu contenido o consejo directo)",
    example: "Problema: No tienes ideas para publicar en redes. Agitación: Pasan los días, tu canal no crece y sientes que pierdes el tiempo. Solución: Aquí tienes nuestro calendario automatizado de 30 días listo en 1 clic."
  },
  {
    id: "hook_story_offer",
    name: "Hook, Historia, Oferta (HSO)",
    description: "Captura con un gancho, engancha emocionalmente contando una anécdota realista, y cierra educando o promoviendo.",
    structure: "1. Hook (Frase contundente o estadística) -> 2. Historia (Anécdota propia o de un tercero mostrando vulnerabilidad/aprendizaje) -> 3. Oferta/Enseñanza (El valor entregado)",
    example: "Hook: En 2024 perdí mi empleo por culpa de la automatización. Historia: Pensé que lo sabía todo sobre programar, pero las herramientas se volvieron más rápidas. Tuve que adaptarme... Enseñanza: La habilidad real es saber guiar a la IA, no solo escribir líneas de código."
  },
  {
    id: "before_after_bridge",
    name: "Antes, Después y Puente (BAB)",
    description: "Muestra la situación desastrosa actual, describe el paraíso ideal y construye el puente que los une.",
    structure: "1. Antes (Estado de frustración) -> 2. Después (El resultado soñado ya alcanzado) -> 3. Puente (La guía, herramienta o revelación paso a paso)",
    example: "Antes: Creaba vídeos que solo veía mi madre. Después: 100k vistas en una semana y 500 nuevos suscriptores. Puente: Todo cambió cuando dejé de improvisar y empecé a estructurar mis guiones usando este método..."
  }
];

// Generates dynamic dates around today for beautiful pre-populated content in Spanish
const getRelativeDate = (daysOffset: number): string => {
  const date = new Date();
  date.setDate(date.getDate() + daysOffset);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

export const defaultContentItems: ContentItem[] = [
  {
    id: "default-1",
    title: "10 Cursos Gratuitos para Programadores en 2026",
    idea: "Recompilar los mejores recursos de aprendizaje para desarrolladores este año.",
    platform: "twitter",
    format: "thread",
    tone: "Educativo y directo",
    framework: "Estructura AIDA",
    date: getRelativeDate(0), // Today
    status: "drafted",
    body: `[1/5] 🚨 ¿Quieres subir de nivel tu carrera como desarrollador en 2026 sin gastar un solo centavo?

He recopilado los 10 mejores cursos de alta calidad que están 100% gratis actualmente. 

HILO con enlaces y los temas clave de cada uno: 👇

[2/5] 🎓 1. Introducción a Grandes Modelos de Lenguaje (Google Cloud)
Aprende los fundamentos de GenAI, LLMs y cómo integrarlos en tus desarrollos de software nativos.
Ideal para: Desarrolladores web que quieren dar el salto a Inteligencia Artificial.

[3/5] 🎓 2. Arquitecturas de Microservicios con Node.js (Microsoft Learn)
Patrones de diseño de software para sistemas escalables, tolerantes a fallos y contenerizados.
Ideal para: Backend developers buscando escalar rendimiento.

[4/5] 🎓 3. Diseño de Sistemas a Escala (System Design - ByteByteGo)
Dominar balanceadores de carga, caching, bases de datos réplica y sharding. Clave para entrevistas de trabajo a nivel senior.

[5/5] 💡 Recuerda que el conocimiento está disponible; lo único que necesitas es compromiso y disciplina para sentarte a codear.

¿Cuál de estos vas a empezar primero? Deja tu comentario o guarda este hilo para no perder la lista. 🚀`,
    imagePrompt: "A sleek workspace background with code editor on a monitor compiling glowing node structures, futuristic warm lighting, 1K resolution",
    imageBytes: "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=600&q=80",
    tips: [
      "Publica este hilo a primera hora de la mañana para máxima interacción laboral.",
      "Asegúrate de responder al primer comentario explicando cuál es tu favorito de la lista.",
      "Agrega capturas de pantalla de los temarios en el segundo y tercer tweet para disparar el CTR visual."
    ],
    titleOptions: [
      "🧵 El Hilo definitivo de recursos gratuitos para programar en 2026",
      "No pagues un bootcamp: 10 cursos gratis para developers seniors",
      "Mejora tus habilidades gratis: Cursos que acelerarán tu carrera hoy"
    ]
  },
  {
    id: "default-2",
    title: "Mi camino hacia una productividad 10x",
    idea: "Cómo automatizar tareas aburridas de oficina utilizando scripts sencillos",
    platform: "linkedin",
    format: "post",
    tone: "Inspiracional y profesional",
    framework: "Antes, Después y Puente (BAB)",
    date: getRelativeDate(-2), // 2 days ago
    status: "published",
    body: `Solía pasar 3 horas todos los lunes copiando datos de reportes semanales en una hoja de Excel manualmente. 📊

Me sentía de todo menos productivo. Me sentía desmotivado.

Hoy, ese mismo proceso toma **exactamente 4 segundos**. ⏱️

¿Cómo? Escribí un script sencillo de Python con pandas y openpyxl que automatiza la extracción, transformación y formato del informe con un solo comando.

Ese pequeño cambio me enseñó que la productividad no es "trabajar más horas", sino "hacer que las horas trabajen para ti".

Si repites una tarea idéntica más de tres veces por semana:
1. Analiza los pasos
2. Identifica APIs o bibliotecas
3. Automatiza la fricción

Tu tiempo es el activo más valioso. Inviértelo en resolver problemas reales, no en mover archivos de lugar.

#Productividad #Automatizacion #DesarrolloDeSoftware #CarreraIT`,
    imagePrompt: "Conceptual art showing high speed golden clock hands transforming into code lines, professional minimalist aesthetic, light theme 1K",
    imageBytes: "https://images.unsplash.com/photo-1544383835-bda2bc66a55d?auto=format&fit=crop&w=600&q=80",
    tips: [
      "Agrega un comentario interactivo preguntándole a tu audiencia cuál es la tarea que más odian hacer manualmente.",
      "Usa una foto casual trabajando desde una cafetería; en LinkedIn el contenido de cara humana funciona mejor.",
      "Usa los hashtags sugeridos para entrar en la tendencia de algoritmos de automatización corporativa."
    ],
    titleOptions: [
      "De 3 horas a 4 segundos: Automatizando los lunes aburridos",
      "La falacia de la productividad empresarial en tecnologías",
      "Cómo un simple script salvó mi semana laboral y mi salud mental"
    ]
  },
  {
    id: "default-3",
    title: "Idea: 10 Trucos ocultos de Visual Studio Code",
    idea: "Hacer un vídeo corto dinámico mostrando 3 atajos super útiles que casi nadie usa",
    platform: "tiktok",
    format: "script",
    tone: "Entretenido y enérgico",
    framework: "Gancho + Escala de Retención",
    date: getRelativeDate(1), // Tomorrow
    status: "scheduled",
    body: `[Gancho - 0 a 3 segundos]
Visual: Señalas un monitor donde programas rapidísimo sin ratón. Sólida música de fondo.
Voz en Off: "¡Deja de usar el ratón en VS Code para estas 3 cosas si no quieres quedar como un amateur de la programación!"

[Desarrollo - Sección 1]
Visual: Acercamiento rápido a la pantalla presionando Ctrl + Shift + L.
Voz en Off: "Truco 1: Seleccionar todas las coincidencias. Presiona Ctrl más Shift más L y edita 40 variables al mismo tiempo. Ahorras minutos enteros."

[Desarrollo - Sección 2]
Visual: Muestras cómo arrastrar código verticalmente presionando Alt + Flechas.
Voz en Off: "Truco 2: Mover líneas completas de código con Alt más las flechas. No vuelvas a copiar, borrar y pegar para reordenar bloques de código."

[Cierre - Llamado a la acción]
Visual: Mirada cómplice a cámara guiñando el ojo.
Voz en Off: "¿Quieres la lista completa de mis 25 atajos secretos? Sígueme que te la dejo en el link de mi perfil."`,
    imagePrompt: "Neon glowing keyboard with high energy light particle trails, VS Code futuristic holographic elements, 9:16 vertical ratio",
    imageBytes: "https://images.unsplash.com/photo-1555066931-4365d14bab8c?auto=format&fit=crop&w=600&q=80",
    tips: [
      "Introduce subtítulos coloridos y dinámicos creados paso a paso en la edición.",
      "Utiliza un audio en tendencia en TikTok de fondo pero con bajo volumen para favorecer el algoritmo.",
      "Publica esto a las 4:00 PM o antes de las 9:00 PM cuando los estudiantes de programación están libres."
    ],
    titleOptions: [
      "¡Deja de programar lento en VS Code ya!",
      "Atajos secretos de Visual Studio Code que te harán ver senior",
      "3 trucos de teclado para devs que te volarán la cabeza"
    ]
  },
  {
    id: "default-4",
    title: "Arquitectura de Software Decoplada con Mensajería",
    idea: "Diseñar un post completo sobre por qué usar RabbitMQ o Kafka para comunicar microservicios.",
    platform: "youtube",
    format: "script",
    tone: "Educativo y analítico",
    framework: "Estructura AIDA",
    date: getRelativeDate(4), // In 4 days
    status: "idea",
    body: `[Gancho de Video - Primeros 30 segundos]
¡Tu monolito va a colapsar en producción y lo sabes! 💥 Todo se cae porque si tu servicio de bases de datos de cobros se ralentiza, frena los envíos de correos, frena el checkout y tu cliente no puede comprar. Hoy te voy a explicar cómo desacoplar tus sistemas de verdad usando Arquitectura Dirigida por Eventos. ¡Empecemos!

[Sección 1: El problema de las llamadas HTTP directas]
Cuando conectas el servicio A con el B vía REST HTTP, estás creando un acoplamiento temporal estricto. Si B muere, A muere. Es un efecto dominó que anula las ventajas de tener microservicios en primer lugar.

[Sección 2: La solución: Colas de Mensajería]
La mensajería o bus de datos actúa como un buzón postal. El servicio de checkout deja un mensaje diciendo 'Pedido Creado' y se olvida. No le importa si el generador de PDFs de facturas está dormido o procesando otras 1000 órdenes. El consumidor tomará el mensaje cuando esté disponible.

[Sección 3: RabbitMQ vs Kafka: ¿Cuál elegir?]
- Elige RabbitMQ si necesitas enrutamiento inteligente complejo, confirmación inmediata y mensajes ligeros.
- Elige Apache Kafka si necesitas retransmitir flujos masivos de eventos, analítica en tiempo real e histórico de datos persistente.

[Llamado a la acción / Cierre]
Deja un comentario contándome si manejas monolitos o servicios distribuidos, ¡y no olvides darle al botón de suscribir si te apasiona el diseño de sistemas de backend de alto rendimiento!`,
    imagePrompt: "Digital diagram of decoupled software architecture connecting neon boxes through high speed data fiber optics stream, clean server rendering 1K",
    imageBytes: "https://images.unsplash.com/photo-1451187580459-43490279c0fa?auto=format&fit=crop&w=600&q=80",
    tips: [
      "Para la miniatura de YouTube, pon una cara de pánico junto a un servidor rompiéndose y el texto grande: '¿REST no sirve?'.",
      "Agrega marcas de tiempo (timestamps) en la descripción del video para favorecer el posicionamiento SEO de Google.",
      "Coloca un enlace directo en el primer comentario respondiendo dudas avanzadas de tu comunidad."
    ],
    titleOptions: [
      "Por qué las llamadas HTTP están destruyendo la escalabilidad de tu backend",
      "RabbitMQ vs Apache Kafka para Dessarrolladores Express",
      "La Guía Definitiva de Arquitectura Dirigida por Eventos que sí entiendes"
    ]
  }
];

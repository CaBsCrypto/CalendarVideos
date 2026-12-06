import React, { useState, useEffect } from "react";
import { ContentItem, ContentChannel, Platform, Format, GenerationResponse, MediaAsset, ContentComment, ContentVersion } from "../types";
import { platforms, frameworks } from "../data";
import { 
  Sparkles, 
  Send, 
  Smile, 
  Copy, 
  Check, 
  RefreshCw, 
  Trash, 
  Save, 
  CheckSquare, 
  FileText, 
  PenTool, 
  Info, 
  Lightbulb, 
  Video, 
  FileImage,
  Image as ImageIcon,
  AlertCircle,
  MessageSquare,
  Plus,
  ChevronDown,
  ChevronUp,
  Heart,
  Share2,
  ThumbsUp,
  Eye,
  History,
  Clock,
  RotateCcw,
  Activity,
  Gauge,
  Zap
} from "lucide-react";

import { api, apiFetch, createUniqueId } from "../api-client";
import { addPublishingLog } from "./UploadLogViewer";

interface ChecklistItem {
  id: string;
  label: string;
  description: string;
}

const PLATFORM_CHECKLISTS: Record<Platform, ChecklistItem[]> = {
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

interface ContentTemplate {
  id: string;
  name: string;
  description: string;
  category: string;
  icon: string;
  body: string;
}

const CONTENT_TEMPLATES: ContentTemplate[] = [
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

interface ContentCreatorProps {
  selectedDate: string;
  activeItem: ContentItem | null;
  onSaveItem: (item: ContentItem) => void;
  onDeleteItem: (id: string) => void;
  onClose: () => void;
  mediaAssets: MediaAsset[];
  onAddAsset: (prompt: string, url: string) => void;
  teamMembers?: string[];
  channels?: ContentChannel[];
  defaultChannelId?: string;
  onAddChannel?: (channel: ContentChannel) => void;
  currentUser?: any;
}

export default function ContentCreator({
  selectedDate,
  activeItem,
  onSaveItem,
  onDeleteItem,
  onClose,
  mediaAssets,
  onAddAsset,
  teamMembers,
  channels,
  defaultChannelId,
  onAddChannel,
  currentUser
}: ContentCreatorProps) {
  // Local states for inputs
  const [title, setTitle] = useState("");
  const [idea, setIdea] = useState("");
  const [platform, setPlatform] = useState<Platform>("twitter");
  const [format, setFormat] = useState<Format>("thread");
  const [tone, setTone] = useState("Educativo e Increíble");
  const [frameworkId, setFrameworkId] = useState("aida");
  const [customInstructions, setCustomInstructions] = useState("");
  const [status, setStatus] = useState<ContentItem["status"]>("idea");
  const [scheduledTime, setScheduledTime] = useState("10:00");

  // Output States (Gemini Response)
  const [titleOptions, setTitleOptions] = useState<string[]>([]);
  const [body, setBody] = useState("");
  
  // Tone Analysis (Sentiment System) States
  const [toneAnalysis, setToneAnalysis] = useState<{
    tone: string;
    confidence: number;
    justification: string;
    stats?: {
      emotionalRange: string;
      readability: string;
    };
  } | null>(null);
  const [isAnalyzingTone, setIsAnalyzingTone] = useState(false);
  const [toneAnalysisError, setToneAnalysisError] = useState<string | null>(null);

  // SEO and Keyword auto-suggest states
  const [seoKeywordsAnalysis, setSeoKeywordsAnalysis] = useState<{
    frequentKeywords: Array<{ word: string; count: number }>;
    suggestedTags: string[];
    seoScore: number;
    seoSuggestions: string;
  } | null>(null);
  const [isAnalyzingKeywords, setIsAnalyzingKeywords] = useState(false);
  const [keywordsAnalysisError, setKeywordsAnalysisError] = useState<string | null>(null);
  const [imagePrompt, setImagePrompt] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [tips, setTips] = useState<string[]>([]);

  // States for Gemini Tag Suggestions before saving
  const [showTagSuggestionModal, setShowTagSuggestionModal] = useState(false);
  const [suggestedTagsBeforeSave, setSuggestedTagsBeforeSave] = useState<string[]>([]);
  const [isLoadingTagsBeforeSave, setIsLoadingTagsBeforeSave] = useState(false);
  const [selectedSuggestedTags, setSelectedSuggestedTags] = useState<string[]>([]);
  const [hasSkippedTagSuggestions, setHasSkippedTagSuggestions] = useState(false);

  // Content template states
  const [showTemplateModal, setShowTemplateModal] = useState(false);
  const [selectedTemplateId, setSelectedTemplateId] = useState<string | null>("lanzamiento");
  const [selectedTemplateCategory, setSelectedTemplateCategory] = useState<string>("all");

  // UI States
  const [showGallerySelector, setShowGallerySelector] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isGeneratingImage, setIsGeneratingImage] = useState(false);
  const [copied, setCopied] = useState(false);
  const [activeTab, setActiveTab] = useState<"compose" | "editor" | "tips" | "comments" | "versions">("compose");
  const [isFocusedWritingMode, setIsFocusedWritingMode] = useState(false);
  const [generationError, setGenerationError] = useState("");
  const [imageError, setImageError] = useState("");

  // Format transformation states
  const [transformPlatform, setTransformPlatform] = useState<Platform>("linkedin");
  const [transformFormat, setTransformFormat] = useState<string>("post");
  const [isTransforming, setIsTransforming] = useState(false);
  const [transformError, setTransformError] = useState("");

  // Version historical states
  const [versionsList, setVersionsList] = useState<ContentVersion[]>([]);
  const [customVersionLabel, setCustomVersionLabel] = useState("");
  const [isSavingCustomVersion, setIsSavingCustomVersion] = useState(false);
  const [versionFeedback, setVersionFeedback] = useState("");
  const [expandedVersionId, setExpandedVersionId] = useState<string | null>(null);

  // Cargar historial de versiones desde la nube al abrir un item
  useEffect(() => {
    if (!activeItem?.id || !currentUser) {
      setVersionsList([]);
      return;
    }

    let cancelled = false;
    api.getVersions(activeItem.id)
      .then((loaded: ContentVersion[]) => {
        if (!cancelled) setVersionsList(loaded);
      })
      .catch((error) => {
        console.error("Error loading drafts version history: ", error);
      });

    return () => { cancelled = true; };
  }, [activeItem?.id, currentUser]);

  // Handle saving customized manual draft snapshot
  const handleSaveCustomVersion = async () => {
    if (!activeItem?.id || !currentUser) {
      alert("⚠️ Primero debes de guardar el contenido actual en la agenda para poder agregar versiones a su historial.");
      return;
    }

    const labelStr = customVersionLabel.trim() || `Borrador: ${new Date().toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })}`;
    setIsSavingCustomVersion(true);
    setVersionFeedback("");

    try {
      const versionId = createUniqueId("ver");

      const versionData: ContentVersion = {
        id: versionId,
        itemId: activeItem.id,
        userId: currentUser.uid,
        title: title || `Idea para ${platform}`,
        idea: idea || "",
        body: body || "",
        platform,
        format,
        tone,
        tips: tips || [],
        titleOptions: titleOptions || [],
        savedAt: new Date().toISOString().replace("T", " ").substring(0, 16),
        versionLabel: labelStr
      };

      await api.saveVersion(versionData);
      setVersionsList((prev) => [versionData, ...prev]);
      setCustomVersionLabel("");
      setVersionFeedback("💾 ¡Borrador guardado exitosamente en el historial!");
      setTimeout(() => setVersionFeedback(""), 4000);
    } catch (e) {
      console.error("Error storing custom version:", e);
      alert("No se pudo capturar la versión de respaldo en la nube.");
    } finally {
      setIsSavingCustomVersion(false);
    }
  };

  // Handle deleting historical draft
  const handleDeleteVersion = async (vId: string) => {
    if (!activeItem?.id || !currentUser) return;
    if (!confirm("¿Deseas eliminar definitivamente esta versión histórica de la nube?")) return;

    try {
      await api.deleteVersion(vId);
      setVersionsList((prev) => prev.filter((v) => v.id !== vId));
      setVersionFeedback("🗑️ Borrador de historial eliminado.");
      setTimeout(() => setVersionFeedback(""), 4000);
    } catch (e) {
      console.error("Error deleting version draft:", e);
      alert("No se pudo eliminar el borrador.");
    }
  };

  // Revert the main editor state variables to values of chosen version
  const handleRevertToVersion = (version: ContentVersion) => {
    const confirmRevert = confirm(
      `¿Confirmas que deseas restaurar tu editor corporativo al borrador "${version.versionLabel}" (${version.savedAt})? Se reemplazará el texto en tu lienzo actual.`
    );
    if (!confirmRevert) return;

    setTitle(version.title || "");
    setIdea(version.idea || "");
    if (version.platform) setPlatform(version.platform as Platform);
    if (version.format) setFormat(version.format as Format);
    setTone(version.tone || "");
    setBody(version.body || "");
    setTips(version.tips || []);
    setTitleOptions(version.titleOptions || []);

    const matchF = frameworks.find(f => f.name === version.tone);
    if (matchF) {
      setFrameworkId(matchF.id);
    }

    setVersionFeedback(`🔄 Borrador restaurado correctamente. ¡Haz modificaciones y haz clic en "GUARDAR" al final para persistir tus cambios en la agenda!`);
    setActiveTab("editor");
    setTimeout(() => setVersionFeedback(""), 10000);
  };

  // AI Image Studio additional states
  const [selectedImageStyle, setSelectedImageStyle] = useState<"realistic" | "illustration-3d" | "vector" | "cyberpunk" | "lineart" | "meme">("illustration-3d");
  const [selectedAspectRatio, setSelectedAspectRatio] = useState<"1:1" | "16:9" | "9:16" | "4:3">("1:1");
  const [rotatingTipIdx, setRotatingTipIdx] = useState(0);

  const imageStudioTips = [
    "Tip de IA: Añade palabras de iluminación como 'soft studio lights' o 'glowing neon' para añadir un toque dramático.",
    "Tip de IA: Para un estilo limpio, integra palabras como 'minimalist', 'clean negative space' o 'flat design'.",
    "Tip de IA: Describe el fondo (ej. 'pantalla de código borrosa', 'fondo de color sólido pastel') para evitar fondos caóticos.",
    "Tip de IA: Si el resultado es confuso, deforma o no es exacto, simplifica el sujeto principal a solo un elemento claro.",
    "Tip de IA: Usa el botón 'Optimizar Prompt' de abajo para convertir frases simples en obras de arte.",
    "Tip de IA: Adiciona 'depth of field' para lograr un fondo de lente difuminado ultra profesional."
  ];

  const handlePopulateFromIdea = () => {
    if (!idea.trim()) {
      setImageError("Primero escribe o genera una idea principal para tu post en la sección superior.");
      return;
    }
    setImagePrompt(`A visual representation of the concept: "${idea}"`);
    setLocalFeedback("✨ Prompt sugerido cargado desde tu Idea.");
  };

  const handleEnhancePrompt = () => {
    if (!imagePrompt.trim()) return;
    
    const text = imagePrompt.toLowerCase().trim();
    let enhanced = imagePrompt.split(". Style and lighting keywords:")[0].trim();

    // Detect keywords and map them to gorgeously structured, high-quality descriptive prompts
    if (text.includes("gato") || text.includes("cat")) {
      enhanced = "A gorgeous, highly detailed portrait of a cute fluffy cat focused intensely on a glowing mechanical keyboard, screen reflecting in its eyes, cozy coding setup with a steaming mug of coffee, warm ambient lighting, highly aesthetic";
    } else if (text.includes("codigo") || text.includes("code") || text.includes("program") || text.includes("developer") || text.includes("desarrollador")) {
      enhanced = "A sleek, professional workstation featuring a glowing dual-monitor setup with colorful lines of clean code, a cup of espresso, abstract digital network lines floating in the background, neon blue and violet accents, modern workspace";
    } else if (text.includes("negocio") || text.includes("business") || text.includes("dinero") || text.includes("money") || text.includes("startup")) {
      enhanced = "A futuristic 3D isometric representation of a growing startup graph, golden coins morphing into digital data streams, glowing glowing green arrow pointing upwards, clean glassmorphic presentation cards floating around, professional tech feel";
    } else if (text.includes("estrategia") || text.includes("strategy") || text.includes("marketing") || text.includes("pills")) {
      enhanced = "A vibrant creative canvas displaying strategic planning cards, digital analytic dashboards floating in mid-air, a minimal desk with a sleek laptop, mindmap icons of social media networks, elegant modern vector look";
    } else if (text.includes("ia") || text.includes("ai") || text.includes("inteligencia") || text.includes("robot") || text.includes("agent")) {
      enhanced = "An magnificent digital artwork of an autonomous AI neural network brain core glowing with gold and turquoise light fibers, tiny robotic nodes communicating, dark cyberpunk studio background, futuristic high tech vibe";
    } else {
      // General versatile beautiful expansion
      const styleFocus = {
        realistic: "dramatic studio lighting, ultra fine textures, cinematic depth of field, shot on 85mm lens, 8k resolution, centered",
        "illustration-3d": "vibrant 3D polished clay CGI style, soft pastel gradient background, octane render, modern cute corporate look, cozy lighting",
        vector: "flat geometric vector design style, bold flat colors, clean geometric shapes, minimalist layouts, dribbble design aesthetic",
        cyberpunk: "synthwave retro-futuristic dark neon aesthetic, glowing turquoise and magenta laser rays, deep atmospheric shadows, cyberpunk tech look",
        lineart: "ultra minimalist editorial line art drawing, thin clean vector outlines, warm ivory canvas finish, abstract geometric block shapes",
        meme: "playful high-contrast vector drawing, comic style layout, bold black ink outlines, fun humorous appeal, vibrant solid color background"
      }[selectedImageStyle] || "vibrant lighting, detailed elements, clean modern professional asset design";

      enhanced = `A high-quality detailed illustration representing the concept of "${imagePrompt}". Designed as a premium social media graphic, featuring a clean modern composition, balanced negative space, and styled with ${styleFocus}`;
    }

    setImagePrompt(enhanced);
    setLocalFeedback("✨ ¡Prompt optimizado con éxito!");
  };

  // Team Assignment & Comments States
  const [assignedTo, setAssignedTo] = useState("");
  const [comments, setComments] = useState<ContentComment[]>([]);
  const [tags, setTags] = useState<string[]>([]);
  const [newTagInput, setNewTagInput] = useState("");

  const handleAddTagValue = (val: string) => {
    const trimmed = val.trim().replace(/#/g, "");
    if (!trimmed) return;
    if (!tags.includes(trimmed)) {
      setTags(prev => [...prev, trimmed]);
    }
  };

  const handleAddTag = () => {
    handleAddTagValue(newTagInput);
    setNewTagInput("");
  };

  const handleRemoveTag = (tagToRemove: string) => {
    setTags(prev => prev.filter(t => t !== tagToRemove));
  };
  const [newCommentText, setNewCommentText] = useState("");
  const [commentAuthor, setCommentAuthor] = useState("Sofi (Copywriter)");
  const [channelId, setChannelId] = useState(defaultChannelId || "");
  const [showQuickChannelForm, setShowQuickChannelForm] = useState(false);
  const [quickChannelName, setQuickChannelName] = useState("");
  const [quickChannelColor, setQuickChannelColor] = useState("indigo");

  // Quality Checklist states
  const [manualCtaPassed, setManualCtaPassed] = useState(false);
  const [manualVisualPassed, setManualVisualPassed] = useState(false);
  const [isChecklistCollapsibleOpen, setIsChecklistCollapsibleOpen] = useState(true);

  // Platform specific publication checklist
  const [publicationChecklist, setPublicationChecklist] = useState<Record<string, boolean>>({});
  const [isPubChecklistOpen, setIsPubChecklistOpen] = useState(true);

  const handleCreateChannelQuick = () => {
    if (!quickChannelName.trim()) return;
    const newChanId = createUniqueId("canal");
    const newChan: ContentChannel = {
      id: newChanId,
      name: quickChannelName.trim(),
      color: quickChannelColor
    };
    if (onAddChannel) {
      onAddChannel(newChan);
    }
    setChannelId(newChanId);
    setQuickChannelName("");
    setShowQuickChannelForm(false);
  };

  // KPI Metrics States
  const [reachEstimate, setReachEstimate] = useState<number | "">("");
  const [likesEstimate, setLikesEstimate] = useState<number | "">("");
  const [sharesEstimate, setSharesEstimate] = useState<number | "">("");
  const [kpiRationale, setKpiRationale] = useState("");
  const [isEstimatingKpi, setIsEstimatingKpi] = useState(false);
  const [kpiError, setKpiError] = useState("");

  // AI assist additions
  const [customRefinement, setCustomRefinement] = useState("");
  const [localFeedback, setLocalFeedback] = useState("");

  useEffect(() => {
    if (localFeedback) {
      const timer = setTimeout(() => setLocalFeedback(""), 4500);
      return () => clearTimeout(timer);
    }
  }, [localFeedback]);

  // Preset quick ideas to inspire the creator
  const presetIdeas = [
    "5 secretos de Git que diferencian a un programador Junior de un Senior",
    "Por qué dejé de usar Redux y lo reemplacé por React Context y LocalState",
    "Una guía sencilla paso a paso para entender la complejidad temporal Big O",
    "Los peores errores que un fundador de startup técnica puede cometer al contratar"
  ];

  // Set initial state from active item if editing
  useEffect(() => {
    if (activeItem) {
      setTitle(activeItem.title);
      setIdea(activeItem.idea);
      setPlatform(activeItem.platform);
      setFormat(activeItem.format);
      setTone(activeItem.tone);
      const matchedF = frameworks.find(f => f.name === activeItem.framework);
      setFrameworkId(matchedF ? matchedF.id : "aida");
      setCustomInstructions("");
      setBody(activeItem.body);
      setTitleOptions(activeItem.titleOptions || []);
      setImagePrompt(activeItem.imagePrompt || "");
      setImageUrl(activeItem.imageBytes || "");
      setTips(activeItem.tips || []);
      setStatus(activeItem.status);
      setScheduledTime(activeItem.time || "10:00");
      setReachEstimate(activeItem.reachEstimate !== undefined ? activeItem.reachEstimate : "");
      setLikesEstimate(activeItem.likesEstimate !== undefined ? activeItem.likesEstimate : "");
      setSharesEstimate(activeItem.sharesEstimate !== undefined ? activeItem.sharesEstimate : "");
      setKpiRationale("");
      setKpiError("");
      setActiveTab("editor");
      setAssignedTo(activeItem.assignedTo || "");
      setComments(activeItem.comments || []);
      setTags(activeItem.tags || []);
      setChannelId(activeItem.channelId || "");
      setManualCtaPassed(false);
      setManualVisualPassed(false);
      setPublicationChecklist(activeItem.publicationChecklist || {});
    } else {
      // Clear for a brand new item
      setTitle("");
      setIdea("");
      setPlatform("twitter");
      setFormat("thread");
      setTone("Educativo y Práctico");
      setScheduledTime("10:00");
      setFrameworkId("aida");
      setCustomInstructions("");
      setBody("");
      setTitleOptions([]);
      setImagePrompt("");
      setImageUrl("");
      setTips([]);
      setStatus("idea");
      setReachEstimate("");
      setLikesEstimate("");
      setSharesEstimate("");
      setKpiRationale("");
      setKpiError("");
      setActiveTab("compose");
      setAssignedTo("");
      setComments([]);
      setTags([]);
      setNewTagInput("");
      setToneAnalysis(null);
      setToneAnalysisError(null);
      setSeoKeywordsAnalysis(null);
      setKeywordsAnalysisError(null);
      setChannelId(defaultChannelId || "");
      setManualCtaPassed(false);
      setManualVisualPassed(false);
      setPublicationChecklist({});
    }
    setGenerationError("");
    setImageError("");
  }, [activeItem, selectedDate]);

  // Adjust formats when platform changes
  useEffect(() => {
    if (!activeItem) {
      const selectedPlatformConfig = platforms.find(p => p.id === platform);
      if (selectedPlatformConfig && selectedPlatformConfig.formats.length > 0) {
        setFormat(selectedPlatformConfig.formats[0].id);
      }
    }
  }, [platform]);

  // Trigger content draft from Python/AI backend
  const handleGenerateDraft = async () => {
    if (!idea.trim()) {
      setGenerationError("Por favor ingresa tu idea o concepto para poder asistirte.");
      return;
    }

    setIsGenerating(true);
    setGenerationError("");
    setActiveTab("compose");

    const activeFramework = frameworks.find(f => f.id === frameworkId);

    try {
      const response = await apiFetch("/api/generate-content", {
        method: "POST",
        body: JSON.stringify({
          idea,
          platform,
          format,
          tone,
          framework: activeFramework ? `${activeFramework.name}: ${activeFramework.structure}` : "Automático",
          customInstructions
        })
      });

      if (!response.ok) {
        const errData = await response.json();
        throw new Error(errData.error || "Fallo en la comunicación con el servidor de inteligencia artificial.");
      }

      const data: GenerationResponse = await response.json();
      
      setTitleOptions(data.titleOptions || []);
      setBody(data.body || "");
      setImagePrompt(data.imagePrompt || "");
      setTips(data.tips || []);
      setImageUrl(""); // Clear previous generated image
      
      // Select the first generated title option as default if title is empty
      if (data.titleOptions && data.titleOptions.length > 0) {
        setTitle(data.titleOptions[0]);
      } else {
        setTitle(`Post sobre ${idea.slice(0, 30)}`);
      }

      // Automatically move to the editor view
      setActiveTab("editor");
    } catch (err: any) {
      console.error(err);
      setGenerationError(err.message || "Por favor, verifica que tengas agregada tu clave de Gemini API en la pestaña de Secrets.");
    } finally {
      setIsGenerating(false);
    }
  };

  // Generate Image via gemini-2.5-flash-image
  const handleGenerateImage = async () => {
    if (!imagePrompt.trim()) {
      setImageError("Por favor ingresa una indicación (prompt) para proceder.");
      return;
    }

    setIsGeneratingImage(true);
    setImageError("");
    setRotatingTipIdx(0);

    // Tip rotation timer
    const tipInterval = setInterval(() => {
      setRotatingTipIdx((prev) => (prev + 1) % imageStudioTips.length);
    }, 4000);

    try {
      const stylePrompts: Record<string, string> = {
        realistic: "photorealistic, ultra detailed camera lens, professional studio lighting, 8k resolution, cinematic, centered composition",
        "illustration-3d": "vibrant 3D digital render, soft round clay style, cute modern tech aesthetic, octane render, vivid colors",
        vector: "flat minimalist vector illustration, clean bold lines, geometric shape compositions, vibrant gradient palette, dribbble corporate style",
        cyberpunk: "synthwave retro-futuristic dark neon masterpiece, glowing lasers, intensive violet and cyber-light-blue ambient, high-tech vibe",
        lineart: "chic minimalist design line art, delicate black vector lines, warm off-white cream background, clean negative space, premium layout",
        meme: "funny tech humor vector comic drawing, playful cartoon style with bright background, crisp clean outlines, humorous appeal"
      };

      let finalPrompt = imagePrompt.trim();
      const styleSuffix = stylePrompts[selectedImageStyle];
      if (styleSuffix && !finalPrompt.toLowerCase().includes("style") && !finalPrompt.toLowerCase().includes("detail") && !finalPrompt.toLowerCase().includes("render")) {
        finalPrompt = `${finalPrompt}. Style and lighting keywords: ${styleSuffix}`;
      }

      const response = await apiFetch("/api/generate-image", {
        method: "POST",
        body: JSON.stringify({ prompt: finalPrompt, aspectRatio: selectedAspectRatio })
      });

      if (!response.ok) {
        const errData = await response.json();
        throw new Error(errData.error || "Ocurrió un error en el motor de generación visual.");
      }

      const data = await response.json();
      if (data.imageUrl) {
        setImageUrl(data.imageUrl);
        onAddAsset(imagePrompt || `Ilustración para: ${title || "Post en Calendario"}`, data.imageUrl);
      } else {
        throw new Error("No se obtuvo una URL de imagen válida.");
      }
    } catch (err: any) {
      console.error(err);
      setImageError(err.message || "No se pudo renderizar con Imagen AI. Asegúrate de que las credenciales soporten modelos premium.");
    } finally {
      clearInterval(tipInterval);
      setIsGeneratingImage(false);
    }
  };

  // Quick Refiners preset triggers and custom prompts
  const handleRefineDraft = async (
    refinementType: "punchy" | "short" | "longer" | "questions" | "custom",
    customInstructionText?: string
  ) => {
    setIsGenerating(true);
    setGenerationError("");

    let promptModifier = "";
    if (refinementType === "punchy") {
      promptModifier = "Haz que el borrador sea más impactante, polémico o directo al lector. Elimina introducciones aburridas.";
    } else if (refinementType === "short") {
      promptModifier = "Reduce el borrador a la mitad, haciéndolo extremadamente condensado e ideal para consumir rápido.";
    } else if (refinementType === "longer") {
      promptModifier = "Expande el borrador añadiendo más detalles técnicos útiles e introduciendo una sección extra de aprendizaje.";
    } else if (refinementType === "questions") {
      promptModifier = "Agrega preguntas ganchos o llamados interactivos al final para motivar la caja de comentarios.";
    } else if (refinementType === "custom" && customInstructionText) {
      promptModifier = customInstructionText;
    }

    try {
      const activeFramework = frameworks.find(f => f.id === frameworkId);
      const response = await apiFetch("/api/generate-content", {
        method: "POST",
        body: JSON.stringify({
          idea: `Refinamiento para: "${body}". \n\nInstrucción de cambio: ${promptModifier}`,
          platform,
          format,
          tone,
          framework: activeFramework ? activeFramework.name : "Automático"
        })
      });

      if (!response.ok) throw new Error("Error refinando el texto.");
      const data: GenerationResponse = await response.json();
      setBody(data.body);
      if (data.tips && data.tips.length > 0) {
        setTips(data.tips);
      }
      if (refinementType === "custom") {
        setCustomRefinement("");
      }
    } catch (err: any) {
      setGenerationError("No se pudo aplicar el refinamiento rápido. Intenta editar manualmente.");
    } finally {
      setIsGenerating(false);
    }
  };

  // Estimate Key Performance Indicators (KPIs) via Google Gemini AI
  const handleEstimateKPIs = async () => {
    if (!body || !body.trim()) {
      setKpiError("Por favor escribe o genera un borrador primero en el lienzo.");
      return;
    }

    setIsEstimatingKpi(true);
    setKpiError("");
    try {
      const response = await apiFetch("/api/estimate-kpis", {
        method: "POST",
        body: JSON.stringify({
          body,
          platform,
          format,
          tone,
        }),
      });

      if (!response.ok) {
        throw new Error("No se pudo obtener la estimación del modelo.");
      }

      const resData = await response.json();
      setReachEstimate(resData.reach);
      setLikesEstimate(resData.likes);
      setSharesEstimate(resData.shares);
      setKpiRationale(resData.rationale || "");
    } catch (err: any) {
      console.error(err);
      setKpiError("Error al contactar al motor de estimación de KPIs en tiempo real.");
    } finally {
      setIsEstimatingKpi(false);
    }
  };

  // Trigger Comments Adding & Deleting with instant auto-saving
  const handleAddComment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCommentText.trim()) return;

    const newComment: ContentComment = {
      id: `comment-${Date.now()}`,
      author: commentAuthor,
      text: newCommentText.trim(),
      createdAt: new Date().toISOString().replace("T", " ").substring(0, 16)
    };

    const updatedComments = [...comments, newComment];
    setComments(updatedComments);
    setNewCommentText("");

    // Directly request save in parent tree for immediate reactive update
    const currentFramework = frameworks.find(f => f.id === frameworkId);
    onSaveItem({
      ...activeItem,
      id: activeItem?.id || createUniqueId("content"),
      title: title || `Idea para ${platform}`,
      idea,
      platform,
      format,
      tone,
      framework: currentFramework ? currentFramework.name : "Automático",
      date: selectedDate,
      time: scheduledTime,
      status,
      body,
      imagePrompt,
      imageBytes: imageUrl,
      tips,
      titleOptions,
      reachEstimate: reachEstimate === "" ? undefined : Number(reachEstimate),
      likesEstimate: likesEstimate === "" ? undefined : Number(likesEstimate),
      sharesEstimate: sharesEstimate === "" ? undefined : Number(sharesEstimate),
      assignedTo: assignedTo || undefined,
      comments: updatedComments,
      channelId: channelId || undefined,
      tags: tags,
      publicationChecklist: publicationChecklist,
    });
  };

  const handleDeleteComment = (commentId: string) => {
    const updatedComments = comments.filter(c => c.id !== commentId);
    setComments(updatedComments);

    const currentFramework = frameworks.find(f => f.id === frameworkId);
    onSaveItem({
      ...activeItem,
      id: activeItem?.id || createUniqueId("content"),
      title: title || `Idea para ${platform}`,
      idea,
      platform,
      format,
      tone,
      framework: currentFramework ? currentFramework.name : "Automático",
      date: selectedDate,
      time: scheduledTime,
      status,
      body,
      imagePrompt,
      imageBytes: imageUrl,
      tips,
      titleOptions,
      reachEstimate: reachEstimate === "" ? undefined : Number(reachEstimate),
      likesEstimate: likesEstimate === "" ? undefined : Number(likesEstimate),
      sharesEstimate: sharesEstimate === "" ? undefined : Number(sharesEstimate),
      assignedTo: assignedTo || undefined,
      comments: updatedComments,
      channelId: channelId || undefined,
      tags: tags,
      publicationChecklist: publicationChecklist,
    });
  };

  const autoDetectChecklistItem = (itemId: string): boolean => {
    if (!body) return false;
    const lowerBody = body.toLowerCase();
    switch (itemId) {
      case "hashtags": {
        const hashCount = (body.match(/#/g) || []).length;
        if (platform === "linkedin") return hashCount >= 3;
        return hashCount >= 1;
      }
      case "mentions":
      case "expert_mentions":
        return body.includes("@");
      case "cta":
      case "engagement_cta":
      case "cta_subscribe":
      case "cta_engage":
      case "newsletter_cta": {
        const ctaKeywords = [
          "👇", "clic", "newsletter", "sigue", "suscr", "comenta", "comparte", "guarda", "enlace", "link", "bolet", "opin", "¿", "?"
        ];
        return ctaKeywords.some(kw => lowerBody.includes(kw));
      }
      case "visual":
      case "visual_asset":
        return !!imageUrl || manualVisualPassed;
      case "formatting":
        return body.includes("\n\n") || body.includes("\n \n");
      case "video_hook":
      case "strong_hook":
        return body.trim().length > 15;
      case "search_keywords": {
        if (!title) return false;
        const words = title.toLowerCase().split(/\s+/).filter(w => w.length > 4);
        return words.some(w => lowerBody.includes(w));
      }
      case "h2_h3_structure":
        return body.includes("##") || body.includes("###");
      case "internal_linking":
        return body.includes("http") || body.includes("www") || body.includes("link");
      default:
        return false;
    }
  };

  const handleConfirmAndSaveWithTags = () => {
    const updatedTags = [...tags];
    selectedSuggestedTags.forEach(t => {
      const cleaned = t.trim().replace(/#/g, "");
      if (cleaned && !updatedTags.includes(cleaned)) {
        updatedTags.push(cleaned);
      }
    });
    setTags(updatedTags);
    setShowTagSuggestionModal(false);
    handleSave(true, updatedTags);
  };

  // Trigger Save to Parent State (localStorage)
  const handleSave = async (forceSaveWithoutTags: boolean | any = false, customTagsToSave?: string[]) => {
    if (!title.trim()) {
      alert("Por favor establece un título identificador para guardar en tu calendario.");
      return;
    }

    // Intercept if tags are empty, we have body content, and user hasn't explicitly skipped tag suggestions
    const currentTags = customTagsToSave || tags;
    if (forceSaveWithoutTags !== true && currentTags.length === 0 && body.trim().length > 15 && !hasSkippedTagSuggestions) {
      setShowTagSuggestionModal(true);
      
      // If we already have pre-fetched suggested tags, preload them, otherwise fetch them now
      if (seoKeywordsAnalysis?.suggestedTags && seoKeywordsAnalysis.suggestedTags.length > 0) {
        setSuggestedTagsBeforeSave(seoKeywordsAnalysis.suggestedTags);
        setSelectedSuggestedTags(seoKeywordsAnalysis.suggestedTags.slice(0, 4));
      } else {
        setIsLoadingTagsBeforeSave(true);
        try {
          const response = await apiFetch("/api/analyze-keywords", {
            method: "POST",
            body: JSON.stringify({ text: body, title }),
          });
          if (response.ok) {
            const data = await response.json();
            if (data.suggestedTags && data.suggestedTags.length > 0) {
              setSuggestedTagsBeforeSave(data.suggestedTags);
              setSelectedSuggestedTags(data.suggestedTags.slice(0, 4));
            } else {
              setSuggestedTagsBeforeSave(["Marketing", "Productividad", "IA", "RedesSociales"]);
              setSelectedSuggestedTags(["Marketing", "Productividad", "IA", "RedesSociales"]);
            }
          } else {
            setSuggestedTagsBeforeSave(["Marketing", "Productividad", "IA", "RedesSociales"]);
            setSelectedSuggestedTags(["Marketing", "Productividad", "IA", "RedesSociales"]);
          }
        } catch (e) {
          setSuggestedTagsBeforeSave(["Marketing", "Productividad", "IA", "RedesSociales"]);
          setSelectedSuggestedTags(["Marketing", "Productividad", "IA", "RedesSociales"]);
        } finally {
          setIsLoadingTagsBeforeSave(false);
        }
      }
      return; // Stop the standard save flow until they choose
    }

    if (status === "scheduled") {
      const isOk = ctaPassed && visualPassed && charCheckPassed;
      if (!isOk) {
        let missing = [];
        if (!ctaPassed) missing.push("Llamado a la Acción (CTA)");
        if (!visualPassed) missing.push("Recurso visual/Imagen");
        if (!charCheckPassed) missing.push("Cumplir límite de caracteres de la plataforma");
        
        alert(`⚠️ No puedes guardar como "Programado" porque no cumples el Checklist de Calidad:\n\n${missing.map(m => `- ${m}`).join("\n")}\n\nPor favor, completa o aprueba los puntos del checklist al final del borrador.`);
        setLocalFeedback("⚠️ No cumple con el Checklist de Calidad.");
        setIsChecklistCollapsibleOpen(true);
        setActiveTab("editor");
        return;
      }
    }

    if (status === "published") {
      const items = PLATFORM_CHECKLISTS[platform] || [];
      const pendingItems = items.filter(item => !publicationChecklist[item.id]);
      if (pendingItems.length > 0) {
        alert(`⚠️ No puedes guardar como "Publicado" porque quedan elementos pendientes en el Checklist de Publicación para ${platform === "twitter" ? "X (Twitter)" : platform.toUpperCase()}:\n\n${pendingItems.map(m => `- ${m.label}`).join("\n")}\n\nPor favor, completa y marca estos elementos al final del borrador.`);
        setLocalFeedback("⚠️ Requisitos de publicación pendientes.");
        setIsPubChecklistOpen(true);
        setActiveTab("editor");
        setTimeout(() => {
          document.getElementById("publication-checklist-section")?.scrollIntoView({ behavior: "smooth" });
        }, 100);
        return;
      }
    }

    const currentFramework = frameworks.find(f => f.id === frameworkId);

    onSaveItem({
      ...activeItem,
      id: activeItem?.id || createUniqueId("content"),
      title,
      idea,
      platform,
      format,
      tone,
      framework: currentFramework ? currentFramework.name : "Automático",
      date: selectedDate,
      time: scheduledTime,
      status,
      body,
      imagePrompt,
      imageBytes: imageUrl,
      tips,
      titleOptions,
      reachEstimate: reachEstimate === "" ? undefined : Number(reachEstimate),
      likesEstimate: likesEstimate === "" ? undefined : Number(likesEstimate),
      sharesEstimate: sharesEstimate === "" ? undefined : Number(sharesEstimate),
      assignedTo: assignedTo || undefined,
      comments: comments,
      channelId: channelId || undefined,
      tags: currentTags,
      publicationChecklist: publicationChecklist
    });

    // Close the creation modal on successful manual save
    onClose();
  };

  const handleAnalyzeTone = async (textToAnalyze?: string) => {
    const text = textToAnalyze !== undefined ? textToAnalyze : body;
    if (!text || !text.trim()) {
      setToneAnalysis(null);
      return;
    }

    setIsAnalyzingTone(true);
    setToneAnalysisError(null);
    try {
      const response = await apiFetch("/api/analyze-tone", {
        method: "POST",
        body: JSON.stringify({ text }),
      });
      if (!response.ok) {
        throw new Error("No se pudo conectar con el servicio de análisis de tono.");
      }
      const data = await response.json();
      setToneAnalysis(data);
    } catch (err: any) {
      setToneAnalysisError(err.message || "Error al analizar el tono.");
    } finally {
      setIsAnalyzingTone(false);
    }
  };

  const handleAnalyzeKeywords = async (textToAnalyze?: string, titleToAnalyze?: string) => {
    const text = textToAnalyze !== undefined ? textToAnalyze : body;
    const currentTitle = titleToAnalyze !== undefined ? titleToAnalyze : title;
    
    if ((!text || !text.trim()) && (!currentTitle || !currentTitle.trim())) {
      setSeoKeywordsAnalysis(null);
      return;
    }

    setIsAnalyzingKeywords(true);
    setKeywordsAnalysisError(null);
    try {
      const response = await apiFetch("/api/analyze-keywords", {
        method: "POST",
        body: JSON.stringify({ text, title: currentTitle }),
      });
      if (!response.ok) {
        throw new Error("No se pudo conectar con el servicio de análisis de SEO.");
      }
      const data = await response.json();
      setSeoKeywordsAnalysis(data);
    } catch (err: any) {
      setKeywordsAnalysisError(err.message || "Error al analizar palabras clave.");
    } finally {
      setIsAnalyzingKeywords(false);
    }
  };

  // Debounce tone & keywords analysis when the body or title changes (Real-time title + body keyword scannability)
  useEffect(() => {
    const combinedText = [title, body].filter(Boolean).join("\n\n");
    if (!combinedText || !combinedText.trim()) {
      setToneAnalysis(null);
      setSeoKeywordsAnalysis(null);
      return;
    }
    const timer = setTimeout(() => {
      handleAnalyzeTone(body);
      handleAnalyzeKeywords(body, title);
    }, 1805); // 1.8 seconds of typeless inactivity
    return () => clearTimeout(timer);
  }, [body, title]);

  const handleTransformContent = async () => {
    if (!body || !body.trim()) return;
    setIsTransforming(true);
    setTransformError("");

    try {
      const response = await apiFetch("/api/transform-content", {
        method: "POST",
        body: JSON.stringify({
          currentBody: body,
          currentTitle: title,
          targetPlatform: transformPlatform,
          targetFormat: transformFormat,
          tone: tone
        })
      });

      if (!response.ok) {
        throw new Error("No se pudo conectar con el servicio de transformación.");
      }

      const data = await response.json();
      
      if (data.body) {
        setBody(data.body);
      }
      if (data.titleOptions && data.titleOptions.length > 0) {
        setTitleOptions(data.titleOptions);
        setTitle(data.titleOptions[0]);
      }
      if (data.tips) {
        setTips(data.tips);
      }

      setPlatform(transformPlatform);
      setFormat(transformFormat as Format);

      const targetPlatformName = platforms.find(p => p.id === transformPlatform)?.name || transformPlatform;
      setLocalFeedback(`✓ ¡Borrador adaptado exitosamente al canal ${targetPlatformName}!`);
    } catch (err: any) {
      console.error("Error transforming content:", err);
      setTransformError(err.message || "Error desconocido al transformar el contenido.");
    } finally {
      setIsTransforming(false);
    }
  };

  const handleCopyText = () => {
    navigator.clipboard.writeText(body);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const charCount = body.length;
  const wordCount = body.trim() === "" ? 0 : body.trim().split(/\s+/).length;
  const selectedPlatformConfig = platforms.find(p => p.id === platform);

  // Quality Checklist Validation Helper
  const autoHasCta = /(http|https|www|clic|click|enlace|link|registro|comenta|comentario|compra|descarga|suscr|visita|lee|comunidad|sigue|retweet|rt|hilo|cta|adquiere)/i.test(body);
  const ctaPassed = autoHasCta || manualCtaPassed;
  const visualPassed = !!imageUrl || manualVisualPassed;

  let charCheckPassed = true;
  let charCheckDetails = "";
  if (platform === 'twitter') {
    if (format === 'thread') {
      const paragraphs = body.split(/\n\s*\n/).filter(p => p.trim());
      const invalidParagraphs = paragraphs.filter(p => p.length > 280);
      charCheckPassed = paragraphs.length > 0 && invalidParagraphs.length === 0;
      charCheckDetails = charCheckPassed 
        ? `Por párrafos: Cada una de las ${paragraphs.length} partes tiene menos de 280 caracteres.` 
        : `Límite superado: Algunos tweets del hilo superan el límite de 280 caracteres.`;
    } else {
      charCheckPassed = body.length > 0 && body.length <= 280;
      charCheckDetails = `${body.length}/280 caracteres.`;
    }
  } else if (platform === 'linkedin') {
    charCheckPassed = body.length > 0 && body.length <= 3000;
    charCheckDetails = `${body.length}/3000 caracteres.`;
  } else if (platform === 'tiktok' || platform === 'youtube') {
    charCheckPassed = body.length > 0 && body.length <= 2200;
    charCheckDetails = `${body.length}/2200 caracteres.`;
  } else {
    charCheckPassed = body.length > 0 && body.length <= 15000;
    charCheckDetails = `${body.length}/15000 caracteres.`;
  }

  // Calculate overall completeness
  const passedCount = (ctaPassed ? 1 : 0) + (visualPassed ? 1 : 0) + (charCheckPassed ? 1 : 0);
  const totalItemCount = 3;

  const handleStatusChange = (newStatus: ContentItem["status"]) => {
    if (newStatus === "scheduled") {
      const isOk = ctaPassed && visualPassed && charCheckPassed;
      if (!isOk) {
        let missing = [];
        if (!ctaPassed) missing.push("Llamado a la Acción (CTA)");
        if (!visualPassed) missing.push("Recurso visual/Imagen");
        if (!charCheckPassed) missing.push("Cumplir límite de caracteres de la plataforma");
        
        alert(`⚠️ No puedes cambiar el estado a "Programado" because no cumples el Checklist de Calidad:\n\n${missing.map(m => `- ${m}`).join("\n")}\n\nRevisa los detalles al final de la pestaña Escritorio y Borrador.`);
        setLocalFeedback("⚠️ No cumple con el Checklist de Calidad.");
        setIsChecklistCollapsibleOpen(true);
        setActiveTab("editor");
        return;
      }
    }

    if (newStatus === "published") {
      const items = PLATFORM_CHECKLISTS[platform] || [];
      const pendingItems = items.filter(item => !publicationChecklist[item.id]);
      if (pendingItems.length > 0) {
        alert(`⚠️ No puedes cambiar el estado a "Publicado" porque quedan elementos pendientes en el Checklist de Publicación para ${platform === "twitter" ? "X (Twitter)" : platform.toUpperCase()}:\n\n${pendingItems.map(m => `- ${m.label}`).join("\n")}\n\nPor favor, completa y marca estos elementos al final del borrador antes de cambiar el estado.`);
        setLocalFeedback("⚠️ Requisitos de publicación pendientes.");
        setIsPubChecklistOpen(true);
        setActiveTab("editor");
        setTimeout(() => {
          document.getElementById("publication-checklist-section")?.scrollIntoView({ behavior: "smooth" });
        }, 100);
        return;
      }
    }

    setStatus(newStatus);
  };

  return (
    <div id="content-creator-panel" className="bg-zinc-50 rounded-3xl border border-zinc-200 shadow-lg overflow-hidden flex flex-col h-full min-h-[300px] sm:min-h-[500px]">
      
      {/* Drawer Header */}
      <div className="bg-white px-6 py-5 border-b border-zinc-100 flex items-center justify-between">
        <div>
          <span className="text-[10px] font-extrabold font-mono text-zinc-400 uppercase tracking-wider block mb-0.5">
            {activeItem ? "📝 MODO EDICIÓN DE PLAN" : "✨ NUEVA PLANIFICACIÓN AI"}
          </span>
          <h3 className="text-base font-bold text-zinc-900 flex items-center gap-2 flex-wrap">
            <PenTool size={16} className="text-indigo-600" />
            <span>{selectedDate ? `Plan para: ${selectedDate}` : "Selecciona una fecha"}</span>
            <label className="inline-flex items-center gap-1 text-[11px] font-mono font-bold text-zinc-600 bg-zinc-50 border border-zinc-200 rounded-lg px-2 py-0.5 ml-1">
              <Clock size={12} className="text-indigo-500" />
              <input
                type="time"
                value={scheduledTime}
                onChange={(e) => setScheduledTime(e.target.value || "10:00")}
                className="bg-transparent text-zinc-800 focus:outline-none cursor-pointer"
                title="Hora programada para auto-publicación"
              />
            </label>
          </h3>
        </div>
        <div className="flex items-center gap-2 pr-10"> {/* Espacio reservado para evitar solapar con la X del overlay */}
          {activeItem && (
            <button
              id="action-delete"
              onClick={() => onDeleteItem(activeItem.id)}
              className="p-2 hover:bg-rose-50 hover:text-rose-600 rounded-xl transition text-zinc-400 cursor-pointer flex items-center justify-center border border-zinc-105"
              title="Borrar este plan del calendario"
            >
              <Trash size={15} />
            </button>
          )}
        </div>
      </div>

      {/* TÍTULO IDENTIFICADOR GLOBAL */}
      <div className="bg-white px-6 py-4 border-b border-zinc-150 flex flex-col gap-2 shrink-0">
        <label className="text-[10px] font-black font-mono text-zinc-500 uppercase tracking-wider flex items-center gap-1.5 select-none">
          <span className="h-2 w-2 rounded-full bg-indigo-600 animate-pulse shrink-0" />
          📌 Título Identificador del Post (Obligatorio para guardar)
        </label>
        <input
          id="global-post-title-input"
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Escribe un título descriptivo para la agenda (Ej: Lanzamiento de items Habbo)"
          className="w-full bg-zinc-50/40 hover:bg-zinc-50 border border-zinc-250 hover:border-zinc-300 rounded-xl px-4 py-3 text-xs font-bold text-zinc-900 focus:outline-none focus:ring-2 focus:ring-indigo-100 focus:border-indigo-500 focus:bg-white transition duration-150"
        />
      </div>

      {/* Tabs Menu */}
      <div className="flex bg-zinc-50 border-b border-zinc-100 px-2 sm:px-4 gap-0.5 sm:gap-1 overflow-x-auto scrollbar-none select-none flex-nowrap sm:flex-wrap">
        <button
          onClick={() => setActiveTab("compose")}
          className={`px-2.5 py-2.5 sm:px-3 sm:py-3 text-[11px] sm:text-xs font-bold font-sans transition-all flex items-center gap-1 sm:gap-1.5 border-b-2 cursor-pointer shrink-0 ${
            activeTab === "compose"
              ? "border-indigo-600 text-indigo-750 font-extrabold"
              : "border-transparent text-zinc-500 hover:text-zinc-800"
          }`}
        >
          <Sparkles size={13} className={activeTab === "compose" ? "text-indigo-600 animate-pulse" : ""} />
          <span className="hidden sm:inline">1. Generador AI</span>
          <span className="inline sm:hidden">1. AI</span>
        </button>
        <button
          onClick={() => setActiveTab("editor")}
          className={`px-2.5 py-2.5 sm:px-3 sm:py-3 text-[11px] sm:text-xs font-bold font-sans transition-all flex items-center gap-1 sm:gap-1.5 border-b-2 cursor-pointer shrink-0 ${
            activeTab === "editor"
              ? "border-indigo-600 text-indigo-750 font-extrabold"
              : "border-transparent text-zinc-500 hover:text-zinc-800"
          }`}
        >
          <FileText size={13} className={activeTab === "editor" ? "text-indigo-600" : ""} />
          <span className="hidden sm:inline">2. Escritorio y Borrador</span>
          <span className="inline sm:hidden">2. Borrador</span>
        </button>
        <button
          onClick={() => setActiveTab("tips")}
          className={`px-2.5 py-2.5 sm:px-3 sm:py-3 text-[11px] sm:text-xs font-bold font-sans transition-all flex items-center gap-1 sm:gap-1.5 border-b-2 cursor-pointer shrink-0 ${
            activeTab === "tips"
              ? "border-indigo-600 text-indigo-750 font-extrabold"
              : "border-transparent text-zinc-500 hover:text-zinc-800"
          }`}
        >
          <Lightbulb size={13} className={activeTab === "tips" ? "text-amber-500" : ""} />
          <span className="hidden sm:inline">3. Consejos de Canal ({tips.length})</span>
          <span className="inline sm:hidden">3. Consejos ({tips.length})</span>
        </button>
        <button
          onClick={() => {
            if (!activeItem) {
              alert("Primero debes guardar esta idea en la agenda para registrar comentarios.");
              return;
            }
            setActiveTab("comments");
          }}
          className={`px-2.5 py-2.5 sm:px-3 sm:py-3 text-[11px] sm:text-xs font-bold font-sans transition-all flex items-center gap-1 sm:gap-1.5 border-b-2 cursor-pointer shrink-0 ${
            activeTab === "comments"
              ? "border-indigo-600 text-indigo-750 font-extrabold"
              : "border-transparent text-zinc-500 hover:text-zinc-800"
          }`}
        >
          <MessageSquare size={13} className={activeTab === "comments" ? "text-indigo-500" : ""} />
          <span className="hidden sm:inline">4. Comentarios ({comments.length})</span>
          <span className="inline sm:hidden">4. Chat ({comments.length})</span>
        </button>
        <button
          id="tab-btn-versions"
          onClick={() => {
            if (!activeItem) {
              alert("Primero debes guardar esta idea en la agenda para poder registrar y ver su historial de versiones.");
              return;
            }
            setActiveTab("versions");
          }}
          className={`px-2.5 py-2.5 sm:px-3 sm:py-3 text-[11px] sm:text-xs font-bold font-sans transition-all flex items-center gap-1 sm:gap-1.5 border-b-2 cursor-pointer shrink-0 ${
            activeTab === "versions"
              ? "border-indigo-600 text-indigo-750 font-extrabold"
              : "border-transparent text-zinc-500 hover:text-zinc-800"
          }`}
        >
          <History size={13} className={activeTab === "versions" ? "text-indigo-600 animate-pulse" : ""} />
          <span className="hidden sm:inline">5. Historial ({versionsList.length})</span>
          <span className="inline sm:hidden">5. Historial ({versionsList.length})</span>
        </button>
      </div>

      {/* Dynamic Content Views */}
      <div className="flex-1 overflow-y-auto p-6 flex flex-col gap-6">

        {/* VIEW 1: COMPOSE CONFIGURATOR */}
        {activeTab === "compose" && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start w-full">
            {/* Left Column: Core Idea & Generation Trigger */}
            <div className="lg:col-span-7 flex flex-col gap-5 w-full">
              {generationError && (
                <div className="bg-red-50 text-red-800 p-4 rounded-xl border border-red-150 flex items-start gap-2.5 text-xs">
                  <AlertCircle size={16} className="text-red-500 shrink-0 mt-0.5" />
                  <div>
                    <span className="font-bold block">Error de Generación:</span>
                    <p className="mt-0.5">{generationError}</p>
                  </div>
                </div>
              )}

              {/* Core Idea input */}
              <div className="bg-white p-5 rounded-2xl border border-zinc-200 shadow-3xs">
                <div className="flex justify-between items-center mb-2.5">
                  <label className="text-xs font-black font-mono text-zinc-500 uppercase tracking-wide flex items-center gap-1.5">
                    <Sparkles size={13} className="text-indigo-650 animate-pulse" />
                    Idea Central de tu Publicación o Guion
                  </label>
                  <div className="flex items-center gap-1">
                    <span className="text-[10px] text-zinc-400 font-mono">¿No tienes ideas?</span>
                    <button
                      onClick={() => {
                        const idx = Math.floor(Math.random() * presetIdeas.length);
                        setIdea(presetIdeas[idx]);
                      }}
                      type="button"
                      className="text-[10px] text-indigo-600 hover:text-indigo-700 hover:underline flex items-center gap-0.5 cursor-pointer font-bold font-sans"
                    >
                      <Lightbulb size={11} className="text-indigo-550" /> Inspirarme
                    </button>
                  </div>
                </div>
                <textarea
                  value={idea}
                  onChange={(e) => setIdea(e.target.value)}
                  rows={5}
                  placeholder={selectedPlatformConfig?.placeholderIdea || "Escribe el tema básico, el ángulo de valor de tu negocio o las líneas generales que deseas abarcar..."}
                  className="w-full bg-zinc-50/40 border border-zinc-200/80 rounded-2xl p-4 text-xs sm:text-sm text-zinc-805 placeholder-zinc-400/80 focus:outline-none focus:ring-2 focus:ring-indigo-100 focus:border-indigo-500 shadow-inner transition leading-relaxed resize-y min-h-[120px]"
                />
              </div>

              {/* Advanced instructions */}
              <div className="bg-white p-5 rounded-2xl border border-zinc-200 shadow-3xs">
                <label className="text-xs font-black font-mono text-zinc-500 uppercase tracking-wide block mb-2">
                  ✍️ Consignas Adicionales de Estilo
                </label>
                <input
                  type="text"
                  value={customInstructions}
                  onChange={(e) => setCustomInstructions(e.target.value)}
                  placeholder="Ej: usa un final interactivo, sin hashtags molestos, utiliza diálogos..."
                  className="w-full bg-zinc-50/40 border border-zinc-200/80 rounded-xl px-4 py-3 text-xs text-zinc-700 placeholder-zinc-400 focus:outline-none focus:ring-2 focus:ring-indigo-100 focus:border-indigo-500 transition"
                />
              </div>

              {/* Big Trigger Generation Button */}
              <button
                onClick={handleGenerateDraft}
                disabled={isGenerating || !idea.trim()}
                className={`w-full py-4 px-5 rounded-2xl font-bold text-xs sm:text-sm text-center cursor-pointer transition-all flex items-center justify-center gap-2 border select-none ${
                  isGenerating 
                    ? "bg-zinc-150 text-zinc-400 border-zinc-200 cursor-not-allowed" 
                    : "bg-indigo-600 hover:bg-indigo-700 text-white border-indigo-700 shadow-md hover:shadow-lg active:scale-[0.98]"
                }`}
              >
                {isGenerating ? (
                  <>
                    <RefreshCw className="animate-spin text-white" size={16} />
                    Coreografiando estructuras y redactando con Gemini AI...
                  </>
                ) : (
                  <>
                    <Sparkles size={16} className="text-indigo-200 animate-pulse" />
                    <span>Redactar Borrador con AI ✨</span>
                  </>
                )}
              </button>
            </div>

            {/* Right Column: Style, Templates, and Marketing Settings */}
            <div className="lg:col-span-5 flex flex-col gap-5 w-full">
              {/* Marketing Settings Section */}
              <div className="bg-white p-5 rounded-2xl border border-zinc-200 shadow-3xs flex flex-col gap-4">
                {/* Platform Selection */}
                <div>
                  <label className="text-xs font-black font-mono text-zinc-500 uppercase tracking-wide block mb-2">
                    ¿En qué canal publicarás?
                  </label>
                  <div className="grid grid-cols-2 gap-1.5">
                    {platforms.map((p) => {
                      const isSel = p.id === platform;
                      return (
                        <button
                          key={p.id}
                          onClick={() => setPlatform(p.id)}
                          className={`p-2.5 rounded-xl border transition-all text-xs font-bold text-center cursor-pointer flex items-center justify-center gap-1.5 select-none ${
                            isSel
                              ? "border-indigo-600 bg-indigo-50 text-indigo-700 shadow-2xs font-extrabold"
                              : "border-zinc-200 bg-white text-zinc-600 hover:bg-zinc-50"
                          }`}
                        >
                          <span className="capitalize">{p.name}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Content format & Tone voice */}
                <div className="flex flex-col gap-3">
                  <div>
                    <label className="text-xs font-black font-mono text-zinc-500 uppercase tracking-wide block mb-1">
                      Estilo / Formato del Post
                    </label>
                    <select
                      value={format}
                      onChange={(e) => setFormat(e.target.value as Format)}
                      className="w-full bg-white border border-zinc-200 rounded-xl px-3 py-2 text-xs text-zinc-700 focus:outline-none focus:ring-1 focus:ring-indigo-600 cursor-pointer"
                    >
                      {selectedPlatformConfig?.formats.map((f) => (
                        <option key={f.id} value={f.id}>
                          {f.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="text-xs font-black font-mono text-zinc-500 uppercase tracking-wide block mb-1">
                      Tono o Ángulo Narrativo
                    </label>
                    <select
                      value={tone}
                      onChange={(e) => setTone(e.target.value)}
                      className="w-full bg-white border border-zinc-200 rounded-xl px-3 py-2 text-xs text-zinc-700 focus:outline-none focus:ring-1 focus:ring-indigo-600 cursor-pointer"
                    >
                      <option value="Educativo y Práctico">Educativo y Práctico</option>
                      <option value="Humorístico / Meme-able">Humorístico / Irónico</option>
                      <option value="Storytelling Inspiracional">Storytelling de lucha</option>
                      <option value="Polémico y disruptivo">Polémico / Desafiante</option>
                      <option value="Corporativo / Profesional">Profesional / Analítico</option>
                      <option value="Gema: Guionista Experto en Scripts">💎 Gema: Guionista Experto en Scripts</option>
                      <option value="Gema: Experto en Hilos (Thread Master)">💎 Gema: Experto en Hilos (Thread Master)</option>
                      <option value="Gema: Redactor de Artículos SEO (Deep Essay)">💎 Gema: Redactor de Artículos SEO (Deep Essay)</option>
                      <option value="Gema: Director de Streams & Show en Vivo">💎 Gema: Director de Streams & Show en Vivo</option>
                      <option value="Gema: Director de Prompting y Video con IA">💎 Gema: Director de Prompting y Video con IA</option>
                    </select>

                    {tone.startsWith("Gema:") && (
                      <div className="mt-2.5 p-2.5 rounded-xl bg-indigo-50/50 border border-indigo-100 text-indigo-950 text-[10px] leading-relaxed flex items-start gap-1 w-full animate-in fade-in duration-200">
                        <Sparkles size={11} className="text-indigo-650 shrink-0 mt-0.5 animate-pulse" />
                        <div>
                          <span className="font-extrabold text-indigo-900 block font-mono uppercase text-[7.5px] tracking-wider mb-0.5">Gema Experta Conectada</span>
                          {tone.includes("Scripts") ? (
                            <span><strong>Guionista Experto:</strong> Optimizado para estructuras de video de alta retención con marcas de dirección, indicaciones visuales y ganchos dinámicos de retención.</span>
                          ) : tone.includes("Hilos") ? (
                            <span><strong>Experto en Hilos:</strong> Especializado en generar hilos compactos numerados con ganchos de extrema curiosidad y llamadas interactivas al final para viralizar en X.</span>
                          ) : tone.includes("SEO") ? (
                            <span><strong>Redactor de Artículos SEO:</strong> Estructuras optimizadas de nivel académico con tablas de datos estructurados, jerarquía de encabezados legible y gran valor práctico.</span>
                          ) : tone.includes("Streams") ? (
                            <span><strong>Director de Streams:</strong> Creación de agendas dinámicas y escaletas pautadas indicando interacciones de chat en vivo y recordatorios visuales continuos.</span>
                          ) : tone.includes("Prompting") ? (
                            <span><strong>Director de Prompts con IA:</strong> Transforma ideas en tomas cinemáticas organizadas por duración con prompts en inglés listos para copiar en Sora o Runway.</span>
                          ) : null}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Copywriting marketing frameworks */}
              <div className="bg-white p-5 rounded-2xl border border-zinc-200 shadow-3xs">
                <label className="text-xs font-black font-mono text-zinc-500 uppercase tracking-wide block mb-2.5">
                  Fórmula de Copywriting Estructurada
                </label>
                <div className="flex flex-col gap-2">
                  {frameworks.map((f) => {
                    const isSelected = f.id === frameworkId;
                    return (
                      <div
                        key={f.id}
                        onClick={() => setFrameworkId(f.id)}
                        className={`p-2.5 rounded-xl border text-left cursor-pointer transition-all ${
                          isSelected
                            ? "border-indigo-600 bg-indigo-50/20 shadow-2xs"
                            : "border-zinc-200 bg-white hover:border-zinc-250"
                        }`}
                      >
                        <div className="flex items-center gap-1.5 mb-1 justify-between">
                          <span className="text-[11px] font-extrabold text-zinc-800 leading-none">{f.name}</span>
                          {isSelected && <span className="text-[9px] uppercase font-mono bg-indigo-150 text-indigo-700 px-1.5 py-0.5 rounded-md font-bold">Activo</span>}
                        </div>
                        <p className="text-[9.5px] text-zinc-550 leading-snug">{f.description}</p>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* AI templates assistant */}
              <div className="bg-white p-5 rounded-2xl border border-zinc-200 shadow-3xs">
                <div className="flex justify-between items-center mb-1.5 border-b border-zinc-100 pb-1.5">
                  <span className="text-[10px] font-black font-mono text-zinc-500 uppercase tracking-widest flex items-center gap-1">
                    <Sparkles size={11} className="text-indigo-650 animate-pulse" />
                    🪄 Plantillas Técnicas Rápidas
                  </span>
                </div>
                
                <div className="grid grid-cols-1 gap-1.5 max-h-[160px] overflow-y-auto pr-1">
                  {[
                    {
                      title: "🎬 TikTok / Short / Reel",
                      platform: "tiktok",
                      format: "script",
                      tone: "Educativo y Práctico",
                      framework: "aida",
                      idea: "3 secretos técnicos que te harán programar 10 veces más rápido",
                      instructions: "Escribe ganchos iniciales y acotaciones para secuencias visuales de 15 segundos entre corchetes []"
                    },
                    {
                      title: "📽️ YouTube Educativo",
                      platform: "youtube",
                      format: "script",
                      tone: "Educativo y Práctico",
                      framework: "pas",
                      idea: "Por qué SQL contra NoSQL sigue siendo la batalla definitiva del software en 2026",
                      instructions: "Divide detalladamente en Gancho de Entrada, Explicación Teórica, Práctica y llamados de suscripción"
                    },
                    {
                      title: "🧵 Hilo para Twitter / X",
                      platform: "twitter",
                      format: "thread",
                      tone: "Educativo y Práctico",
                      framework: "aida",
                      idea: "Cómo funciona realmente el Event Loop en Node.js de forma ultra simple",
                      instructions: "Genera de 4 a 5 tweets numerados. Usa emojis y viñetas para que sea visualmente estimulante"
                    },
                    {
                      title: "💼 LinkedIn Storytelling",
                      platform: "linkedin",
                      format: "post",
                      tone: "Storytelling Inspiracional",
                      framework: "hook_story_offer",
                      idea: "Cómo un error de ortografía en una variable tiró la producción de una fintech",
                      instructions: "Crea una introducción atrapante, cuenta la historia con gracia técnica y brinda una lección de madurez para el equipo"
                    },
                    {
                      title: "📝 Artículo de Blog SEO",
                      platform: "blog",
                      format: "article",
                      tone: "Corporativo / Profesional",
                      framework: "before_after_bridge",
                      idea: "La importancia del Clean Code y las pruebas unitarias automatizadas",
                      instructions: "Escribe un borrador de calidad editorial estructurado con encabezados H2 y viñetas informativas"
                    },
                    {
                      title: "🔥 Post de Lanzamiento Crítico",
                      platform: "linkedin",
                      format: "post",
                      tone: "Polémico y disruptivo",
                      framework: "aida",
                      idea: "Lanzamiento oficial de nuestra suite de automatización con Inteligencia Artificial",
                      instructions: "Genera gran expectativa, resalta el ahorro de tiempo y finaliza con un potente llamado interactivo"
                    }
                  ].map((tpl, tIdx) => (
                    <button
                      key={tIdx}
                      type="button"
                      onClick={() => {
                        setPlatform(tpl.platform as Platform);
                        setFormat(tpl.format as Format);
                        setTone(tpl.tone);
                        setFrameworkId(tpl.framework);
                        setIdea(tpl.idea);
                        setCustomInstructions(tpl.instructions);
                        setLocalFeedback("✅ ¡Plantilla Cargada!");
                      }}
                      className="flex flex-col text-left p-2 rounded-lg bg-zinc-50 border border-zinc-200 hover:border-indigo-400 hover:shadow-2xs transition duration-150 cursor-pointer w-full group select-none"
                    >
                      <span className="text-[10px] font-bold text-zinc-700 group-hover:text-indigo-600 transition">
                        {tpl.title}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* VIEW 2: EDITOR & CANVAS */}
        {activeTab === "editor" && (
          <div className="flex flex-col gap-5 w-full">
            
            {/* Context Workspace Actions Bar */}
            <div className="flex flex-wrap items-center justify-between gap-3 bg-zinc-100/90 p-3.5 rounded-2xl border border-zinc-200 shadow-3xs">
              <div className="flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-indigo-650 animate-pulse" />
                <span className="text-xs font-black tracking-tight text-zinc-800 font-sans uppercase">
                  Escritorio de Copywriting AI
                </span>
                <span className="hidden md:inline-block text-[10px] text-zinc-500 font-mono">
                  Diseño de alto rendimiento y asistencia inteligente
                </span>
              </div>
              
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setIsFocusedWritingMode(!isFocusedWritingMode);
                    setLocalFeedback(isFocusedWritingMode ? "Vista de monitor dividida" : "Modo Enfoque completo activo 🧘");
                  }}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer border select-none ${
                    isFocusedWritingMode 
                      ? "bg-indigo-600 hover:bg-indigo-700 text-white border-indigo-700 shadow-sm" 
                      : "bg-white hover:bg-zinc-150 text-zinc-700 border-zinc-200"
                  }`}
                  title="Cambia a pantalla completa para escribir sin distracciones"
                >
                  {isFocusedWritingMode ? "📄 Mostrar Vista Previa" : "🧘 Modo Enfoque Ampliado"}
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Left Column: Focused Notepad & Copywriting Controls */}
              <div className={`${isFocusedWritingMode ? "lg:col-span-12 max-w-4xl mx-auto w-full" : "lg:col-span-7"} flex flex-col gap-6`}>

            {/* Quick Title Selection or customization */}
            {titleOptions.length > 0 && (
              <div className="bg-indigo-50/40 p-4 rounded-2xl border border-indigo-100">
                <span className="text-[10px] font-bold font-mono text-indigo-700 block mb-2 uppercase tracking-wide">
                  💡 Ganchos de Título Sugeridos por la IA:
                </span>
                <div className="flex flex-col gap-1.5">
                  {titleOptions.map((opt, oIdx) => (
                    <button
                      key={oIdx}
                      onClick={() => setTitle(opt)}
                      className={`text-xs text-left p-2.5 rounded-xl border transition-all ${
                        title === opt
                          ? "bg-indigo-600 text-white border-indigo-700 font-medium"
                          : "bg-white text-zinc-700 hover:bg-indigo-50/60 border-zinc-150"
                      }`}
                    >
                      {opt}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Edit Title field */}
            <div>
              <label className="text-xs font-bold font-mono text-zinc-500 uppercase tracking-wide block mb-1">
                Título del Post en Calendario
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Nombre clave para tu agenda del mes"
                className="w-full bg-white border border-zinc-200 rounded-xl px-4 py-3 text-xs font-bold text-zinc-800 focus:outline-none focus:ring-1 focus:ring-indigo-600"
              />
            </div>

            {/* 🔄 Dynamic Format Transformer Component */}
            <div className="bg-zinc-50 border border-zinc-200 p-4 rounded-2xl flex flex-col gap-3 shadow-3xs">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  <span className="p-1.5 bg-indigo-100 text-indigo-700 rounded-lg">
                    <RefreshCw size={14} className={isTransforming ? "animate-spin" : ""} />
                  </span>
                  <div>
                    <h4 className="text-xs font-bold text-zinc-800 font-sans flex items-center gap-1">
                      Adaptador de Formatos / Canales con IA
                    </h4>
                    <p className="text-[10px] text-zinc-500">
                      Transforma instantáneamente el borrador actual a otra red social adaptando estilo y longitud con Gemini
                    </p>
                  </div>
                </div>
                <span className="text-[9px] font-black uppercase tracking-wider font-mono bg-indigo-50 text-indigo-600 px-2 py-0.5 rounded border border-indigo-150">
                  Gemini API
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {/* Destination Platform */}
                <div>
                  <label className="text-[10px] font-bold font-mono text-zinc-500 uppercase tracking-wide block mb-1">
                    Plataforma Destino
                  </label>
                  <select
                    value={transformPlatform}
                    onChange={(e) => {
                      const newPlat = e.target.value as Platform;
                      setTransformPlatform(newPlat);
                      // Auto-select first available format of next channel
                      const config = platforms.find(p => p.id === newPlat);
                      if (config && config.formats.length > 0) {
                        setTransformFormat(config.formats[0].id);
                      }
                    }}
                    className="w-full bg-white border border-zinc-200 rounded-xl px-3 py-2 text-xs text-zinc-750 focus:outline-none focus:ring-1 focus:ring-indigo-600 cursor-pointer"
                  >
                    {platforms.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Destination Format */}
                <div>
                  <label className="text-[10px] font-bold font-mono text-zinc-500 uppercase tracking-wide block mb-1">
                    Formato Destino
                    {/* Highlight transition match */}
                  </label>
                  <select
                    value={transformFormat}
                    onChange={(e) => setTransformFormat(e.target.value)}
                    className="w-full bg-white border border-zinc-200 rounded-xl px-3 py-2 text-xs text-zinc-750 focus:outline-none focus:ring-1 focus:ring-indigo-600 cursor-pointer"
                  >
                    {(platforms.find(p => p.id === transformPlatform)?.formats || []).map((f) => (
                      <option key={f.id} value={f.id}>
                        {f.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {transformError && (
                <div className="text-[11px] text-rose-600 bg-rose-50 p-2.5 rounded-xl border border-rose-100 flex items-center gap-1.5 font-medium leading-relaxed">
                  <AlertCircle size={13} className="shrink-0 text-rose-500" /> 
                  <span>{transformError}</span>
                </div>
              )}

              <button
                type="button"
                disabled={isTransforming || !body || !body.trim()}
                onClick={handleTransformContent}
                className={`w-full py-2.5 px-3.5 rounded-xl text-xs font-bold transition flex items-center justify-center gap-2 select-none cursor-pointer border ${
                  isTransforming || !body || !body.trim()
                    ? "bg-zinc-100 text-zinc-400 border-zinc-200" 
                    : "bg-indigo-600 hover:bg-indigo-705 text-white border-indigo-700 shadow-3xs hover:shadow-2xs active:scale-98"
                }`}
                title="Transforma el borrador actual al canal y formato destino"
              >
                {isTransforming ? (
                  <>
                    <RefreshCw size={13} className="animate-spin" />
                    Transformando contenido con Gemini...
                  </>
                ) : (
                  <>
                    <Sparkles size={13} />
                    Transformar a {(platforms.find(p => p.id === transformPlatform)?.name) || ""} - {(platforms.find(p => p.id === transformPlatform)?.formats.find(f => f.id === transformFormat)?.name) || ""}
                  </>
                )}
              </button>
            </div>

            {/* Main Draft Body textarea reconstituted */}
            <div className="flex flex-col gap-2">
              <div className="flex justify-between items-center">
                <label className="text-xs font-bold font-mono text-zinc-500 uppercase tracking-wide flex items-center gap-1.5">
                  <PenTool size={13} className="text-indigo-600" />
                  Lienzo de Redacción y Borrador AI
                </label>
                
                {/* Channel / Platform Quick Label */}
                <span className="text-[10px] font-bold uppercase font-mono px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-700 border border-indigo-150">
                  {platform === 'twitter' ? 'X (Twitter)' : platform} - {format}
                </span>
              </div>

              {/* Document Canvas Wrapper */}
              <div className="border border-zinc-200 focus-within:border-indigo-500 focus-within:ring-2 focus-within:ring-indigo-100 rounded-2xl bg-white shadow-3xs overflow-hidden flex flex-col transition duration-200">
                
                {/* Premium Document Canvas Header Panel */}
                <div className="bg-zinc-50/80 px-4 py-2.5 border-b border-zinc-200/80 flex items-center justify-between flex-wrap gap-2 text-xs">
                  <div className="flex items-center gap-2">
                    <div className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
                    <span className="font-extrabold text-zinc-700 font-sans tracking-tight">Hoja de Trabajo</span>
                    <span className="text-zinc-300">|</span>
                    <span className="text-[10.5px] text-zinc-500 font-medium">
                      ⏱️ {Math.max(1, Math.ceil(wordCount / 200))} min de lectura estimado
                    </span>
                  </div>
                  
                  {/* Word & Char Status Tags */}
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setShowTemplateModal(true)}
                      className="inline-flex items-center gap-1 bg-indigo-100 hover:bg-indigo-150 border border-indigo-250 text-indigo-900 font-extrabold px-2.5 py-0.5 rounded-md text-[10px] select-none cursor-pointer transition shadow-3xs hover:shadow-2xs active:scale-98"
                    >
                      <FileText size={10.5} className="text-indigo-700" />
                      <span>📋 Plantillas de Contenido</span>
                    </button>
                    <span className="text-[10px] font-mono bg-indigo-50 font-black px-2.5 py-0.5 rounded-md text-indigo-700 select-none border border-indigo-100">
                      {charCount} caracteres
                    </span>
                    <span className="text-[10px] font-mono bg-zinc-200/60 font-black px-2.5 py-0.5 rounded-md text-zinc-700 select-none border border-zinc-200">
                      {wordCount} palabras
                    </span>
                  </div>
                </div>

                {/* Textarea Area - Redesigned ultra-comfortable premium typing canvas */}
                <textarea
                  value={body}
                  onChange={(e) => setBody(e.target.value)}
                  rows={isFocusedWritingMode ? 14 : 8}
                  placeholder="Aquí se generará o podrás escribir libremente el texto del artículo, los tweets o el guion de tu video..."
                  className="w-full bg-white px-4 py-3 sm:px-6 sm:py-5.5 text-sm sm:text-[14.5px] text-zinc-800 focus:outline-none font-sans leading-relaxed resize-y min-h-[140px] sm:min-h-[300px] shadow-inner selection:bg-indigo-100"
                />

                {/* Tone and Sentiment analysis block inside the workbench */}
                <div id="ai-tone-analyser-hud" className="bg-zinc-50 border-t border-zinc-150 px-4 py-3 text-xs flex flex-col md:flex-row md:items-center justify-between gap-3 select-none">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-[10px] font-black font-mono text-zinc-400 uppercase tracking-widest flex items-center gap-1">
                      <Activity size={12} className="text-zinc-500 animate-pulse" />
                      Análisis de Sentimiento AI:
                    </span>
                    
                    {isAnalyzingTone ? (
                      <div className="flex items-center gap-1.5 text-indigo-600 content-center">
                        <RefreshCw size={11} className="animate-spin text-indigo-500" />
                        <span className="text-[11px] font-bold font-mono">Analizando tono borrador...</span>
                      </div>
                    ) : toneAnalysis ? (
                      <div className="flex items-center gap-2 flex-wrap">
                        {/* Dynamic Badge styling based on sentiment */}
                        {(() => {
                          const t = toneAnalysis.tone.toLowerCase();
                          let badgeStyle = "bg-zinc-100 text-zinc-700 border-zinc-200";
                          let labelAccent = "👤 Profesional";
                          if (t.includes("optimista")) {
                            badgeStyle = "bg-emerald-50 text-emerald-700 border-emerald-250 font-black";
                            labelAccent = "🌟 Optimista";
                          } else if (t.includes("provocativo")) {
                            badgeStyle = "bg-amber-50 text-amber-705 border-amber-250 font-black";
                            labelAccent = "🔥 Provocativo";
                          } else if (t.includes("profesional")) {
                            badgeStyle = "bg-blue-50 text-blue-700 border-blue-250 font-black";
                            labelAccent = "💼 Profesional";
                          } else if (t.includes("enérgico") || t.includes("energico")) {
                            badgeStyle = "bg-fuchsia-50 text-fuchsia-700 border-fuchsia-250 font-black";
                            labelAccent = "⚡ Enérgico";
                          } else if (t.includes("neutro")) {
                            badgeStyle = "bg-zinc-100 text-zinc-700 border-zinc-200 font-extrabold";
                            labelAccent = "⚖️ Neutro";
                          } else {
                            badgeStyle = "bg-purple-50 text-purple-700 border-purple-250 font-black";
                            labelAccent = `✨ ${toneAnalysis.tone}`;
                          }

                          return (
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className={`px-2.5 py-1 rounded-lg border text-[11px] font-extrabold flex items-center gap-1 shadow-3xs tracking-tight ${badgeStyle}`}>
                                {labelAccent}
                              </span>
                              
                              <span className="text-zinc-300">|</span>
                              
                              <span className="text-[10.5px] font-medium text-zinc-600 font-sans tracking-tight">
                                {toneAnalysis.justification}
                              </span>

                              <div className="flex items-center gap-1 font-mono text-[9px] bg-white border border-zinc-150 px-2 py-0.5 rounded-md text-zinc-500 shadow-3xs">
                                <Gauge size={10} className="text-indigo-500" />
                                <span>Confianza: <strong>{toneAnalysis.confidence}%</strong></span>
                              </div>

                              {toneAnalysis.stats && (
                                <>
                                  <span className="text-zinc-300">|</span>
                                  <div className="flex items-center gap-1.5 flex-wrap">
                                    <span className="text-[9px] text-zinc-500 font-mono bg-zinc-100 px-1.5 py-0.5 rounded">
                                      Emoción: <strong className="text-zinc-700 font-black">{toneAnalysis.stats.emotionalRange}</strong>
                                    </span>
                                    <span className="text-[9px] text-zinc-500 font-mono bg-zinc-100 px-1.5 py-0.5 rounded">
                                      Lectura: <strong className="text-zinc-700 font-black">{toneAnalysis.stats.readability}</strong>
                                    </span>
                                  </div>
                                </>
                              )}
                            </div>
                          );
                        })()}
                      </div>
                    ) : (
                      <span className="text-[11px] text-zinc-400 font-medium italic">Escribe o genera contenido para analizar el tono automáticamente.</span>
                    )}

                    {toneAnalysisError && (
                      <span className="text-[10px] text-rose-500 font-bold font-mono">
                        ⚠️ {toneAnalysisError}
                      </span>
                    )}
                  </div>

                  {/* Manual Refresh Analyst button */}
                  {body && body.trim() && (
                    <button
                      type="button"
                      onClick={() => handleAnalyzeTone(body)}
                      disabled={isAnalyzingTone}
                      className="px-2.5 py-1 bg-white hover:bg-zinc-100 border border-zinc-200 hover:border-zinc-350 rounded-lg text-[10px] font-bold text-zinc-650 hover:text-zinc-850 transition flex items-center gap-1 cursor-pointer shrink-0 ml-auto md:ml-0 active:scale-95 shadow-3xs"
                      title="Refrescar análisis de tono"
                    >
                      <RefreshCw size={9} className={isAnalyzingTone ? "animate-spin" : ""} />
                      Reanalizar
                    </button>
                  )}
                </div>

                {/* Document Canvas Footer Panel */}
                <div className="bg-zinc-50/80 px-4 py-2.5 border-t border-zinc-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs select-none">
                  
                  {/* Quick-Emoji Injection Palette */}
                  <div className="flex items-center gap-1 flex-wrap">
                    <span className="text-[10px] font-bold text-zinc-400 font-mono uppercase tracking-wide mr-1 flex items-center gap-1">
                      <Smile size={12} className="text-zinc-500" />
                      Insertar:
                    </span>
                    <div className="flex items-center gap-1 flex-wrap">
                      {[
                        { icon: "🎯", label: "CTA" },
                        { icon: "👉", label: "Link" },
                        { icon: "🔥", label: "Tips" },
                        { icon: "🚀", label: "Lanzar" },
                        { icon: "💡", label: "Idea" }
                      ].map((emojiObj) => (
                        <button
                          key={emojiObj.icon}
                          type="button"
                          onClick={() => setBody(prev => prev + (prev === "" || prev.endsWith(" ") ? "" : " ") + emojiObj.icon + " ")}
                          className="px-2 py-1 bg-white hover:bg-zinc-100 hover:border-zinc-300 border border-zinc-200 rounded-lg text-[10.5px] font-bold text-zinc-700 font-sans transition flex items-center gap-0.5 cursor-pointer active:scale-95"
                          title={`Insertar emoji ${emojiObj.label}`}
                        >
                          <span>{emojiObj.icon}</span>
                          <span className="opacity-60 text-[9px] uppercase tracking-tight">{emojiObj.label}</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Practical Utility Actions inside Editor Frame */}
                  <div className="flex items-center gap-2 self-end sm:self-auto shrink-0 font-sans font-bold">
                    
                    {/* Copy Button */}
                    <button
                      type="button"
                      onClick={handleCopyText}
                      className={`px-3 py-1.5 rounded-lg text-[10.5px] font-bold transition-all flex items-center gap-1.5 cursor-pointer border ${
                        copied
                          ? "bg-emerald-50 border-emerald-300 text-emerald-700 px-3"
                          : "bg-white hover:bg-zinc-100 border-zinc-200 text-zinc-700 shadow-3xs"
                      }`}
                    >
                      {copied ? <Check size={12} className="text-emerald-600 animate-bounce" /> : <Copy size={12} />}
                      {copied ? "¡Copiado! 🎉" : "Copiar Texto"}
                    </button>

                    {/* Clear Button */}
                    <button
                      type="button"
                      onClick={() => {
                        if (body && confirm("¿Estás seguro de que deseas limpiar todo el texto del lienzo?")) {
                          setBody("");
                        }
                      }}
                      className="px-2.5 py-1.5 bg-white hover:bg-rose-50 hover:border-rose-250 border border-zinc-200 rounded-lg text-[10.5px] text-zinc-500 hover:text-rose-600 transition flex items-center gap-1 cursor-pointer"
                      title="Limpiar borrador"
                    >
                      <Trash size={12} />
                      Vaciar
                    </button>
                    
                  </div>

                </div>
              </div>

              {/* Informative advice */}
              <p className="text-[10.5px] text-zinc-400 leading-relaxed font-medium italic flex items-center gap-1">
                💬 <span className="font-bold text-zinc-500">Optimización de Canal:</span>
                {platform === 'twitter' 
                  ? "Cada párrafo representa un tweet individual en tu hilo secuencial (hasta 280 caracteres)."
                  : "Organiza tu post con espaciados amplios y bullet points para mejorar significativamente el engagement."
                }
              </p>
            </div>

            {/* COLLAPSIBLE QUALITY CHECKLIST SECTION */}
            <div className="border border-zinc-200 rounded-2xl bg-white shadow-xs overflow-hidden">
              <button
                type="button"
                onClick={() => setIsChecklistCollapsibleOpen(!isChecklistCollapsibleOpen)}
                className="w-full flex items-center justify-between p-4 bg-zinc-50 hover:bg-zinc-100 transition text-left cursor-pointer"
              >
                <div className="flex items-center gap-2">
                  <CheckSquare size={16} className={passedCount === totalItemCount ? "text-emerald-600" : "text-indigo-600"} />
                  <span className="text-xs font-bold font-sans text-zinc-805">Checklist de Calidad para Programar</span>
                  <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${
                    passedCount === totalItemCount 
                      ? "bg-emerald-50 text-emerald-700 border border-emerald-200" 
                      : "bg-amber-50 text-amber-700 border border-amber-200"
                  }`}>
                    {passedCount}/{totalItemCount} Completado{passedCount === totalItemCount ? " 🎉" : ""}
                  </span>
                </div>
                <div className="text-zinc-500">
                  {isChecklistCollapsibleOpen ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                </div>
              </button>

              {isChecklistCollapsibleOpen && (
                <div className="p-4 border-t border-zinc-200 flex flex-col gap-3 duration-150 text-xs text-zinc-750">
                  <p className="text-[11px] text-zinc-500 leading-relaxed font-med">
                    ⚠️ <span className="font-bold text-zinc-700">Requisito Obligatorio:</span> Para poder establecer el estado en <span className="font-bold text-indigo-700 bg-indigo-50 px-1.5 py-0.5 rounded">📅 Programado</span>, debes cumplir con todas las siguientes directrices de calidad.
                  </p>

                  <div className="flex flex-col gap-2.5 mt-1">
                    
                    {/* REQUIREMENT 1: CTA */}
                    <div className="flex items-start gap-3 p-2.5 rounded-xl border border-zinc-100 hover:bg-zinc-50/50 transition">
                      <div className="mt-0.5 flex-none">
                        {ctaPassed ? (
                          <span className="flex h-5 w-5 bg-emerald-100 text-emerald-700 rounded-full items-center justify-center font-bold text-xs select-none">✓</span>
                        ) : (
                          <span className="flex h-5 w-5 bg-zinc-100 text-zinc-400 rounded-full items-center justify-center font-bold text-xs ring-1 ring-zinc-200 select-none">!</span>
                        )}
                      </div>
                      <div className="flex-grow min-w-0">
                        <div className="flex justify-between items-center pr-1">
                          <span className="font-bold text-zinc-800">Tiene un Call to Action (CTA)</span>
                          <span className={`text-[9px] font-bold uppercase ${ctaPassed ? "text-emerald-600" : "text-zinc-405"}`}>
                            {autoHasCta ? "Auto-detectado ✨" : "Manual"}
                          </span>
                        </div>
                        <p className="text-[10px] text-zinc-500 mt-0.5">
                          El post debe motivar al usuario a hacer una acción (ej: 'clic en el enlace', 'comenta', 'síguenos').
                        </p>
                        
                        {!autoHasCta && (
                          <label className="flex items-center gap-1.5 mt-2 cursor-pointer select-none">
                            <input
                              type="checkbox"
                              checked={manualCtaPassed}
                              onChange={(e) => setManualCtaPassed(e.target.checked)}
                              className="rounded border-zinc-300 text-indigo-600 focus:ring-indigo-500 h-3.5 w-3.5"
                            />
                            <span className="text-[10px] font-semibold text-zinc-650">Confirmar Call to Action manualmente</span>
                          </label>
                        )}
                      </div>
                    </div>

                    {/* REQUIREMENT 2: VISUAL ASSET */}
                    <div className="flex items-start gap-3 p-2.5 rounded-xl border border-zinc-100 hover:bg-zinc-50/50 transition">
                      <div className="mt-0.5 flex-none">
                        {visualPassed ? (
                          <span className="flex h-5 w-5 bg-emerald-100 text-emerald-700 rounded-full items-center justify-center font-bold text-xs select-none">✓</span>
                        ) : (
                          <span className="flex h-5 w-5 bg-zinc-100 text-zinc-400 rounded-full items-center justify-center font-bold text-xs ring-1 ring-zinc-200 select-none">!</span>
                        )}
                      </div>
                      <div className="flex-grow min-w-0">
                        <div className="flex justify-between items-center pr-1">
                          <span className="font-bold text-zinc-800">Tiene Recurso Visual o Imagen</span>
                          <span className={`text-[9px] font-bold uppercase ${visualPassed ? "text-emerald-600" : "text-zinc-405"}`}>
                            {imageUrl ? "Imagen cargada 🏞️" : "Manual"}
                          </span>
                        </div>
                        <p className="text-[10px] text-zinc-500 mt-0.5">
                          Tener una imagen destacada o diseño promocional diseñado o generado para incrementar interacción.
                        </p>
                        
                        {!imageUrl && (
                          <label className="flex items-center gap-1.5 mt-2 cursor-pointer select-none">
                            <input
                              type="checkbox"
                              checked={manualVisualPassed}
                              onChange={(e) => setManualVisualPassed(e.target.checked)}
                              className="rounded border-zinc-300 text-indigo-600 focus:ring-indigo-500 h-3.5 w-3.5"
                            />
                            <span className="text-[10px] font-semibold text-zinc-650">Aprobar publicación sin recurso visual</span>
                          </label>
                        )}
                      </div>
                    </div>

                    {/* REQUIREMENT 3: CHARACTER LIMIT */}
                    <div className="flex items-start gap-3 p-2.5 rounded-xl border border-zinc-100 hover:bg-zinc-50/50 transition">
                      <div className="mt-0.5 flex-none">
                        {charCheckPassed ? (
                          <span className="flex h-5 w-5 bg-emerald-100 text-emerald-700 rounded-full items-center justify-center font-bold text-xs select-none">✓</span>
                        ) : (
                          <span className="flex h-5 w-5 bg-zinc-100 text-zinc-400 rounded-full items-center justify-center font-bold text-xs ring-1 ring-zinc-200 select-none">!</span>
                        )}
                      </div>
                      <div className="flex-grow min-w-0">
                        <div className="flex justify-between items-center pr-1 font-sans">
                          <span className="font-bold text-zinc-800">Control de Largo / Límite de Caracteres</span>
                          <span className={`text-[10px] font-mono px-1.5 py-0.5 rounded font-bold ${charCheckPassed ? "bg-emerald-50 text-emerald-700" : "bg-rose-50 text-rose-700"}`}>
                            {charCheckDetails}
                          </span>
                        </div>
                        <p className="text-[10px] text-zinc-500 mt-0.5">
                          Cumplir rigurosamente con los límites de longitud oficiales para la plataforma <span className="capitalize font-bold text-zinc-700">{platform}</span>.
                        </p>
                      </div>
                    </div>

                  </div>
                </div>
              )}
            </div>

            {/* PLATFORM SPECIFIC PUBLICATION CHECKLIST */}
            <div id="publication-checklist-section" className="bg-white rounded-2xl border border-zinc-200 shadow-sm overflow-hidden mt-4">
              <div 
                className="px-5 py-4 flex items-center justify-between cursor-pointer hover:bg-zinc-50/50 transition select-none"
                onClick={() => setIsPubChecklistOpen(!isPubChecklistOpen)}
              >
                <div className="flex items-center gap-2.5">
                  <div className="p-1 px-2 rounded-lg bg-emerald-50 text-emerald-700 font-bold text-xs ring-1 ring-emerald-100 flex items-center gap-1.5 uppercase font-mono">
                    <CheckSquare size={13} className="text-emerald-600" />
                    Checklist de Publicación
                  </div>
                  <h4 className="text-sm font-bold text-zinc-900 capitalize">
                    {platform === "twitter" ? "X (Twitter)" : platform}
                  </h4>
                </div>
                <div className="flex items-center gap-3">
                  {/* Progress Indicator */}
                  {(() => {
                    const items = PLATFORM_CHECKLISTS[platform] || [];
                    const completedCount = items.filter(item => {
                      return publicationChecklist[item.id] !== undefined
                        ? publicationChecklist[item.id]
                        : autoDetectChecklistItem(item.id);
                    }).length;
                    const pct = items.length ? Math.round((completedCount / items.length) * 100) : 0;
                    return (
                      <div className="flex items-center gap-2">
                        <span className="text-[11px] font-mono font-extrabold text-zinc-500">
                          {completedCount}/{items.length} ({pct}%)
                        </span>
                        <div className="w-16 bg-zinc-100 h-1.5 rounded-full overflow-hidden">
                          <div 
                            className="bg-emerald-500 h-full transition-all duration-300"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })()}
                  {isPubChecklistOpen ? <ChevronUp size={16} className="text-zinc-400" /> : <ChevronDown size={16} className="text-zinc-400" />}
                </div>
              </div>

              {isPubChecklistOpen && (
                <div className="p-4 border-t border-zinc-200 flex flex-col gap-3 duration-150 text-xs">
                  <p className="text-[11px] text-zinc-500 leading-relaxed">
                    🎯 <span className="font-bold text-zinc-750">Objetivo del Canal:</span> Completa los siguientes ganchos, menciones y acciones para esta publicación antes de cambiar el estado a <span className="font-bold text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded">✓ Publicado</span>.
                  </p>

                  <div className="flex flex-col gap-2.5 mt-1">
                    {(PLATFORM_CHECKLISTS[platform] || []).map((item) => {
                      const isAuto = autoDetectChecklistItem(item.id);
                      const isChecked = publicationChecklist[item.id] !== undefined
                        ? publicationChecklist[item.id]
                        : isAuto;

                      return (
                        <div 
                          key={item.id} 
                          className={`flex items-start gap-3 p-3 rounded-xl border transition-all ${
                            isChecked 
                              ? "bg-emerald-50/20 border-emerald-100" 
                              : "bg-white border-zinc-100 hover:bg-zinc-50/50"
                          }`}
                        >
                          <div className="mt-0.5 flex-none">
                            <input
                              type="checkbox"
                              checked={isChecked}
                              onChange={(e) => {
                                setPublicationChecklist(prev => ({
                                  ...prev,
                                  [item.id]: e.target.checked
                                }));
                              }}
                              className="rounded border-zinc-300 text-emerald-600 focus:ring-emerald-500 h-4 w-4 cursor-pointer"
                            />
                          </div>
                          
                          <div className="flex-grow min-w-0">
                            <div className="flex justify-between items-center pr-1">
                              <span className={`font-bold transition-all ${isChecked ? "text-emerald-950 line-through decoration-emerald-200/60" : "text-zinc-800"}`}>
                                {item.label}
                              </span>
                              {isAuto && (
                                <span className="text-[9px] font-extrabold uppercase text-emerald-600 bg-emerald-50 px-1.5 py-0.5 rounded-full select-none flex items-center gap-0.5">
                                  ✨ Autodetectado
                                </span>
                              )}
                            </div>
                            <p className="text-[10px] text-zinc-550 mt-0.5">
                              {item.description}
                            </p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* Quick Refinement tools inside workspace */}
            <div className="bg-zinc-150/40 p-4 rounded-2xl border border-zinc-200 shadow-xs">
              <span className="text-[10px] font-bold font-mono text-zinc-500 block mb-2 uppercase tracking-widest flex items-center gap-1">
                <Sparkles size={11} className="text-indigo-600 animate-spin" />
                ⚙️ Herramientas Rápidas de Pulido IA:
              </span>
              <div className="flex flex-wrap gap-2 mb-3">
                <button
                  type="button"
                  onClick={() => handleRefineDraft("punchy")}
                  className="px-3 py-2 bg-white hover:bg-indigo-50 hover:text-indigo-600 rounded-xl text-[11px] font-bold transition flex items-center gap-1 cursor-pointer border border-zinc-200 shadow-sm"
                >
                  ⚡ Dale más impacto
                </button>
                <button
                  type="button"
                  onClick={() => handleRefineDraft("short")}
                  className="px-3 py-2 bg-white hover:bg-indigo-50 hover:text-indigo-600 rounded-xl text-[11px] font-bold transition flex items-center gap-1 cursor-pointer border border-zinc-200 shadow-sm"
                >
                  ✂️ Reducir largo
                </button>
                <button
                  type="button"
                  onClick={() => handleRefineDraft("longer")}
                  className="px-3 py-2 bg-white hover:bg-indigo-50 hover:text-indigo-600 rounded-xl text-[11px] font-bold transition flex items-center gap-1 cursor-pointer border border-zinc-200 shadow-sm"
                >
                  📚 Profundizar contenido
                </button>
                <button
                  type="button"
                  onClick={() => handleRefineDraft("questions")}
                  className="px-3 py-2 bg-white hover:bg-indigo-50 hover:text-indigo-600 rounded-xl text-[11px] font-bold transition flex items-center gap-1 cursor-pointer border border-zinc-200 shadow-sm"
                >
                  💬 Agregar call-to-actions
                </button>
              </div>

              {/* Custom AI Refine prompt input box */}
              <div className="border-t border-zinc-200 pt-3">
                <label className="text-[10px] font-extrabold font-mono text-indigo-750 block mb-1.5 uppercase tracking-wide flex items-center gap-1">
                  🪄 Pídele un cambio personalizado al texto actual:
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={customRefinement}
                    onChange={(e) => setCustomRefinement(e.target.value)}
                    placeholder="Ej: Reescribe de manera graciosa, añade emoticons de negocios, hazlo más corto..."
                    className="flex-1 bg-white border border-zinc-250 rounded-xl px-3 py-2 text-xs text-zinc-700 placeholder-zinc-400 focus:outline-none focus:ring-1 focus:ring-indigo-600 shadow-inner"
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && customRefinement.trim() && !isGenerating) {
                        e.preventDefault();
                        handleRefineDraft("custom", customRefinement);
                      }
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => handleRefineDraft("custom", customRefinement)}
                    disabled={isGenerating || !customRefinement.trim()}
                    className={`px-3 py-2 rounded-xl text-xs font-bold font-sans transition-all flex items-center gap-1 cursor-pointer ${
                      isGenerating || !customRefinement.trim()
                        ? "bg-zinc-200 text-zinc-400 cursor-not-allowed"
                        : "bg-indigo-600 hover:bg-indigo-700 text-white shadow-sm"
                    }`}
                  >
                    {isGenerating ? <RefreshCw className="animate-spin" size={12} /> : "Aplicar"}
                  </button>
                </div>
              </div>
            </div>

            {/* IMAGE / MEME GENERATOR SECTION */}
            <div className="border-t border-zinc-200 pt-5">
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <span className="p-1 px-2 bg-indigo-50 text-indigo-700 text-[10px] font-mono font-black rounded-lg border border-indigo-150">
                    AI VISUAL WORKSHOP
                  </span>
                  <label className="text-xs font-black tracking-tight text-zinc-805 uppercase font-sans">
                    🏞️ Taller de Arte e Ilustración IA
                  </label>
                </div>
                {localFeedback && (
                  <span className="text-[10px] text-indigo-650 font-bold bg-indigo-50 px-2.5 py-0.5 rounded-md animate-pulse">
                    {localFeedback}
                  </span>
                )}
              </div>
              
              <p className="text-[10px] text-zinc-400 -mt-1.5 mb-3.5 leading-snug">
                Diseña portadas optimizadas, memes virales e ilustraciones técnicas de alta calidad directamente integradas con tu borrador.
              </p>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 mt-1.5">
                {/* SETTINGS COLUMN */}
                <div className="lg:col-span-7 flex flex-col gap-4">
                  
                  {/* Aspect 1: Visual Style Preset Selection */}
                  <div>
                    <span className="text-[9.5px] font-bold font-mono text-zinc-500 uppercase tracking-widest block mb-1.5">
                      1. Selecciona el Estilo Artístico:
                    </span>
                    <div className="grid grid-cols-3 gap-2">
                      {[
                        { id: "realistic", label: "Fotografía", icon: "📸" },
                        { id: "illustration-3d", label: "Ilustración 3D", icon: "🎨" },
                        { id: "vector", label: "Vectorial", icon: "🖥️" },
                        { id: "cyberpunk", label: "Cyberpunk", icon: "👾" },
                        { id: "lineart", label: "Line Art", icon: "✍️" },
                        { id: "meme", label: "Meme Comic", icon: "🎭" }
                      ].map((style) => (
                        <button
                          key={style.id}
                          type="button"
                          onClick={() => {
                            setSelectedImageStyle(style.id as any);
                            setLocalFeedback(`Estilo ${style.label} seleccionado`);
                          }}
                          className={`p-2.5 rounded-xl text-left border transition-all cursor-pointer flex flex-col gap-1 items-start ${
                            selectedImageStyle === style.id
                              ? "border-indigo-600 bg-indigo-50/50 shadow-sm ring-1 ring-indigo-600/30"
                              : "border-zinc-200 bg-white hover:border-zinc-300 hover:bg-zinc-50/50"
                          }`}
                        >
                          <span className="text-base select-none">{style.icon}</span>
                          <span className={`text-[10px] font-extrabold font-sans leading-none ${
                            selectedImageStyle === style.id ? "text-indigo-800" : "text-zinc-700"
                          }`}>
                            {style.label}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Aspect 2: Aspect Ratio Selector */}
                  <div>
                    <span className="text-[9.5px] font-bold font-mono text-zinc-500 uppercase tracking-widest block mb-1.5">
                      2. Formato y Relación de Aspecto:
                    </span>
                    <div className="grid grid-cols-4 gap-2">
                      {[
                        { id: "1:1", label: "Square (1:1)", desc: "Post Social", icon: "🟦" },
                        { id: "16:9", label: "Wide (16:9)", desc: "Blog / YouTube", icon: "🌅" },
                        { id: "9:16", label: "Vertical (9:16)", desc: "TikTok / Reels", icon: "📱" },
                        { id: "4:3", label: "Classic (4:3)", desc: "Tarjeta Grid", icon: "🖼️" }
                      ].map((ratio) => (
                        <button
                          key={ratio.id}
                          type="button"
                          onClick={() => {
                            setSelectedAspectRatio(ratio.id as any);
                            setLocalFeedback(`Tamaño ${ratio.id} configurado`);
                          }}
                          className={`p-2 rounded-xl text-center border transition-all cursor-pointer flex flex-col items-center justify-center ${
                            selectedAspectRatio === ratio.id
                              ? "border-indigo-600 bg-indigo-50/50 shadow-sm ring-1 ring-indigo-600/20"
                              : "border-zinc-200 bg-white hover:border-zinc-350"
                          }`}
                        >
                          <span className="text-[10px] font-extrabold text-zinc-800 leading-snug flex items-center gap-1">
                            <span>{ratio.icon}</span>
                            <span>{ratio.id}</span>
                          </span>
                          <span className="text-[7.5px] font-bold text-zinc-400 capitalize whitespace-nowrap overflow-hidden text-ellipsis w-full">
                            {ratio.desc}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Aspect 3: Textarea Prompt Editor */}
                  <div>
                    <span className="text-[9.5px] font-bold font-mono text-zinc-500 uppercase tracking-widest block mb-1.5">
                      3. Escribe o Mejora tu Prompt para la IA:
                    </span>
                    <div className="bg-zinc-50 rounded-2xl border border-zinc-250 p-1">
                      <textarea
                        value={imagePrompt}
                        onChange={(e) => setImagePrompt(e.target.value)}
                        rows={3}
                        placeholder="Escribe lo que deseas ilustrar o haz clic en 'Cargar de la Idea'..."
                        className="w-full bg-transparent border-0 rounded-xl p-2.5 text-xs text-zinc-700 placeholder-zinc-400 focus:outline-none focus:ring-0 leading-relaxed resize-none"
                      />
                      
                      {/* Interactive prompt-assist tools */}
                      <div className="flex items-center justify-between border-t border-zinc-200/60 p-1.5 bg-white rounded-b-xl gap-2">
                        <div className="flex gap-1.5">
                          <button
                            type="button"
                            onClick={handleEnhancePrompt}
                            disabled={!imagePrompt.trim()}
                            className="px-2 py-1 bg-indigo-50 hover:bg-indigo-100 hover:text-indigo-800 text-indigo-700 rounded-lg text-[9px] font-bold transition flex items-center gap-1 cursor-pointer disabled:opacity-50 select-none border border-indigo-200/40"
                            title="Añade automáticamente palabras clave de iluminación, calidad y fondo profesional de acuerdo a tu estilo"
                          >
                            ✨ Optimizar Prompt
                          </button>
                          
                          <button
                            type="button"
                            onClick={handlePopulateFromIdea}
                            className="px-2 py-1 bg-zinc-100 hover:bg-zinc-200 hover:text-zinc-800 text-zinc-650 rounded-lg text-[9px] font-bold transition flex items-center gap-1 cursor-pointer select-none border border-zinc-200"
                            title="Extrae un borrador visual fundamentado en tu idea de contenido de arriba"
                          >
                            📝 Cargar de la Idea
                          </button>
                        </div>

                        {imagePrompt.trim() && (
                          <button
                            type="button"
                            onClick={() => {
                              setImagePrompt("");
                              setLocalFeedback("Borrador limpiado");
                            }}
                            className="text-[9px] font-bold text-zinc-400 hover:text-red-600 px-1 py-0.5 cursor-pointer"
                          >
                            Limpiar
                          </button>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Aspect 4: Generation triggers */}
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={handleGenerateImage}
                      disabled={isGeneratingImage || !imagePrompt.trim()}
                      className={`flex-1 py-2.5 px-3 rounded-xl text-xs font-black text-center transition flex items-center justify-center gap-1.5 cursor-pointer shadow-sm ${
                        isGeneratingImage 
                          ? "bg-zinc-200 text-zinc-400 cursor-not-allowed" 
                          : "bg-gradient-to-r from-teal-600 to-indigo-600 hover:from-teal-700 hover:to-indigo-700 text-white shadow"
                      }`}
                    >
                      {isGeneratingImage ? (
                        <>
                          <RefreshCw className="animate-spin" size={14} />
                          <span>Procesando Imagen...</span>
                        </>
                      ) : (
                        <>
                          <FileImage size={14} />
                          <span>Generar Ilustración AI</span>
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => setShowGallerySelector(!showGallerySelector)}
                      className="px-3.5 py-2.5 bg-zinc-100 hover:bg-zinc-250 text-zinc-700 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer border border-zinc-250"
                    >
                      <ImageIcon size={14} />
                      <span className="hidden md:inline">Ver Galería</span>
                    </button>
                  </div>

                  {showGallerySelector && (
                    <div className="p-3 bg-zinc-50 rounded-xl border border-zinc-200 max-h-[180px] overflow-y-auto animate-in slide-in-from-top-2 duration-150">
                      <div className="flex items-center justify-between mb-2 pb-1 border-b border-zinc-150">
                        <span className="text-[10px] font-bold font-mono text-zinc-500 uppercase">
                          Galería Compartida del Equipo ({mediaAssets.length})
                        </span>
                        <button 
                          type="button"
                          onClick={() => setShowGallerySelector(false)} 
                          className="text-[10px] font-bold text-indigo-650 hover:underline"
                        >
                          Cerrar
                        </button>
                      </div>
                      {mediaAssets.length > 0 ? (
                        <div className="grid grid-cols-4 gap-2">
                          {mediaAssets.map((asset) => (
                            <button
                              key={asset.id}
                              type="button"
                              onClick={() => {
                                setImageUrl(asset.url);
                                setImagePrompt(asset.prompt);
                                setShowGallerySelector(false);
                                setLocalFeedback("Imagen de galería cargada");
                              }}
                              className="group relative aspect-square rounded-lg overflow-hidden border border-zinc-250 hover:border-indigo-650 transition"
                              title={asset.prompt}
                            >
                              <img 
                                src={asset.url} 
                                alt={asset.prompt} 
                                referrerPolicy="no-referrer"
                                className="w-full h-full object-cover group-hover:scale-105 transition"
                              />
                              <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition flex items-center justify-center">
                                <span className="text-[9px] text-white font-bold bg-zinc-900/80 px-1.5 py-0.5 rounded">Elegir</span>
                              </div>
                            </button>
                          ))}
                        </div>
                      ) : (
                        <p className="text-[10px] text-zinc-400 italic">No tienes imágenes cargadas aún.</p>
                      )}
                    </div>
                  )}

                  {imageError && (
                    <p className="text-[10px] text-red-600 font-bold bg-red-50 border border-red-200/40 p-2 rounded-xl">
                      ⚠️ Error: {imageError}
                    </p>
                  )}
                </div>

                {/* THE ARTWORK CANVAS & VIEWPORT COLUMN */}
                <div className="lg:col-span-12 xl:col-span-5 flex flex-col justify-start">
                  <span className="text-[9.5px] font-bold font-mono text-zinc-500 uppercase tracking-widest block mb-1.5">
                    Viewport de Visualización:
                  </span>
                  
                  <div className="bg-zinc-100/80 rounded-2xl border border-zinc-250 p-3 h-full flex flex-col items-center justify-center text-center relative overflow-hidden min-h-[220px]">
                    
                    {isGeneratingImage ? (
                      /* Live pulsing, loading tips viewport */
                      <div className="flex flex-col items-center justify-center p-4 text-center w-full h-full min-h-[180px] bg-zinc-900 text-white rounded-xl shadow select-none">
                        <div className="relative mb-3 flex items-center justify-center">
                          <RefreshCw className="animate-spin text-teal-400" size={26} />
                          <span className="absolute -inset-2.5 rounded-full border border-dashed border-teal-500/40 animate-ping" />
                        </div>
                        <span className="text-[11px] font-black tracking-widest text-teal-400 uppercase font-sans animate-pulse">
                          Pintando con IA...
                        </span>
                        <span className="text-[9px] text-zinc-400 mt-0.5 font-mono uppercase tracking-wider">
                          {selectedImageStyle} // {selectedAspectRatio}
                        </span>
                        
                        {/* Dynamic custom progress bar simulation */}
                        <div className="w-full max-w-[150px] bg-zinc-805 bg-zinc-800 h-1.5 rounded-full overflow-hidden mt-3.5 mb-3.5 border border-zinc-700/50">
                          <div className="bg-gradient-to-r from-teal-400 to-indigo-505 bg-teal-500 h-full rounded-full animate-pulse w-[80%]" />
                        </div>

                        {/* Tips cycler wrapper */}
                        <div className="w-full bg-zinc-800/40 px-3 py-2 rounded-xl border border-zinc-800 leading-normal max-w-[210px] min-h-[48px] flex items-center justify-center">
                          <p className="text-[8.5px] text-zinc-350 italic font-sans leading-relaxed">
                            {imageStudioTips[rotatingTipIdx]}
                          </p>
                        </div>
                      </div>
                    ) : imageUrl ? (
                      /* Art is compiled, preview workspace tools */
                      <div className="relative group w-full h-full flex flex-col items-center justify-center">
                        <img
                          src={imageUrl}
                          alt="AI Content Visualizer Output"
                          referrerPolicy="no-referrer"
                          className={`rounded-xl w-full h-auto object-cover shadow-md border border-zinc-200 transition-all max-h-[250px] ${
                            selectedAspectRatio === "1:1" ? "aspect-square" :
                            selectedAspectRatio === "16:9" ? "aspect-video" :
                            selectedAspectRatio === "9:16" ? "aspect-[9/16]" : "aspect-[4/3]"
                          }`}
                        />
                        
                        {/* Artwork controls overlay */}
                        <div className="absolute top-2 right-2 flex gap-1.5 opacity-100 lg:opacity-0 lg:group-hover:opacity-100 transition duration-200">
                          <a
                            href={imageUrl}
                            download={`ia-art-${selectedImageStyle}-${selectedAspectRatio}.png`}
                            className="p-1.5 bg-black/75 hover:bg-black text-white hover:text-teal-400 rounded-lg text-[9px] font-extrabold flex items-center gap-1 transition-all shadow-sm"
                            title="Descargar imagen en alta definición local"
                          >
                            📥 Descargar
                          </a>
                          
                          <button
                            type="button"
                            onClick={() => {
                              setImageUrl("");
                              setLocalFeedback("Imagen removida del borrador");
                            }}
                            className="p-1.5 bg-rose-950/85 hover:bg-rose-600 text-white rounded-lg transition-all shadow-sm"
                            title="Remover imagen del post"
                          >
                            <Trash size={12} />
                          </button>
                        </div>

                        {/* Visual verification badge */}
                        <div className="mt-2 flex items-center gap-1 text-[9px] font-mono text-zinc-500 font-bold bg-white/70 backdrop-blur-sm p-1 px-2 border border-zinc-200 rounded-lg">
                          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 inline-block animate-pulse" />
                          <span>Listo ({selectedAspectRatio})</span>
                        </div>
                      </div>
                    ) : (
                      /* Placeholder empty status */
                      <div className="p-4 flex flex-col items-center select-none text-zinc-400">
                        <div className="h-10 w-10 rounded-full bg-zinc-200/50 flex items-center justify-center mb-2.5">
                          <ImageIcon size={20} className="text-zinc-400" />
                        </div>
                        <span className="text-xs font-black text-zinc-700 tracking-tight font-sans">Previsualización del Arte</span>
                        <p className="text-[10px] text-zinc-400 max-w-[200px] mt-1 leading-relaxed">
                          Selecciona un formato y estilo arriba, luego pulsa en 'Generar Ilustración AI' para pintar un diseño único.
                        </p>
                      </div>
                    )}

                  </div>
                </div>

              </div>
            </div>

            {/* REACH & KPI PROJECTIONS SECTION */}
            <div className="border-t border-zinc-200 pt-5">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2 mb-3">
                <div>
                  <label className="text-xs font-bold font-mono text-zinc-500 uppercase tracking-wide flex items-center gap-1.5 leading-none">
                    📈 Métricas de Rendimiento Esperadas (KPIs)
                  </label>
                  <p className="text-[10px] text-zinc-400 mt-1">
                    Introduce proyecciones manuales o solicita estimaciones calculadas por Gemini AI.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={handleEstimateKPIs}
                  disabled={isEstimatingKpi || !body.trim()}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1 cursor-pointer select-none ${
                    isEstimatingKpi
                      ? "bg-zinc-200 text-zinc-400"
                      : "bg-indigo-50 text-indigo-700 hover:bg-indigo-100 border border-indigo-200"
                  }`}
                >
                  <Sparkles size={12} className={isEstimatingKpi ? "animate-spin text-indigo-500" : "text-indigo-650"} />
                  {isEstimatingKpi ? "Calculando..." : "Estimar con IA"}
                </button>
              </div>

              {kpiError && (
                <div className="p-3 bg-red-50 text-red-800 text-[11px] rounded-xl border border-red-150 mb-3 flex items-center gap-1.5">
                  <AlertCircle size={14} className="text-red-600 shrink-0" />
                  <span>{kpiError}</span>
                </div>
              )}

              <div className="grid grid-cols-3 gap-3 mb-4">
                {/* 1. REACH */}
                <div className="bg-white border border-zinc-200 p-3 rounded-2xl shadow-inner flex flex-col gap-1">
                  <span className="text-[10px] font-bold text-zinc-400 uppercase font-mono tracking-wide leading-none">
                    Alcance (Impr)
                  </span>
                  <div className="flex items-center gap-1">
                    <input
                      type="number"
                      value={reachEstimate}
                      onChange={(e) => setReachEstimate(e.target.value === "" ? "" : Number(e.target.value))}
                      placeholder="Ej: 5000"
                      className="w-full bg-transparent border-none p-0 text-xs font-bold text-zinc-800 focus:outline-none"
                    />
                  </div>
                </div>

                {/* 2. LIKES */}
                <div className="bg-white border border-zinc-200 p-3 rounded-2xl shadow-inner flex flex-col gap-1">
                  <span className="text-[10px] font-bold text-zinc-400 uppercase font-mono tracking-wide leading-none">
                    Likes / Reac.
                  </span>
                  <div className="flex items-center gap-1">
                    <input
                      type="number"
                      value={likesEstimate}
                      onChange={(e) => setLikesEstimate(e.target.value === "" ? "" : Number(e.target.value))}
                      placeholder="Ej: 150"
                      className="w-full bg-transparent border-none p-0 text-xs font-bold text-zinc-800 focus:outline-none"
                    />
                  </div>
                </div>

                {/* 3. RETWEETS / SHARES */}
                <div className="bg-white border border-zinc-200 p-3 rounded-2xl shadow-inner flex flex-col gap-1">
                  <span className="text-[10px] font-bold text-zinc-400 uppercase font-mono tracking-wide leading-none truncate">
                    {platform === "twitter" ? "Retweets (X)" : platform === "linkedin" ? "Compartidos" : "Shares"}
                  </span>
                  <div className="flex items-center gap-1">
                    <input
                      type="number"
                      value={sharesEstimate}
                      onChange={(e) => setSharesEstimate(e.target.value === "" ? "" : Number(e.target.value))}
                      placeholder="Ej: 12"
                      className="w-full bg-transparent border-none p-0 text-xs font-bold text-zinc-800 focus:outline-none"
                    />
                  </div>
                </div>
              </div>

              {/* RATIONALE BUBBLE */}
              {kpiRationale && (
                <div className="bg-indigo-50/40 border border-indigo-150 rounded-2xl p-3 text-xs text-indigo-950 leading-relaxed font-sans mb-4">
                  <div className="flex items-center gap-1.5 mb-1 text-indigo-700 font-bold text-[10px] uppercase font-mono tracking-wider">
                    <Info size={12} className="text-indigo-600 shrink-0" />
                    Análisis Algorítmico Real
                  </div>
                  <p className="italic text-zinc-700">
                    "{kpiRationale}"
                  </p>
                </div>
              )}
            </div>

            {/* ACTION BUTTON TO COPY CONTENT TEXT */}
            <div className="flex items-center gap-2">
              <button
                onClick={handleCopyText}
                className="flex-1 py-3 px-4 bg-zinc-900 hover:bg-zinc-800 text-white font-bold text-xs rounded-xl flex items-center justify-center gap-1.5 transition cursor-pointer"
              >
                {copied ? (
                  <>
                    <Check size={14} className="text-emerald-400" /> ¡Texto Copiado!
                  </>
                ) : (
                  <>
                    <Copy size={14} /> Copiar Borrador al Portapapeles
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Right Column: Platform Simulator Frame */}
          {!isFocusedWritingMode && (
            <div className="lg:col-span-5 flex flex-col gap-6 sticky top-4">
              
              {/* Premium Simulator Screen Header */}
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-extrabold font-mono text-zinc-500 uppercase tracking-widest flex items-center gap-1.5">
                  <Eye size={13} className="text-indigo-650 animate-pulse" />
                  Previsualización Realista
                </span>
                <span className="text-[10px] font-bold px-2 py-0.5 bg-indigo-50 border border-indigo-200 text-indigo-700 rounded-full font-mono uppercase">
                  {platform}
                </span>
              </div>

              {/* Live Mockup Simulator Canvas */}
              <div className="bg-zinc-100 rounded-3xl p-5 border border-zinc-200 shadow-3xs overflow-hidden flex flex-col gap-4 max-h-[580px] overflow-y-auto custom-scrollbar">
                
                {/* 1. TWITTER / X SIMULATOR (MULTIPAGE THREAD) */}
                {platform === 'twitter' && (() => {
                  const tweets = body.split(/\n\s*\n/).filter(p => p.trim());
                  const simulatedLikes = likesEstimate || 24;
                  const simulatedShares = sharesEstimate || 3;
                  const simulatedReach = reachEstimate || "1.2K";

                  const renderTwitterHashtags = (tweetTxt: string) => {
                    const words = tweetTxt.split(/(\s+)/);
                    return words.map((w, idx) => {
                      if (w.startsWith("#") || w.startsWith("@")) {
                        return <span key={idx} className="text-indigo-600 font-medium hover:underline cursor-pointer">{w}</span>;
                      }
                      if (w.startsWith("http://") || w.startsWith("https://") || w.startsWith("www.")) {
                        return <span key={idx} className="text-indigo-600 underline hover:underline cursor-pointer break-all">{w}</span>;
                      }
                      return w;
                    });
                  };

                  if (tweets.length === 0) {
                    return (
                      <div className="bg-white rounded-2xl border border-zinc-200/55 p-6 text-center text-zinc-400 italic text-xs shadow-3xs">
                        <MessageSquare className="mx-auto mb-2 text-zinc-300 animate-pulse" size={24} />
                        Escribe contenido en el borrador de la izquierda para observar la renderización del Tweet aquí...
                      </div>
                    );
                  }

                  return (
                    <div className="flex flex-col gap-0 select-none animate-in slide-in-from-bottom-2 duration-200">
                      {tweets.map((twe, twIdx) => {
                        const isOver = twe.length > 280;
                        return (
                          <div key={twIdx} className="flex gap-3 bg-white p-4 first:rounded-t-2xl last:rounded-b-2xl border-x border-b first:border-t border-zinc-200/75 relative text-left">
                            
                            {/* Verified Thread Timeline Connecting Line widget */}
                            {twIdx < tweets.length - 1 && (
                              <div className="absolute left-[30px] top-[48px] bottom-0 w-[2px] bg-zinc-200" />
                            )}

                            {/* Left Col: Circular Avatar monogram with beautiful gradient */}
                            <div className="flex-none flex flex-col items-center">
                              <div className="h-9 w-9 rounded-full bg-gradient-to-tr from-indigo-500 to-sky-400 text-white font-extrabold flex items-center justify-center text-[10px] uppercase tracking-wide border border-white shadow-3xs select-none">
                                CC
                              </div>
                            </div>

                            {/* Right Col: Tweet Details content */}
                            <div className="flex-1 min-w-0 font-sans">
                              {/* Header info */}
                              <div className="flex items-center gap-1 flex-wrap mb-1 text-xs">
                                <span className="font-extrabold text-zinc-900 leading-none">Cabs Crypto ⚡</span>
                                {/* Verified badge */}
                                <svg viewBox="0 0 24 24" aria-label="Cuenta verificada" className="h-4 w-4 text-sky-500 fill-current select-none shrink-0">
                                  <title>Verificado</title>
                                  <path d="M22.25 12c0-1.43-.88-2.67-2.19-3.34.46-1.39.17-2.9-.81-3.88s-2.49-1.27-3.88-.81C14.67 2.68 13.43 1.8 12 1.8c-1.43 0-2.67.88-3.34 2.19-1.39-.46-2.9-.17-3.88.81s-1.27 2.49-.81 3.88C1.8 11.33 1 12.57 1 14c0 1.43.88 2.67 2.19 3.34-.46 1.39-.17 2.9.81 3.88s2.49 1.27 3.88.81c.67 1.31 1.91 2.19 3.34 2.19 1.43 0 2.67-.88 3.34-2.19 1.39.46 2.9.17 3.88-.81s1.27-2.49.81-3.88c1.31-.67 2.19-1.91 2.19-3.34zM10.15 17.5l-3.85-3.85 1.41-1.42 2.44 2.44 5.72-5.72 1.42 1.42-7.14 7.13z"/>
                                </svg>
                                <span className="text-zinc-500 font-medium text-[11px]">@cabscrypto</span>
                                <span className="text-zinc-355">·</span>
                                <span className="text-zinc-400 font-medium text-[11px]">{twIdx + 1}h</span>
                              </div>

                              {/* Content text */}
                              <p className="text-[13px] text-zinc-800 leading-normal font-normal whitespace-pre-wrap break-words">
                                {renderTwitterHashtags(twe)}
                              </p>

                              {/* Inline Character limits progress & character overflow details and guidelines */}
                              <div className="flex items-center justify-between mt-3 text-[10px] font-semibold">
                                <span className={`${isOver ? 'text-rose-600 bg-rose-50 border border-rose-200 px-2 py-0.5 rounded-md font-bold' : 'text-zinc-400'}`}>
                                  {twe.length}/280 {isOver ? `(Excede +${twe.length - 280} ⚠️)` : ""}
                                </span>
                                
                                {isOver && (
                                  <div className="h-1.5 w-1.5 rounded-full bg-rose-500 animate-pulse shrink-0" />
                                )}
                              </div>

                              {/* Tweet interactive buttons */}
                              <div className="flex items-center justify-between text-zinc-400 text-xs mt-3 max-w-sm">
                                <span className="flex items-center gap-1.5 hover:text-sky-500 cursor-pointer transition">
                                  <MessageSquare size={13} className="opacity-70" />
                                  <span className="text-[10px] font-mono">1</span>
                                </span>
                                <span className="flex items-center gap-1.5 hover:text-emerald-500 cursor-pointer transition">
                                  <RefreshCw size={12} className="opacity-70" />
                                  <span className="text-[10px] font-mono">{simulatedShares}</span>
                                </span>
                                <span className="flex items-center gap-1.5 hover:text-rose-500 cursor-pointer transition">
                                  <Heart size={13} className="opacity-70" />
                                  <span className="text-[10px] font-mono">{simulatedLikes}</span>
                                </span>
                                <span className="flex items-center gap-1.5 hover:text-indigo-500 cursor-pointer transition">
                                  <Eye size={13} className="opacity-70" />
                                  <span className="text-[10px] font-mono">{simulatedReach}</span>
                                </span>
                              </div>

                            </div>
                          </div>
                        );
                      })}
                    </div>
                  );
                })()}

                {/* 2. LINKEDIN MOCKUP PORTRAY */}
                {platform === 'linkedin' && (() => {
                  const simulatedLikes = likesEstimate || 340;
                  const simulatedShares = sharesEstimate || 22;
                  const simulatedComments = Math.max(1, Math.ceil(simulatedLikes / 15));

                  const renderLinkedInHashtags = (postTxt: string) => {
                    const words = postTxt.split(/(\s+)/);
                    return words.map((w, idx) => {
                      if (w.startsWith("#") || w.startsWith("@")) {
                        return <span key={idx} className="text-indigo-700 font-bold hover:underline cursor-pointer">{w}</span>;
                      }
                      if (w.startsWith("http://") || w.startsWith("https://") || w.startsWith("www.")) {
                        return <span key={idx} className="text-indigo-700 underline hover:underline cursor-pointer break-all">{w}</span>;
                      }
                      return w;
                    });
                  };

                  if (!body.trim()) {
                    return (
                      <div className="bg-white rounded-2xl border border-zinc-200 p-6 text-center text-zinc-400 italic text-xs shadow-3xs animate-in fade-in">
                        <MessageSquare className="mx-auto mb-2 text-zinc-300" size={24} />
                        Escribe o genera un texto borrador para previsualizar tu Artículo corporativo de LinkedIn aquí...
                      </div>
                    );
                  }

                  return (
                    <div className="bg-white border border-zinc-200 rounded-2xl flex flex-col p-4 shadow-3xs select-none animate-in slide-in-from-bottom-2 duration-200 text-left">
                      {/* Account author header row */}
                      <div className="flex items-center gap-2.5 mb-3">
                        <div className="h-10 w-10 bg-indigo-650 tracking-wider text-white font-black text-xs rounded-full flex items-center justify-center border border-indigo-100 shrink-0">
                          CC
                        </div>
                        <div className="flex-1 min-w-0 leading-tight">
                          <span className="text-[13px] font-bold text-zinc-900 block hover:underline hover:text-indigo-600 cursor-pointer truncate">
                            Cabs Crypto
                          </span>
                          <span className="text-[10px] text-zinc-500 font-medium block truncate">
                            Growth Strategy Copywriter | Content Manager AI 🚀
                          </span>
                          <span className="text-[9px] text-zinc-400 font-medium block mt-0.5 font-mono">
                            1 h • 🌐 Público
                          </span>
                        </div>
                      </div>

                      {/* Content block copy */}
                      <p className="text-[12px] text-zinc-805 font-normal leading-relaxed whitespace-pre-wrap font-sans">
                        {renderLinkedInHashtags(body)}
                      </p>

                      {/* Attached visual media */}
                      {imageUrl && (
                        <div className="mt-3 border border-zinc-200 rounded-xl overflow-hidden shadow-3xs">
                          <img
                            src={imageUrl}
                            alt="Attached Banner"
                            referrerPolicy="no-referrer"
                            className="w-full h-auto max-h-[220px] object-cover"
                          />
                        </div>
                      )}

                      {/* Interaction counting panel */}
                      <div className="flex items-center justify-between border-b border-zinc-150 pt-3 pb-2 mt-2 text-[10px] font-medium text-zinc-500">
                        <div className="flex items-center gap-1 font-sans">
                          <span className="flex items-center">
                            <span className="h-3.5 w-3.5 bg-sky-500 rounded-full flex items-center justify-center text-white text-[8px] font-bold shadow-3xs">👍</span>
                            <span className="h-3.5 w-3.5 bg-amber-500 rounded-full flex items-center justify-center text-white text-[8px] font-bold -ml-1 border border-white shadow-3xs">💡</span>
                          </span>
                          <span>{simulatedLikes} personas recomiendan esto</span>
                        </div>
                        <div className="flex items-center gap-1.5 font-mono">
                          <span>{simulatedComments} comentarios</span>
                          <span>·</span>
                          <span>{simulatedShares} compartidos</span>
                        </div>
                      </div>

                      {/* Action trigger footer panel */}
                      <div className="grid grid-cols-4 gap-1 text-[10.5px] font-extrabold text-zinc-500 pt-2 text-center select-none font-sans">
                        <div className="hover:bg-zinc-100 py-1.5 rounded-lg flex items-center justify-center gap-1 cursor-pointer transition">
                          <ThumbsUp size={12} className="opacity-75" />
                          <span className="text-[9.5px]">Recomendar</span>
                        </div>
                        <div className="hover:bg-zinc-100 py-1.5 rounded-lg flex items-center justify-center gap-1 cursor-pointer transition">
                          <MessageSquare size={12} className="opacity-75" />
                          <span className="text-[9.5px]">Comentar</span>
                        </div>
                        <div className="hover:bg-zinc-100 py-1.5 rounded-lg flex items-center justify-center gap-1 cursor-pointer transition">
                          <Share2 size={12} className="opacity-75" />
                          <span className="text-[9.5px]">Compartir</span>
                        </div>
                        <div className="hover:bg-zinc-100 py-1.5 rounded-lg flex items-center justify-center gap-1 cursor-pointer transition">
                          <Send size={12} className="opacity-75" />
                          <span className="text-[9.5px]">Enviar</span>
                        </div>
                      </div>

                    </div>
                  );
                })()}

                {/* 3. TIKTOK / REEL SCRIPT SIMULATOR */}
                {(platform === 'tiktok' || platform === 'youtube') && (() => {
                  const scriptedLines = body.split("\n").filter(l => l.trim());
                  
                  if (!body.trim()) {
                    return (
                      <div className="bg-white rounded-2xl border border-zinc-200 p-6 text-center text-zinc-400 italic text-xs shadow-3xs animate-in fade-in">
                        <MessageSquare className="mx-auto mb-2 text-zinc-300" size={24} />
                        Escribe el guión de tu video a la izquierda para asimilar la previsualización del Teleprompter móvil...
                      </div>
                    );
                  }

                  return (
                    <div className="flex flex-col gap-3 animate-in slide-in-from-bottom-2 duration-200">
                      
                      {/* Active Smartphone Viewport Mockup */}
                      <div className="border-[6px] border-zinc-900 rounded-[30px] bg-zinc-950 aspect-[9/16] w-full max-w-[260px] mx-auto overflow-hidden relative shadow-md select-none flex flex-col justify-end">
                        
                        {/* Mock Mobile Status Bars */}
                        <div className="absolute top-2 left-0 right-0 px-4 flex justify-between items-center text-[8.5px] font-sans font-bold text-white z-20 font-mono">
                          <span>09:41</span>
                          <div className="flex items-center gap-1">
                            <span>🔋 85%</span>
                          </div>
                        </div>

                        {/* Top Channels Toggle */}
                        <div className="absolute top-7 left-0 right-0 flex justify-center gap-3 text-[10px] font-sans font-bold text-white/70 z-20">
                          <span className="hover:text-white cursor-pointer">Siguiendo</span>
                          <span className="text-white border-b-2 border-white pb-0.5 font-extrabold cursor-pointer">Para Ti</span>
                        </div>

                        {/* Immersive visual backdrop */}
                        <div className="absolute inset-0 z-0 bg-gradient-to-b from-black/20 via-black/35 to-black/80">
                          {imageUrl ? (
                            <img
                              src={imageUrl}
                              alt="Backdrop visual"
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-cover opacity-60 filter blur-[0.7px]"
                            />
                          ) : (
                            <div className="w-full h-full bg-gradient-to-tr from-indigo-950/90 via-zinc-900/90 to-sky-950/80 flex items-center justify-center p-4 text-center">
                              <span className="text-[10px] text-zinc-500 font-bold italic max-w-[150px]">Genera una portada abajo para ambientar tu video</span>
                            </div>
                          )}
                        </div>

                        {/* Left Side: Overlaid subtitle script of active paragraph */}
                        <div className="absolute bottom-16 left-4 right-12 z-20 text-white font-sans flex flex-col gap-1 text-left leading-normal">
                          <span className="font-extrabold text-[12px] text-sky-400 flex items-center gap-1">@cabscrypto</span>
                          
                          {/* Main subtitle overlay with heavy back shadow */}
                          <p className="text-[11.5px] font-extrabold tracking-tight text-white line-clamp-4 drop-shadow-[0_1.5px_2.5px_rgba(0,0,0,0.95)] bg-black/40 p-2 rounded-xl border border-white/10">
                            {scriptedLines[0] || "Genera líneas de diálogo..."}
                          </p>

                          <div className="flex gap-1.5 mt-1 font-mono">
                            <span className="text-[8px] bg-white/20 text-white px-1.5 py-0.2 rounded font-bold uppercase tracking-wider">#creacionIA</span>
                            <span className="text-[8px] bg-white/20 text-white px-1.5 py-0.2 rounded font-bold uppercase tracking-wider font-mono">#growth</span>
                          </div>
                        </div>

                        {/* Right Side: Overlay Action Panel floating icons */}
                        <div className="absolute right-2 bottom-16 z-20 flex flex-col items-center gap-3 text-white">
                          
                          {/* Avatar */}
                          <div className="h-8.5 w-8.5 rounded-full border border-white bg-indigo-600 text-white font-bold text-[9px] flex items-center justify-center select-none shadow-sm relative font-sans">
                            CC
                            <span className="absolute bottom-[-4px] h-3.5 w-3.5 bg-rose-500 rounded-full text-white text-[9px] flex items-center justify-center font-bold font-sans">+</span>
                          </div>

                          {/* Heart */}
                          <div className="flex flex-col items-center gap-0.5">
                            <div className="h-8 w-8 bg-black/40 hover:bg-black/60 rounded-full flex items-center justify-center text-rose-500 hover:text-rose-600 transition cursor-pointer font-bold">
                              <Heart size={14} className="fill-current" />
                            </div>
                            <span className="text-[8px] font-extrabold font-mono">1.2K</span>
                          </div>

                          {/* Comment pointer */}
                          <div className="flex flex-col items-center gap-0.5">
                            <div className="h-8 w-8 bg-black/40 hover:bg-black/60 rounded-full flex items-center justify-center text-white transition cursor-pointer">
                              <MessageSquare size={13} />
                            </div>
                            <span className="text-[8px] font-extrabold font-mono">23</span>
                          </div>

                          {/* Share arrow pointer */}
                          <div className="flex flex-col items-center gap-0.5">
                            <div className="h-8 w-8 bg-black/40 hover:bg-black/60 rounded-full flex items-center justify-center text-white transition cursor-pointer">
                              <Share2 size={13} />
                            </div>
                            <span className="text-[8px] font-extrabold font-mono">8</span>
                          </div>

                        </div>

                      </div>

                      {/* Expanded Script Dialogue Line listing below teleprompter */}
                      <div className="bg-white border border-zinc-200 rounded-2xl p-4 shadow-3xs">
                        <span className="text-[10px] font-bold font-mono text-zinc-500 block mb-2 uppercase tracking-wide font-mono">
                          📝 Secuencia de Guión / Diálogo ({scriptedLines.length} líneas)
                        </span>
                        <div className="flex flex-col gap-2 max-h-[120px] overflow-y-auto pr-1">
                          {scriptedLines.map((line, lIdx) => (
                            <div key={lIdx} className="text-[11px] p-2 bg-zinc-50 rounded-lg text-zinc-700 flex gap-2 border border-zinc-150">
                              <span className="font-extrabold text-indigo-650 font-mono shrink-0 select-none">[{lIdx + 1}]</span>
                              <p className="leading-snug text-left">{line}</p>
                            </div>
                          ))}
                        </div>
                      </div>

                    </div>
                  );
                })()}

                {/* 4. GENERAL STANDARDIZED CANALS MOCKUP */}
                {platform !== 'twitter' && platform !== 'linkedin' && platform !== 'tiktok' && platform !== 'youtube' && (
                  <div className="bg-white border border-zinc-200 rounded-2xl p-4 shadow-3xs select-none">
                    <div className="flex items-center gap-2 mb-2 pb-1 bg-zinc-50 -mx-4 -mt-4 px-4 py-2 border-b border-zinc-150">
                      <span className="capitalize text-xs font-bold font-sans text-zinc-800">{platform} - Vista de Post</span>
                    </div>

                    <p className="text-xs text-zinc-700 leading-relaxed font-sans whitespace-pre-wrap text-left">
                      {body || "Sin contenido..."}
                    </p>

                    {imageUrl && (
                      <div className="mt-3 border border-zinc-200 rounded-xl overflow-hidden shadow-3xs">
                        <img
                          src={imageUrl}
                          alt="Platform item visual"
                          referrerPolicy="no-referrer"
                          className="w-full h-auto max-h-[220px] object-cover"
                        />
                      </div>
                    )}
                  </div>
                )}

              </div>
            </div>
          )}

          </div>
          </div>
        )}

        {/* VIEW 3: CHANNEL STRATEGY & MARKETING TIPS */}
        {activeTab === "tips" && (
          <div className="flex flex-col gap-4">
            <div className="bg-emerald-50 text-emerald-950 p-4 rounded-2xl border border-emerald-150">
              <h4 className="text-xs font-extrabold flex items-center gap-1.5 text-emerald-800 mb-1">
                <CheckSquare size={14} />
                Lista de optimización del canal:
              </h4>
              <p className="text-[11px] text-emerald-700/90 leading-relaxed mb-3">
                Sigue estas tareas de rendimiento para favorecer el algoritmo e impulsar tu porcentaje de clics (CTR):
              </p>

              {tips.length > 0 ? (
                <div className="flex flex-col gap-2.5">
                  {tips.map((tip, tIdx) => (
                    <label key={tIdx} className="flex items-start gap-2 text-xs text-zinc-700 leading-snug cursor-pointer select-none">
                      <input type="checkbox" className="mt-0.5 rounded border-zinc-300 text-indigo-600 focus:ring-indigo-500" />
                      <span>{tip}</span>
                    </label>
                  ))}
                </div>
              ) : (
                <div className="text-xs text-zinc-400 py-3 italic">
                  Genera primero una idea en la pestaña "1. Generador AI" para recibir consejos diseñados a medida.
                </div>
              )}
            </div>

            <div className="bg-zinc-100 p-4 rounded-2xl border border-zinc-200">
              <span className="text-[10px] font-bold font-mono text-zinc-500 block mb-2 uppercase tracking-wide">
                📚 Buenas Prácticas de Distribución de Contenido ({platform}):
              </span>
              <ul className="text-xs text-zinc-600 list-disc pl-4 space-y-1">
                <li>Adapta siempre el primer párrafo de tu post para que llame directamente la curiosidad sin contar el remate de inmediato.</li>
                <li>Fomenta la conversación en el primer o segundo comentario haciendo una pregunta que la gente pueda rellenar fácilmente.</li>
                <li>Si tu publicación es muy larga, divídela en subtítulos amigables y añade saltos de línea dobles.</li>
                <li>Combina ganchos basados en "Frustración" con resoluciones de "Éxito o Aprendizaje técnico".</li>
              </ul>
            </div>
          </div>
        )}
        
        {/* VIEW 4: TEAM COMMENTS PANEL */}
        {activeTab === "comments" && (
          <div className="flex flex-col gap-4">
            <div className="bg-indigo-50/40 p-4 rounded-2xl border border-indigo-100">
              <span className="text-[10px] font-bold font-mono text-indigo-700 block uppercase tracking-wide">
                💬 Hilo de Discusión del Equipo de Creadores
              </span>
              <p className="text-[10.5px] text-zinc-500 mt-0.5 leading-normal">
                Aquí, copywriters, editores, diseñadores y directores de redes sociales pueden coordinar correcciones, revisiones rápidas o ideas creativas sobre esta publicación.
              </p>
            </div>

            {/* List existing comments */}
            <div className="flex flex-col gap-3 max-h-[300px] overflow-y-auto pr-1">
              {comments.length > 0 ? (
                comments.map((comment) => (
                  <div key={comment.id} className="bg-white p-3.5 rounded-2xl border border-zinc-150 flex flex-col gap-1 shadow-sm relative group/comment">
                    <div className="flex items-center justify-between text-[10px]">
                      <div className="flex items-center gap-1.5 font-bold text-zinc-800">
                        <span className="h-5 w-5 rounded-full bg-indigo-100 text-indigo-700 flex items-center justify-center text-[8px] font-mono border border-indigo-200">
                          {comment.author.substring(0, 2).toUpperCase()}
                        </span>
                        <span>{comment.author}</span>
                      </div>
                      <span className="text-zinc-400 font-mono text-[9px]">{comment.createdAt}</span>
                    </div>
                    <p className="text-[11px] text-zinc-700 whitespace-pre-wrap mt-1 leading-relaxed">
                      {comment.text}
                    </p>

                    <button
                      onClick={() => handleDeleteComment(comment.id)}
                      className="absolute right-3.5 top-3.5 p-1 text-zinc-400 hover:text-rose-600 rounded hover:bg-rose-50 transition opacity-0 group-hover/comment:opacity-100 cursor-pointer"
                      title="Eliminar este comentario"
                    >
                      <Trash size={12} />
                    </button>
                  </div>
                ))
              ) : (
                <div className="text-center py-10 bg-zinc-50/50 rounded-2xl border border-dashed border-zinc-200 select-none">
                  <MessageSquare className="mx-auto text-zinc-300 mb-1.5" size={20} />
                  <span className="text-xs block font-bold text-zinc-500">Sin comentarios todavía</span>
                  <p className="text-[10px] text-zinc-400 max-w-[200px] mx-auto leading-normal mt-0.5">
                    Sé el primero del equipo en dejar una sugerencia o instrucción técnica.
                  </p>
                </div>
              )}
            </div>

            {/* Write new comment form */}
            <form onSubmit={handleAddComment} className="border-t border-zinc-150 pt-4 flex flex-col gap-3">
              <div className="flex items-center gap-2">
                <label className="text-[10px] font-bold font-mono text-zinc-500 uppercase shrink-0">
                  Comentar como:
                </label>
                <select
                  value={commentAuthor}
                  onChange={(e) => setCommentAuthor(e.target.value)}
                  className="bg-zinc-100 hover:bg-zinc-200 text-zinc-700 text-[10px] font-bold px-2.5 py-1 rounded-lg border-none focus:outline-none cursor-pointer"
                >
                  <option value="Sofi (Copywriter)">Sofi (Copywriter)</option>
                  <option value="Alex (Designer)">Alex (Designer)</option>
                  <option value="Martín (Video Editor)">Martín (Video Editor)</option>
                  <option value="Lucía (Social Lead)">Lucía (Social Lead)</option>
                  <option value="Edu (Growth Marketing)">Edu (Growth Marketing)</option>
                </select>
              </div>

              <div className="flex items-end gap-2">
                <textarea
                  value={newCommentText}
                  onChange={(e) => setNewCommentText(e.target.value)}
                  rows={2}
                  placeholder="Añade una sugerencia, por ejemplo: 'Alex, necesitamos una portada más llamativa'..."
                  className="w-full bg-white border border-zinc-200 rounded-xl p-3 text-xs text-zinc-800 placeholder-zinc-400 focus:outline-none focus:ring-1 focus:ring-indigo-650"
                />
                <button
                  type="submit"
                  disabled={!newCommentText.trim()}
                  className="p-3 bg-indigo-650 hover:bg-indigo-700 text-white rounded-xl transition cursor-pointer self-stretch flex items-center justify-center shrink-0 disabled:bg-zinc-200 disabled:text-zinc-450"
                  title="Enviar comentario"
                >
                  <Send size={14} />
                </button>
              </div>
            </form>
          </div>
        )}

        {/* VIEW 5: DRAFT VERSIONS HISTORY */}
        {activeTab === "versions" && (
          <div className="flex flex-col gap-5">
            {/* Header info */}
            <div className="bg-indigo-50/40 p-4 rounded-2xl border border-indigo-150 flex items-start gap-3">
              <History size={18} className="text-indigo-600 shrink-0 mt-0.5" />
              <div>
                <span className="text-[11px] font-bold font-mono text-indigo-700 block uppercase tracking-wide">
                  🕒 Historial de Versiones en la Nube
                </span>
                <p className="text-[11px] text-zinc-500 mt-0.5 leading-normal">
                  Aquí puedes rescatar borradores anteriores guardados en la nube para este contenido. Cada vez que guardas cambios en la agenda, guardamos un respaldo para que no pierdas nada. También puedes capturar snapshots manuales con descripciones personalizadas de tu versión.
                </p>
              </div>
            </div>

            {/* Notification feedback panel */}
            {versionFeedback && (
              <div className="bg-green-50 text-green-800 p-3.5 rounded-xl border border-green-200 text-xs font-medium flex items-center gap-2 animate-fade-in relative shadow-sm">
                <span className="shrink-0">🎉</span>
                <span>{versionFeedback}</span>
              </div>
            )}

            {/* Manual Backup Form */}
            <div className="bg-zinc-50/50 p-4 rounded-2xl border border-zinc-200 flex flex-col gap-3">
              <span className="text-[10px] font-bold font-mono text-zinc-500 uppercase tracking-widest block">
                💾 Capturar Punto de Restauración Manual
              </span>
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  value={customVersionLabel}
                  onChange={(e) => setCustomVersionLabel(e.target.value)}
                  placeholder="Ej: Borrador antes de pulir, versión con gancho alternativo..."
                  className="flex-1 bg-white border border-zinc-250 hover:border-zinc-300 rounded-xl px-3 py-2 text-xs focus:outline-none focus:ring-1 focus:ring-indigo-500"
                />
                <button
                  onClick={handleSaveCustomVersion}
                  disabled={isSavingCustomVersion}
                  className="bg-indigo-650 hover:bg-indigo-700 disabled:bg-zinc-300 text-white font-bold text-xs px-4 py-2 rounded-xl transition flex items-center gap-1.5 justify-center shrink-0 cursor-pointer"
                >
                  <Save size={13} />
                  {isSavingCustomVersion ? "Guardando..." : "Crear Borrador"}
                </button>
              </div>
            </div>

            {/* Version List */}
            <div className="flex flex-col gap-3">
              <span className="text-[10px] font-bold font-mono text-zinc-500 uppercase tracking-widest block">
                📋 Registro de Historial ({versionsList.length} Copias)
              </span>

              {versionsList.length > 0 ? (
                <div className="flex flex-col gap-3.5">
                  {versionsList.map((ver) => {
                    const isExpanded = expandedVersionId === ver.id;
                    const isAuto = ver.versionLabel?.includes("Actualización") || ver.versionLabel?.includes("Autoguardado");
                    return (
                      <div
                        key={ver.id}
                        className="bg-white border border-zinc-200 hover:border-zinc-250 rounded-2xl p-4 flex flex-col gap-3 transition-colors shadow-sm relative"
                      >
                        {/* Header details */}
                        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2 border-b border-zinc-100 pb-2.5">
                          <div className="flex flex-col gap-1.5 max-w-full">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span
                                className={`text-[9px] font-black font-mono px-2 py-0.5 rounded-full select-none ${
                                  !isAuto
                                    ? "bg-indigo-100 text-indigo-750 border border-indigo-200"
                                    : "bg-emerald-105 text-emerald-800 border border-emerald-200"
                                }`}
                              >
                                {isAuto ? "AUTO-RESPALDO" : "CAPTURA MANUAL"}
                              </span>
                              <span className="text-zinc-400 font-mono flex items-center gap-1 text-[10px]">
                                <Clock size={11} /> {ver.savedAt}
                              </span>
                            </div>
                            <h4 className="text-xs font-bold text-zinc-900 leading-snug">
                              {ver.versionLabel}
                            </h4>
                          </div>

                          <div className="flex items-center gap-1.5 sm:self-start shrink-0">
                            <button
                              onClick={() => handleRevertToVersion(ver)}
                              className="bg-indigo-50 hover:bg-indigo-100 text-indigo-750 border border-indigo-150 px-2.5 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1 cursor-pointer"
                              title="Restaurar toda la información del editor a este estado"
                            >
                              <RotateCcw size={12} />
                              Restaurar
                            </button>
                            <button
                              onClick={() => handleDeleteVersion(ver.id)}
                              className="p-1.5 text-zinc-400 hover:text-rose-600 rounded-xl hover:bg-rose-50 transition cursor-pointer"
                              title="Eliminar este registro anterior"
                            >
                              <Trash size={13} />
                            </button>
                          </div>
                        </div>

                        {/* Quick fields summary */}
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 bg-zinc-50/50 p-2.5 rounded-xl border border-zinc-150 text-[10px]">
                          <div>
                            <span className="text-zinc-450 font-mono block">Categoría:</span>
                            <span className="font-bold text-zinc-755 capitalize">{ver.platform} ({ver.format})</span>
                          </div>
                          <div>
                            <span className="text-zinc-450 font-mono block">Título:</span>
                            <span className="font-bold text-zinc-755 truncate block max-w-full" title={ver.title}>
                              {ver.title || "Sin título"}
                            </span>
                          </div>
                          <div>
                            <span className="text-zinc-455 font-mono block">Tono:</span>
                            <span className="font-bold text-zinc-755 truncate block max-w-full" title={ver.tone}>
                              {ver.tone || "General"}
                            </span>
                          </div>
                          <div>
                            <span className="text-zinc-455 font-mono block">Tamaño:</span>
                            <span className="font-bold text-zinc-755">{ver.body?.length || 0} caracteres</span>
                          </div>
                        </div>

                        {/* Collapsible Body Text Display */}
                        <div className="flex flex-col gap-1 text-[11px]">
                          <div className="flex items-center justify-between">
                            <span className="text-zinc-450 font-bold font-mono text-[9px] uppercase tracking-wider">
                              Texto del Borrador:
                            </span>
                            <button
                              onClick={() => setExpandedVersionId(isExpanded ? null : ver.id)}
                              className="text-indigo-650 hover:text-indigo-800 text-[10px] font-bold transition cursor-pointer flex items-center gap-0.5"
                            >
                              {isExpanded ? "Ocultar cuerpo ▲" : "Ver borrador completo ▼"}
                            </button>
                          </div>

                          <div className={`mt-1 rounded-xl p-3 bg-zinc-50 border border-zinc-150 text-xs font-normal whitespace-pre-wrap leading-relaxed ${
                            isExpanded ? "" : "max-h-20 overflow-hidden line-clamp-3 text-zinc-650"
                          }`}>
                            {ver.body || "Sin contenido en el cuerpo del borrador."}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="text-center py-12 bg-zinc-50/50 rounded-2xl border border-dashed border-zinc-200 select-none">
                  <History className="mx-auto text-zinc-300 mb-2" size={24} />
                  <span className="text-[11.5px] block font-bold text-zinc-505">Historial vacío</span>
                  <p className="text-[10px] text-zinc-400 max-w-[280px] mx-auto leading-normal mt-0.5">
                    No hay borradores guardados todavía para esta publicación en la nube. Cuando realices cambios y guardes, o captures un borrador arriba, se listarán en orden descendente.
                  </p>
                </div>
              )}
            </div>
          </div>
        )}

      </div>

      {/* Persistence Drawer Footer */}
      <div className="bg-white border-t border-zinc-100 p-3 sm:p-6 flex flex-col gap-4">
        {/* SECCIÓN DE ETIQUETAS (TAGS) */}
        <div className="border-b border-zinc-100 pb-4">
          <label className="text-[10px] font-extrabold font-mono text-zinc-400 block uppercase tracking-wider mb-2">
            🏷️ Etiquetas del Contenido (Tags)
          </label>
          <div className="flex flex-wrap items-center gap-2">
            {/* Active Tags */}
            {tags.map((tag) => (
              <span
                key={tag}
                className="inline-flex items-center gap-1 bg-indigo-50 text-indigo-700 text-[10.5px] font-bold px-2 py-1 rounded-lg border border-indigo-150 animate-in zoom-in-95 duration-100 select-none"
              >
                #{tag}
                <button
                  type="button"
                  onClick={() => handleRemoveTag(tag)}
                  className="p-0.5 hover:bg-indigo-100 rounded text-indigo-500 hover:text-indigo-800 transition text-[9px] font-bold font-mono cursor-pointer"
                  title="Eliminar etiqueta"
                >
                  &times;
                </button>
              </span>
            ))}
            
            {/* Input to add tag */}
            <div className="flex items-center gap-1">
              <input
                type="text"
                placeholder="Nueva etiqueta..."
                value={newTagInput}
                onChange={(e) => setNewTagInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    handleAddTag();
                  }
                }}
                className="bg-zinc-50 border border-zinc-200 hover:border-zinc-300 rounded-lg px-2 py-1 text-xs text-zinc-800 placeholder-zinc-400 focus:outline-none focus:ring-1 focus:ring-indigo-500 w-32"
              />
              <button
                type="button"
                onClick={handleAddTag}
                className="px-2.5 py-1 bg-zinc-200 hover:bg-zinc-300 text-zinc-700 font-bold text-xs rounded-lg transition cursor-pointer"
                title="Añadir etiqueta"
              >
                +
              </button>
            </div>
          </div>
          
          {/* Preset / Suggestions tags */}
          <div className="flex items-center gap-1.5 mt-2.5 overflow-x-auto pb-1">
            <span className="text-[9px] font-black text-zinc-400 uppercase tracking-widest mr-1">Rápidos:</span>
            {["Campañas", "Tutorial", "Anuncio", "Noticias", "Inspirar", "Personal", "Negocios"].map((preset) => {
              const isSelected = tags.includes(preset);
              return (
                <button
                  key={preset}
                  type="button"
                  onClick={() => isSelected ? handleRemoveTag(preset) : handleAddTagValue(preset)}
                  className={`text-[9.5px] font-semibold px-2 py-0.5 rounded-md transition border select-none cursor-pointer ${
                    isSelected
                      ? "bg-indigo-600 text-white border-indigo-650"
                      : "bg-zinc-50 text-zinc-650 border-zinc-200 hover:bg-zinc-100"
                  }`}
                >
                  {preset}
                </button>
              );
            })}
          </div>

          {/* SEO & Auto Keyword Tags Analyzer */}
          <div id="seo-keyword-tags-analyzer" className="mt-4 bg-zinc-50 rounded-2xl border border-zinc-150 p-4 animate-in fade-in duration-200">
            <div className="flex items-center justify-between gap-2 mb-3">
              <div className="flex items-center gap-1.5">
                <span className="text-[10px] font-black font-mono text-indigo-600 uppercase tracking-widest flex items-center gap-1">
                  🔍 SEO & Palabras Clave AI:
                </span>
                {isAnalyzingKeywords && (
                  <div className="flex items-center gap-1 text-[10px] font-bold font-mono text-indigo-500 animate-pulse">
                    <RefreshCw size={10} className="animate-spin text-indigo-500" />
                    <span>Analizando...</span>
                  </div>
                )}
              </div>

              {body && body.trim() && (
                <button
                  type="button"
                  onClick={() => handleAnalyzeKeywords(body)}
                  disabled={isAnalyzingKeywords}
                  className="px-2 py-0.5 bg-white hover:bg-zinc-100 border border-zinc-200 text-[9.5px] font-extrabold text-zinc-650 hover:text-zinc-800 transition flex items-center gap-1 cursor-pointer rounded-md shadow-3xs active:scale-95"
                  title="Actualizar análisis de palabras clave y SEO"
                >
                  <RefreshCw size={8} className={isAnalyzingKeywords ? "animate-spin" : ""} />
                  Reanalizar
                </button>
              )}
            </div>

            {keywordsAnalysisError && (
              <div className="text-[10px] text-rose-500 font-bold font-mono mb-2">
                ⚠️ {keywordsAnalysisError}
              </div>
            )}

            {!body || !body.trim() ? (
              <p className="text-[11px] text-zinc-400 font-medium italic">
                Escribe en el borrador para que la IA escanee las palabras clave y te sugiera etiquetas (tags) automáticamente.
              </p>
            ) : seoKeywordsAnalysis ? (
              <div className="flex flex-col gap-3.5">
                {/* Score and Suggestions overview */}
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-center bg-white border border-zinc-150 p-3 rounded-xl shadow-3xs">
                  {/* Score circle gauge */}
                  <div className="col-span-1 flex flex-col items-center justify-center border-r border-zinc-100 pr-2 last:border-0">
                    <span className="text-[9px] font-black font-mono text-zinc-400 uppercase tracking-tight">Puntaje SEO</span>
                    <div className="relative flex items-center justify-center mt-1">
                      <span className={`text-xl font-black font-mono tracking-tighter ${
                        seoKeywordsAnalysis.seoScore >= 80 
                          ? "text-emerald-600" 
                          : seoKeywordsAnalysis.seoScore >= 50 
                          ? "text-amber-500" 
                          : "text-rose-500"
                      }`}>
                        {seoKeywordsAnalysis.seoScore}
                        <span className="text-xs text-zinc-400 font-normal">/100</span>
                      </span>
                    </div>
                  </div>

                  {/* Suggestion text paragraph */}
                  <div className="col-span-1 sm:col-span-3 text-left">
                    <span className="text-[8.5px] font-black font-mono text-zinc-400 uppercase tracking-wider block">Recomendación Estratégica</span>
                    <p className="text-[11px] text-zinc-650 font-medium leading-relaxed mt-0.5">
                      {seoKeywordsAnalysis.seoSuggestions}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* Left: Dynamic Word Frequency Panel */}
                  <div className="flex flex-col gap-2">
                    <span className="text-[9px] font-black font-mono text-zinc-450 uppercase tracking-wider">
                      📊 Palabras Clave Más Frecuentes:
                    </span>
                    
                    {seoKeywordsAnalysis.frequentKeywords && seoKeywordsAnalysis.frequentKeywords.length > 0 ? (
                      <div className="flex flex-col gap-1.5 bg-white border border-zinc-150 p-2 text-left rounded-xl max-h-36 overflow-y-auto">
                        {seoKeywordsAnalysis.frequentKeywords.slice(0, 6).map((kw, idx) => {
                          const maxCount = Math.max(...seoKeywordsAnalysis.frequentKeywords.map(k => k.count), 1);
                          const percentage = Math.min(100, Math.floor((kw.count / maxCount) * 100));
                          const isAlreadyAdded = tags.some(t => t.toLowerCase() === kw.word.toLowerCase());

                          return (
                            <button
                              key={idx}
                              type="button"
                              onClick={() => {
                                if (isAlreadyAdded) {
                                  const matchingTag = tags.find(t => t.toLowerCase() === kw.word.toLowerCase());
                                  if (matchingTag) {
                                    handleRemoveTag(matchingTag);
                                  }
                                } else {
                                  handleAddTagValue(kw.word);
                                }
                              }}
                              className="group w-full flex flex-col gap-0.5 p-1.5 hover:bg-zinc-50 rounded-lg border border-transparent hover:border-zinc-150 text-left cursor-pointer transition duration-150 select-none active:scale-98"
                              title={isAlreadyAdded ? "Quitar del post" : "Haga clic para insertar esta palabra clave como etiqueta / metadato"}
                            >
                              <div className="flex justify-between items-center text-[10.5px]">
                                <span className={`font-bold font-sans flex items-center gap-1 ${
                                  isAlreadyAdded ? "text-emerald-700 font-extrabold" : "text-zinc-800"
                                }`}>
                                  🔑 {kw.word}
                                  {isAlreadyAdded && (
                                    <span className="text-[8px] px-1 py-0.2 bg-emerald-100 text-emerald-800 rounded font-black uppercase tracking-wider font-mono">
                                      Activo
                                    </span>
                                  )}
                                </span>
                                <span className="text-[9px] font-mono text-zinc-400 group-hover:text-indigo-600 font-bold transition flex items-center gap-0.5">
                                  {isAlreadyAdded ? "Quitar ✓" : "Insertar +"}
                                </span>
                              </div>
                              <div className="w-full bg-zinc-100 h-1 rounded-full overflow-hidden mt-1">
                                <div 
                                  className={`h-full rounded-full transition-all duration-300 ${
                                    isAlreadyAdded ? "bg-emerald-500" : "bg-indigo-500"
                                  }`}
                                  style={{ width: `${percentage}%` }}
                                />
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    ) : (
                      <span className="text-[10px] text-zinc-400 italic">No se detectaron palabras clave significativas.</span>
                    )}
                  </div>

                  {/* Right: Suggested Tags with Click to Add functionality */}
                  <div className="flex flex-col gap-2">
                    <span className="text-[9px] font-black font-mono text-zinc-450 uppercase tracking-wider">
                      🎯 Etiquetas Sugeridas automáticamente:
                    </span>

                    {seoKeywordsAnalysis.suggestedTags && seoKeywordsAnalysis.suggestedTags.length > 0 ? (
                      <div className="flex flex-wrap gap-2 p-2.5 bg-white border border-zinc-150 rounded-xl min-h-[90px] content-start">
                        {seoKeywordsAnalysis.suggestedTags.map((tag) => {
                          const cleanedTag = tag.trim().replace(/#/g, "");
                          const isAlreadyAdded = tags.some(t => t.toLowerCase() === cleanedTag.toLowerCase());

                          return (
                            <button
                              key={tag}
                              type="button"
                              onClick={() => {
                                if (isAlreadyAdded) {
                                  // Remove if already added
                                  const matchingTag = tags.find(t => t.toLowerCase() === cleanedTag.toLowerCase());
                                  if (matchingTag) {
                                    handleRemoveTag(matchingTag);
                                  }
                                } else {
                                  handleAddTagValue(cleanedTag);
                                }
                              }}
                              className={`px-2.5 py-1.5 text-[10px] font-bold rounded-lg border transition duration-150 flex items-center gap-1 select-none cursor-pointer ${
                                isAlreadyAdded 
                                  ? "bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100" 
                                  : "bg-indigo-50 text-indigo-700 border-indigo-150 hover:bg-indigo-100"
                              }`}
                              title={isAlreadyAdded ? "Quitar esta etiqueta" : "Añadir a mi lista de etiquetas"}
                            >
                              <span>#{cleanedTag}</span>
                              <span className="text-[9px] font-mono opacity-80">
                                {isAlreadyAdded ? "✓" : "+"}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    ) : (
                      <span className="text-[10px] text-zinc-400 italic">No se pudieron sugerir etiquetas. Escribe más texto en el borrador.</span>
                    )}
                  </div>
                </div>
              </div>
            ) : (
              <div className="flex items-center gap-2 text-zinc-500 font-medium">
                <RefreshCw size={12} className="animate-spin text-zinc-400" />
                <span className="text-[11px]">Inicializando sugerencias de SEO para tu borrador...</span>
              </div>
            )}
          </div>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-3.5 sm:gap-5 items-end">
          
          {/* ETAPA / ESTADO */}
          <div className="flex flex-col">
            <label className="text-[10px] font-extrabold font-mono text-zinc-400 block uppercase tracking-wider mb-2">
              🚥 Etapa / Estado
            </label>
            <select
              value={status}
              onChange={(e) => handleStatusChange(e.target.value as ContentItem["status"])}
              className="w-full bg-zinc-50 border border-zinc-200 hover:border-zinc-300 hover:bg-zinc-100 text-zinc-800 text-xs px-3 py-2.5 rounded-xl focus:outline-none focus:ring-1 focus:ring-indigo-600 transition duration-150 cursor-pointer font-bold"
            >
              <option value="idea">💡 Solo Idea</option>
              <option value="researching">🔬 Investigando</option>
              <option value="drafted">✍️ Redactado</option>
              <option value="needs_review">⚠️ Necesita Revisión</option>
              <option value="scheduled">📅 Programado</option>
              <option value="published">🚀 Publicado</option>
            </select>
          </div>

          {/* RESPONSABLE */}
          <div className="flex flex-col">
            <label className="text-[10px] font-extrabold font-mono text-zinc-400 block uppercase tracking-wider mb-2">
              👤 Responsable
            </label>
            <select
              value={assignedTo}
              onChange={(e) => setAssignedTo(e.target.value)}
              className="w-full bg-zinc-50 border border-zinc-200 hover:border-zinc-300 hover:bg-zinc-100 text-zinc-800 text-xs px-3 py-2.5 rounded-xl focus:outline-none focus:ring-1 focus:ring-indigo-600 transition duration-150 cursor-pointer font-bold"
            >
              <option value="">👤 Sin Asignar</option>
              {(teamMembers || [
                "Sofi (Copywriter)",
                "Alex (Designer)",
                "Martín (Video Editor)",
                "Lucía (Social Lead)",
                "Edu (Growth Marketing)"
              ]).map((member) => (
                <option key={member} value={member}>
                  {member}
                </option>
              ))}
            </select>
          </div>

          {/* CANAL / MARCA */}
          <div className="flex flex-col relative">
            <label className="text-[10px] font-extrabold font-mono text-zinc-400 block uppercase tracking-wider mb-2 flex items-center justify-between">
              <span>🎯 Canal / Marca</span>
              <button
                type="button"
                onClick={() => setShowQuickChannelForm(!showQuickChannelForm)}
                className={`text-[9px] px-1.5 py-0.5 rounded transition font-bold font-sans cursor-pointer ${
                  showQuickChannelForm 
                    ? "bg-indigo-600 text-white" 
                    : "bg-indigo-50 text-indigo-700 hover:bg-indigo-100"
                }`}
                title="Añadir nuevo canal"
              >
                + Añadir
              </button>
            </label>
            
            <div className="flex items-center gap-1">
              <select
                value={channelId}
                onChange={(e) => setChannelId(e.target.value)}
                className="w-full bg-zinc-50 border border-zinc-200 hover:border-zinc-300 hover:bg-zinc-100 text-zinc-800 text-xs px-3 py-2.5 rounded-xl focus:outline-none focus:ring-1 focus:ring-indigo-600 transition duration-150 cursor-pointer font-bold"
              >
                <option value="">✨ Multi-canal / General</option>
                {(channels || []).map((chan) => (
                  <option key={chan.id} value={chan.id}>
                    {chan.name}
                  </option>
                ))}
              </select>
            </div>

            {showQuickChannelForm && (
              <div className="absolute bottom-full left-0 right-0 mb-2 bg-white border border-zinc-200 rounded-2xl p-3.5 flex flex-col gap-2.5 shadow-xl z-50 animate-in slide-in-from-bottom-2 duration-150">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-extrabold uppercase tracking-wider text-indigo-600">Crear Nuevo Canal</span>
                  <button 
                    type="button"
                    onClick={() => setShowQuickChannelForm(false)} 
                    className="text-zinc-400 hover:text-zinc-650 text-xs font-bold font-mono"
                  >
                    &times;
                  </button>
                </div>
                <div className="flex flex-col gap-1">
                  <input
                    type="text"
                    value={quickChannelName}
                    onChange={(e) => setQuickChannelName(e.target.value)}
                    placeholder="Nombre del canal/marca"
                    className="w-full bg-white border border-zinc-250 rounded-lg px-2.5 py-1.5 text-xs text-zinc-800 placeholder-zinc-450 focus:outline-none focus:ring-1 focus:ring-indigo-600 duration-150 shadow-inner"
                  />
                </div>
                <div className="flex gap-2 items-center">
                  <select
                    value={quickChannelColor}
                    onChange={(e) => setQuickChannelColor(e.target.value)}
                    className="flex-1 bg-zinc-50 border border-zinc-200 rounded-lg px-2 py-1.5 text-[11px] text-zinc-750 font-sans cursor-pointer focus:outline-none"
                  >
                    <option value="indigo">Indigo/Azul</option>
                    <option value="sky">Sky/Celeste</option>
                    <option value="amber">Ámbar/Naranja</option>
                    <option value="emerald">Merld/Verde</option>
                    <option value="rose">Rose/Coral</option>
                    <option value="purple">Violeta/Púrpura</option>
                    <option value="red">Carmesí/Rojo</option>
                  </select>
                  <button
                    type="button"
                    onClick={handleCreateChannelQuick}
                    className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold text-[11px] rounded-lg shadow-sm transition shrink-0 cursor-pointer"
                  >
                    Guardar
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* GUARDAR CAMBIOS */}
          <div className="flex flex-col gap-2.5">
            {activeItem && (
              <div className="bg-indigo-50/50 border border-indigo-100 rounded-2xl p-3.5 text-left flex flex-col gap-2.5">
                <div>
                  <h4 className="text-[11px] font-black text-indigo-950 flex items-center gap-1 leading-none">
                    <Zap size={13} className="text-indigo-650 animate-pulse animate-duration-1500" />
                    Auto-Publicación Directa
                  </h4>
                  <p className="text-[10px] text-zinc-500 mt-1 font-medium leading-relaxed">
                    Sube y publica este post de inmediato en tu cuenta de <strong>{platform.toUpperCase()}</strong> usando nuestro motor de subidas.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    const activeUser = currentUser;
                    let activeAcc: any = null;
                    if (!activeUser) {
                      const savedAcc = localStorage.getItem("planner_connected_accounts");
                      const accountsList = savedAcc ? JSON.parse(savedAcc) : [];
                      activeAcc = accountsList.find((a: any) => a.platform === platform && a.isEnabled) || null;
                    }

                    try {
                      const confirmPub = window.confirm(`¿Quieres iniciar la subida y publicación real en ${platform.toUpperCase()} ahora mismo?`);
                      if (!confirmPub) return;

                      // Si el usuario está autenticado, el backend resuelve y descifra sus credenciales
                      // directamente desde Neon (sin fallback silencioso a token DEMO).
                      const mediaPayload: Record<string, string | undefined> = {};
                      if (platform === "instagram" && imageUrl && /^https?:\/\//i.test(imageUrl)) {
                        mediaPayload.imageUrl = imageUrl;
                      } else if ((platform === "youtube" || platform === "tiktok") && activeItem.videoBytes) {
                        mediaPayload.videoBytes = activeItem.videoBytes;
                      }

                      const response = await apiFetch("/api/publish-content", {
                        method: "POST",
                        body: JSON.stringify({
                          itemId: activeItem.id,
                          title: title,
                          body: body,
                          platform: platform,
                          format: format,
                          credentials: activeUser ? undefined : (activeAcc?.credentials || null),
                          accountName: activeAcc?.channelName || undefined,
                          ...mediaPayload,
                        })
                      });
                      
                      const resData = await response.json();
                      if (!response.ok) {
                        throw new Error(resData.message || resData.error || "Error de red al subir.");
                      }
                      
                      alert(`🚀 ¡Publicado exitosamente! ID de Publicación: ${resData.publicationId}\n\nDetalles: ${resData.details}`);
                      
                      // Log direct success
                      await addPublishingLog(activeUser, {
                        itemId: activeItem.id,
                        postTitle: title || "Sin título",
                        platform: platform,
                        status: "success",
                        message: `Publicación directa exitosa desde el creador de contenido.`,
                        publicationId: resData.publicationId || "API_SUCCESS_OK",
                        technicalDetails: JSON.stringify(resData, null, 2),
                        accountName: activeAcc?.channelName || "Cuenta Conectada"
                      });

                      const currentFramework = frameworks.find(f => f.id === frameworkId);
                      const updated = {
                        ...activeItem,
                        title,
                        idea,
                        platform,
                        format,
                        tone,
                        framework: currentFramework ? currentFramework.name : activeItem.framework,
                        date: selectedDate,
                        time: scheduledTime,
                        body,
                        imagePrompt,
                        imageBytes: imageUrl,
                        tips,
                        titleOptions,
                        tags,
                        status: "published" as const,
                      };
                      onSaveItem(updated);
                      onClose();
                    } catch (err: any) {
                      alert(`⚠️ Error de Auto-Subida:\n${err.message}\n\nConfigura tus credenciales reales en la pestaña 'Cuentas y Auto-Subida 🔌'.`);
                      
                      // Log direct failure
                      await addPublishingLog(activeUser, {
                        itemId: activeItem.id,
                        postTitle: title || "Sin título",
                        platform: platform,
                        status: "error",
                        message: `Fallo en publicación directa desde creador: ${err.message}`,
                        technicalDetails: err.stack || String(err),
                        accountName: activeAcc?.channelName || "Canal Demo"
                      });
                    }
                  }}
                  className="w-full bg-indigo-650 hover:bg-indigo-750 text-white font-black text-[10.5px] py-2 px-3 rounded-xl transition cursor-pointer flex items-center justify-center gap-1 shadow-3xs"
                >
                  <Zap size={11} />
                  <span>Publicar Ahora en {platform.toUpperCase()} ⚡</span>
                </button>
              </div>
            )}

            <button
              onClick={handleSave}
              className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs py-3 px-4 rounded-xl flex items-center justify-center gap-1.5 cursor-pointer transition shadow hover:shadow-md hover:scale-[1.01] active:scale-[0.99] duration-150"
            >
              <Save size={14} />
              {activeItem ? "Guardar Cambios" : "Guardar en Agenda"}
            </button>
          </div>

        </div>
      </div>

      {showTagSuggestionModal && (
        <div className="fixed inset-0 bg-zinc-950/70 backdrop-blur-xs flex items-center justify-center p-4 z-[9999] animate-in fade-in duration-150">
          <div className="bg-white border border-zinc-200 rounded-3xl max-w-md w-full p-6 shadow-2xl animate-in zoom-in-95 duration-150 flex flex-col gap-4.5 text-left">
            <div className="flex items-start gap-3">
              <div className="p-3 bg-indigo-50 text-indigo-700 rounded-2xl border border-indigo-100 shrink-0">
                <Sparkles size={22} className="text-indigo-600 animate-pulse animate-duration-1000" />
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="text-sm font-black text-zinc-900 leading-snug">
                  ✨ ¿Deseas agregar etiquetas de IA antes de guardar?
                </h3>
                <p className="text-[11px] text-zinc-500 mt-1">
                  Gemini analizó tu borrador y seleccionó las etiquetas más relevantes para mejorar el SEO y alcance orgánico de tu publicación.
                </p>
              </div>
            </div>

            {isLoadingTagsBeforeSave ? (
              <div className="py-8 flex flex-col items-center justify-center gap-3">
                <RefreshCw size={24} className="animate-spin text-indigo-600" />
                <span className="text-xs font-bold text-indigo-500 font-mono animate-pulse">
                  Generando sugerencias con Gemini...
                </span>
              </div>
            ) : (
              <div className="flex flex-col gap-4">
                <div className="bg-zinc-50 border border-zinc-150 p-4 rounded-2xl flex flex-col gap-2.5">
                  <span className="text-[9px] font-black font-mono text-zinc-400 block uppercase tracking-wider">
                    Etiquetas sugeridas (Haz clic para alternar):
                  </span>
                  {suggestedTagsBeforeSave.length > 0 ? (
                    <div className="flex flex-wrap gap-2">
                      {suggestedTagsBeforeSave.map((tag) => {
                        const cleaned = tag.trim().replace(/#/g, "");
                        const isSelected = selectedSuggestedTags.includes(cleaned);
                        return (
                          <button
                            key={tag}
                            type="button"
                            onClick={() => {
                              if (isSelected) {
                                setSelectedSuggestedTags(prev => prev.filter(t => t !== cleaned));
                              } else {
                                setSelectedSuggestedTags(prev => [...prev, cleaned]);
                              }
                            }}
                            className={`px-3 py-1.5 text-xs font-extrabold rounded-xl border transition-all flex items-center gap-1 select-none cursor-pointer ${
                              isSelected
                                ? "bg-indigo-600 border-indigo-700 text-white shadow-3xs"
                                : "bg-white hover:bg-zinc-100 border-zinc-250 text-zinc-700 hover:border-zinc-350"
                            }`}
                          >
                            <span>#{cleaned}</span>
                            <span className="text-[10px] font-mono opacity-80">
                              {isSelected ? "✓" : "+"}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  ) : (
                    <p className="text-xs text-zinc-400 italic">No se pudieron generar sugerencias en este momento.</p>
                  )}
                </div>

                <div className="text-[10px] text-zinc-500 leading-normal bg-indigo-50/25 border border-indigo-100/30 p-2.5 rounded-lg flex items-start gap-1.5">
                  <span className="text-indigo-600 block shrink-0">💡</span>
                  <span>Las etiquetas ayudan al algoritmo de <strong>{platform.toUpperCase()}</strong> a clasificar tu publicación de forma orgánica.</span>
                </div>
              </div>
            )}

            <div className="flex flex-col sm:flex-row gap-2.5 mt-2 pt-2 border-t border-zinc-100">
              <button
                type="button"
                onClick={() => {
                  setHasSkippedTagSuggestions(true);
                  setShowTagSuggestionModal(false);
                  handleSave(true);
                }}
                className="flex-1 py-2.5 px-3 bg-zinc-100 hover:bg-zinc-200 text-zinc-700 font-bold text-xs rounded-xl transition cursor-pointer text-center"
              >
                Ignorar y Guardar
              </button>
              <button
                type="button"
                disabled={isLoadingTagsBeforeSave}
                onClick={handleConfirmAndSaveWithTags}
                className={`flex-1 py-2.5 px-3 text-white font-bold text-xs rounded-xl transition flex items-center justify-center gap-1.5 cursor-pointer border ${
                  isLoadingTagsBeforeSave
                    ? "bg-indigo-300 border-indigo-400 cursor-not-allowed"
                    : "bg-indigo-600 hover:bg-indigo-700 border-indigo-700 text-white-important"
                }`}
              >
                <Check size={13} />
                Agregar y Guardar
              </button>
            </div>
          </div>
        </div>
      )}

      {showTemplateModal && (
        <div className="fixed inset-0 bg-zinc-950/75 backdrop-blur-xs flex items-center justify-center p-4 z-[9999] animate-in fade-in duration-150">
          <div className="bg-white border border-zinc-200 rounded-3xl max-w-4xl w-full h-[85vh] md:h-[650px] shadow-2xl animate-in zoom-in-95 duration-150 flex flex-col overflow-hidden text-left">
            
            {/* Modal Header */}
            <div className="bg-zinc-50 border-b border-zinc-250 p-4 md:px-6 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="p-2 bg-indigo-50 text-indigo-700 rounded-xl border border-indigo-150">
                  <FileText size={18} className="text-indigo-600" />
                </div>
                <div>
                  <h3 className="text-sm font-black text-zinc-905 leading-none">
                    🎯 Biblioteca de Plantillas de Contenido
                  </h3>
                  <p className="text-[11px] text-zinc-500 mt-1 font-medium">
                    Carga estructuras predefinidas de alto enganche orgánico directamente en tu borrador.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowTemplateModal(false)}
                className="text-zinc-400 hover:text-zinc-650 text-lg font-black font-mono px-2 py-1 leading-none hover:bg-zinc-100 rounded-lg cursor-pointer transition"
              >
                &times;
              </button>
            </div>

            {/* Filter Categories Bar */}
            <div className="bg-white border-b border-zinc-150 px-6 py-2.5 flex items-center gap-1.5 overflow-x-auto flex-wrap sm:flex-nowrap">
              <span className="text-[10px] font-black font-mono uppercase tracking-wider text-zinc-400 mr-2 shrink-0 select-none">
                Filtrar Canal:
              </span>
              {[
                { id: "all", label: "🌐 Todos" },
                { id: "linkedin", label: "💼 LinkedIn" },
                { id: "twitter", label: "X / Twitter" },
                { id: "youtube", label: "🎬 YouTube" },
                { id: "blog", label: "📝 Blog" }
              ].map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setSelectedTemplateCategory(cat.id)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all border shrink-0 cursor-pointer ${
                    selectedTemplateCategory === cat.id
                      ? "bg-indigo-600 border-indigo-700 text-white shadow-3xs hover:bg-indigo-700 hover:text-white"
                      : "bg-zinc-50 hover:bg-zinc-100 border-zinc-200 text-zinc-650 hover:text-zinc-900"
                  }`}
                >
                  {cat.label}
                </button>
              ))}
            </div>

            {/* Grid Area */}
            <div className="flex-1 grid grid-cols-1 md:grid-cols-12 min-h-0 overflow-hidden">
              
              {/* Left Column: Template Cards List (Spans 5 of 12 columns) */}
              <div className="md:col-span-5 border-r border-zinc-150 overflow-y-auto p-4 flex flex-col gap-2.5 bg-zinc-50/40">
                {(() => {
                  const filtered = CONTENT_TEMPLATES.filter(
                    (t) =>
                      selectedTemplateCategory === "all" ||
                      t.category === selectedTemplateCategory
                  );

                  if (filtered.length === 0) {
                    return (
                      <div className="py-12 px-4 text-center flex flex-col items-center justify-center gap-2">
                        <span className="text-2xl">⚠️</span>
                        <p className="text-xs text-zinc-500 font-bold">No hay plantillas en esta categoría.</p>
                      </div>
                    );
                  }

                  return filtered.map((tpl) => {
                    const isSelected = selectedTemplateId === tpl.id;
                    return (
                      <button
                        key={tpl.id}
                        type="button"
                        onClick={() => setSelectedTemplateId(tpl.id)}
                        className={`p-3.5 rounded-2xl text-left border cursor-pointer flex gap-3 transition ${
                          isSelected
                            ? "bg-indigo-50 border-indigo-250 ring-1 ring-indigo-200/50"
                            : "bg-white hover:bg-zinc-100/50 border-zinc-200 hover:border-zinc-250"
                        }`}
                      >
                        <span className="text-xl shrink-0 p-1 bg-white rounded-xl shadow-3xs border border-zinc-100 flex items-center justify-center w-10 h-10">
                          {tpl.icon}
                        </span>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between gap-1.5">
                            <span className="text-xs font-extrabold text-zinc-900 truncate">
                              {tpl.name}
                            </span>
                            <span className="text-[9px] uppercase font-mono font-bold tracking-wider px-1.5 py-0.5 rounded bg-zinc-100 text-zinc-650 border border-zinc-200 shrink-0">
                              {tpl.category}
                            </span>
                          </div>
                          <p className="text-[10.5px] text-zinc-550 line-clamp-2 mt-1 leading-snug font-medium border-0">
                            {tpl.description}
                          </p>
                        </div>
                      </button>
                    );
                  });
                })()}
              </div>

              {/* Right Column: Template Preview Pane (Spans 7 of 12 columns) */}
              <div className="md:col-span-7 flex flex-col min-h-0 bg-white">
                {(() => {
                  const activeTpl = CONTENT_TEMPLATES.find((t) => t.id === selectedTemplateId);
                  if (!activeTpl) {
                    return (
                      <div className="flex-1 flex flex-col items-center justify-center text-zinc-400 p-8 text-center italic text-xs">
                        Selecciona una plantilla de la izquierda para previsualizar su estructura de redacción.
                      </div>
                    );
                  }

                  return (
                    <div className="flex-1 flex flex-col min-h-0">
                      
                      {/* Active Preview Header */}
                      <div className="p-4 border-b border-zinc-150 bg-zinc-50/10 flex items-center justify-between gap-3 shrink-0 text-left">
                        <div>
                          <div className="flex items-center gap-1.5">
                            <span className="text-base">{activeTpl.icon}</span>
                            <h4 className="text-xs font-black text-zinc-900">
                              {activeTpl.name}
                            </h4>
                          </div>
                          <p className="text-[10px] text-zinc-500 mt-0.5 leading-tight font-medium">
                            Previsualización de la estructura sugerida.
                          </p>
                        </div>
                        <span className="text-[9.5px] font-mono bg-amber-50 text-amber-800 border border-amber-200 px-2 py-0.5 rounded-md font-bold">
                          Estructura Estratégica
                        </span>
                      </div>

                      {/* Scrollable Preview Code Box */}
                      <div className="flex-1 overflow-y-auto p-4 md:p-6 bg-zinc-50/20 text-left">
                        <pre className="font-sans text-xs text-zinc-800 whitespace-pre-wrap leading-relaxed bg-white p-4.5 rounded-2xl border border-zinc-150 shadow-3xs max-w-full">
                          {activeTpl.body}
                        </pre>
                      </div>

                      {/* Modal Footer Controls */}
                      <div className="p-4 border-t border-zinc-150 bg-zinc-50/50 flex flex-col sm:flex-row items-center justify-end gap-2.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            setBody(prev => prev ? `${prev}\n\n${activeTpl.body}` : activeTpl.body);
                            setShowTemplateModal(false);
                          }}
                          className="w-full sm:w-auto px-4 py-2.5 bg-white hover:bg-zinc-100 text-zinc-750 font-extrabold text-xs rounded-xl transition-all cursor-pointer text-center border border-zinc-250 shadow-3xs"
                        >
                          Añadir al Final del Borrador
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            if (body.trim() && !window.confirm("¿Estás seguro de que deseas reemplazar el borrador actual? Cualquier cambio no guardado se perderá.")) {
                              return;
                            }
                            setBody(activeTpl.body);
                            setShowTemplateModal(false);
                          }}
                          className="w-full sm:w-auto px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded-xl flex items-center justify-center gap-1.5 transition-all text-white-important cursor-pointer shadow-3xs hover:shadow-2xs active:scale-98"
                        >
                          <Check size={13} />
                          Reemplazar Borrador Actual
                        </button>
                      </div>

                    </div>
                  );
                })()}
              </div>

            </div>

          </div>
        </div>
      )}

    </div>
  );
}

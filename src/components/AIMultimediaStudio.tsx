import React, { useState, useRef, useEffect } from "react";
import { 
  Sparkles, 
  Mic, 
  Volume2, 
  RefreshCw, 
  Calendar, 
  Image as ImageIcon,
  Clock, 
  CheckCircle, 
  AlertCircle,
  Copy,
  ChevronRight,
  Download,
  Trash2,
  Users,
  Layers,
  ArrowRight,
  Sparkle,
  Upload,
  UploadCloud,
  FileImage,
  Tag,
  Smile,
  Check
} from "lucide-react";
import { Platform, Format, ContentItem, MediaAsset, ContentChannel } from "../types";
import { apiFetch, createUniqueId } from "../api-client";

interface AIMultimediaStudioProps {
  onAddMultipleItems: (items: ContentItem[]) => void;
  onAddAsset: (prompt: string, url: string) => void;
  channels: ContentChannel[];
  activeChannelId: string;
  teamMembers: string[];
  mediaAssets: MediaAsset[];
  setToast: (toast: { message: string; type: "info" | "success" } | null) => void;
}

export default function AIMultimediaStudio({
  onAddMultipleItems,
  onAddAsset,
  channels,
  activeChannelId,
  teamMembers,
  mediaAssets,
  setToast
}: AIMultimediaStudioProps) {
  const [activeTab, setActiveTab] = useState<"voice" | "images">("voice");

  // Voice Planner state
  const [isRecording, setIsRecording] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [transcription, setTranscription] = useState("");
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [transcribeError, setTranscribeError] = useState("");
  const [campaignTone, setCampaignTone] = useState("Inspirador y Cercano");
  const [selectedCampaignChannel, setSelectedCampaignChannel] = useState(channels[0]?.id || "canal-personal");
  const [campaignAssignee, setCampaignAssignee] = useState(teamMembers[0] || "Todos");

  const [isGeneratingCampaign, setIsGeneratingCampaign] = useState(false);
  const [campaignError, setCampaignError] = useState("");
  const [generatedCampaign, setGeneratedCampaign] = useState<any[]>([]);

  // Voice Command Mode states
  const [voiceMode, setVoiceMode] = useState<"command" | "campaign">("command");
  const [isProcessingCommand, setIsProcessingCommand] = useState(false);
  const [commandResult, setCommandResult] = useState<any | null>(null);
  const [commandError, setCommandError] = useState("");

  // Mic references
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  // Advanced Image Generation & Editing States
  const [imagePrompt, setImagePrompt] = useState("");
  const [aspectRatio, setAspectRatio] = useState("1:1");
  const [isGeneratingImage, setIsGeneratingImage] = useState(false);
  const [generatedImageUrl, setGeneratedImageUrl] = useState("");
  const [imageEngineError, setImageEngineError] = useState("");
  
  // Custom edit image state
  const [selectedSourceImage, setSelectedSourceImage] = useState<string>("");
  const [sourceImageMimeType, setSourceImageMimeType] = useState<string>("");
  const [editInstructionMode, setEditInstructionMode] = useState(false);

  // Audio recording timer helper
  useEffect(() => {
    if (isRecording) {
      timerRef.current = setInterval(() => {
        setRecordingSeconds(prev => prev + 1);
      }, 1000);
    } else {
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
      setRecordingSeconds(0);
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isRecording]);

  const startVoiceRecording = async () => {
    audioChunksRef.current = [];
    setTranscribeError("");
    setTranscription("");
    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        throw new Error("El navegador no soporta captura de audio mediante micrófono.");
      }

      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstop = async () => {
        const detectedMime =
          mediaRecorder.mimeType ||
          audioChunksRef.current[0]?.type ||
          "audio/webm";
        const audioBlob = new Blob(audioChunksRef.current, { type: detectedMime });
        try {
          await handleAudioTranscribe(audioBlob);
        } finally {
          // Stop all track nodes even if transcription fails
          stream.getTracks().forEach(track => track.stop());
        }
      };

      mediaRecorder.start();
      setIsRecording(true);
      setToast({
        message: "🎙️ Grabación iniciada. ¡Cuéntanos tu idea para la campaña!",
        type: "info"
      });
    } catch (err: any) {
      console.error("Mic access denied or error:", err);
      setTranscribeError(err.message || "Error al acceder al micrófono. Verifica los permisos de la pestaña.");
      setToast({
        message: "❌ Error: Permitir acceso al micrófono en la esquina superior.",
        type: "info"
      });
    }
  };

  const stopVoiceRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
    }
  };

  // Turn recorded blob into base64 and hit model transcribe endpoint
  const readBlobAsDataUrl = (blob: Blob): Promise<string> =>
    new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => {
        if (typeof reader.result === "string") resolve(reader.result);
        else reject(new Error("No se pudo leer el archivo de audio grabado."));
      };
      reader.onerror = () => reject(reader.error || new Error("Error leyendo el audio."));
      reader.readAsDataURL(blob);
    });

  const handleAudioTranscribe = async (audioBlob: Blob) => {
    setIsTranscribing(true);
    setTranscribeError("");
    try {
      const base64data = await readBlobAsDataUrl(audioBlob);
      const mimeType = audioBlob.type || "audio/webm";

      const response = await apiFetch("/api/transcribe-audio", {
        method: "POST",
        body: JSON.stringify({
          audioBytes: base64data,
          mimeType,
        })
      });

      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(data.error || "El servicio de transcripción retornó un error.");
      }
      if (data.error) throw new Error(data.error);

      if (data.text) {
        setTranscription(data.text);
        setToast({
          message: "📝 ¡Voz transcrita correctamente! Puedes editar las notas abajo.",
          type: "success"
        });
      } else {
        setTranscription("No se detectó ningún habla inteligible. Por favor redacta tus ideas directas o intenta grabar de nuevo.");
      }
    } catch (err: any) {
      console.error(err);
      setTranscribeError(err.message || "Fallo en la transcripción por audio.");
    } finally {
      setIsTranscribing(false);
    }
  };

  // Handle processing voice command (e.g. scheduling a single exact post)
  const handleProcessVoiceCommand = async () => {
    if (!transcription.trim()) return;
    setIsProcessingCommand(true);
    setCommandError("");
    setCommandResult(null);

    try {
      const nowLocal = new Date();
      const todayString = `${nowLocal.getFullYear()}-${String(nowLocal.getMonth() + 1).padStart(2, "0")}-${String(nowLocal.getDate()).padStart(2, "0")}`;
      const response = await apiFetch("/api/process-voice-command", {
        method: "POST",
        body: JSON.stringify({
          commandText: transcription,
          currentDate: todayString,
          tone: campaignTone
        })
      });

      if (!response.ok) {
        throw new Error("El servicio de análisis de comandos de voz falló.");
      }

      const data = await response.json();
      if (data && data.body) {
        setCommandResult(data);
        setToast({
          message: `🎯 ¡Comando interpretado con éxito! Programado para el ${data.date} a las ${data.time}.`,
          type: "success"
        });
      } else {
        throw new Error("No se pudo interpretar el comando de voz adecuadamente.");
      }
    } catch (err: any) {
      console.error(err);
      setCommandError(err.message || "Error al procesar el comando con Gemini.");
    } finally {
      setIsProcessingCommand(false);
    }
  };

  // Directly inject the individual interpreted command post to calendar
  const handleInjectCommandResultToCalendar = () => {
    if (!commandResult) return;

    const newItem: ContentItem = {
      id: createUniqueId("voice-command"),
      title: commandResult.title || "Publicación por Comando de Voz",
      idea: `Dictado por comandos: ${transcription.substring(0, 100)}...`,
      platform: (commandResult.platform || "linkedin") as Platform,
      format: (commandResult.format || "post") as Format,
      tone: campaignTone,
      framework: "Comando de Voz Directo",
      date: commandResult.date,
      time: commandResult.time || "10:00",
      status: "scheduled",
      body: commandResult.body,
      imagePrompt: commandResult.imagePrompt,
      tips: commandResult.tips || [],
      titleOptions: [commandResult.title],
      assignedTo: campaignAssignee,
      channelId: selectedCampaignChannel,
      tags: ["Comando de Voz", commandResult.platform]
    };

    onAddMultipleItems([newItem]);
    setToast({
      message: `📅 ¡Publicación programada para el ${commandResult.date} a las ${commandResult.time} agregada al Calendario!`,
      type: "success"
    });
    setCommandResult(null);
    setTranscription("");
  };

  // Generate continuous scheduled campaigns from notes
  const handleGenerateCampaign = async () => {
    if (!transcription.trim()) return;
    setIsGeneratingCampaign(true);
    setCampaignError("");
    setGeneratedCampaign([]);

    try {
      const response = await apiFetch("/api/generate-campaign", {
        method: "POST",
        body: JSON.stringify({
          transcriptionText: transcription,
          campaignTone: campaignTone
        })
      });

      if (!response.ok) {
        throw new Error("El servicio falló en estructurar la campaña.");
      }

      const data = await response.json();
      if (data.campaign && data.campaign.length > 0) {
        setGeneratedCampaign(data.campaign);
        setToast({
          message: `✨ ¡Campaña de ${data.campaign.length} publicaciones estructurada exitosamente!`,
          type: "success"
        });
      } else {
        throw new Error("No se pudo estructurar contenidos.");
      }
    } catch (err: any) {
      console.error(err);
      setCampaignError(err.message || "Error al estructurar campaña con Gemini.");
    } finally {
      setIsGeneratingCampaign(false);
    }
  };

  // Calculate dynamic absolute dates for relative days of the upcoming calendar week
  const calculateAbsoluteDate = (relativeDay: string): string => {
    const daysMap: Record<string, number> = {
      lunes: 1, martes: 2, miercoles: 3, miércoles: 3, jueves: 4, viernes: 5, sabado: 6, sábado: 6, domingo: 0
    };
    const targetDayNum = daysMap[relativeDay.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "")] ?? 1;
    
    const today = new Date();
    const currentDayNum = today.getDay(); // 0 is Sunday, 1 is Monday ...
    
    // Find next week's occurrence or this week's occurrence
    let diff = targetDayNum - currentDayNum;
    if (diff < 0) {
      diff += 7; // Map to next week
    } else if (diff === 0) {
      diff = 7; // Map to next week if scheduled today to avoid retro dating
    }

    const targetDate = new Date();
    targetDate.setDate(today.getDate() + diff);

    const y = targetDate.getFullYear();
    const m = String(targetDate.getMonth() + 1).padStart(2, "0");
    const d = String(targetDate.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
  };

  // Save series directly to the database & calendar
  const handleInjectToCalendar = () => {
    if (generatedCampaign.length === 0) return;

    const itemsToInject: ContentItem[] = generatedCampaign.map((post) => {
      const absoluteDate = calculateAbsoluteDate(post.relativeDay);
      return {
        id: createUniqueId("campaign"),
        title: post.title,
        idea: `Idea dictada por voz: ${transcription.substring(0, 100)}...`,
        platform: (post.platform || "linkedin") as Platform,
        format: (post.format || "post") as Format,
        tone: campaignTone,
        framework: "Estructura Libre",
        date: absoluteDate,
        time: post.time || "10:00",
        status: "scheduled",
        body: post.body,
        imagePrompt: post.imagePrompt,
        tips: post.tips || [],
        titleOptions: [post.title],
        assignedTo: campaignAssignee,
        channelId: selectedCampaignChannel,
        tags: ["Campaña por Voz", post.platform]
      };
    });

    onAddMultipleItems(itemsToInject);
    setToast({
      message: `📅 ¡Se han inyectado ${itemsToInject.length} publicaciones programadas en tu Calendario!`,
      type: "success"
    });
    setGeneratedCampaign([]);
    setTranscription("");
  };

  // Copy individual post body helper
  const [copiedIdx, setCopiedIdx] = useState<number | null>(null);
  const handleCopyBody = (text: string, idx: number) => {
    navigator.clipboard.writeText(text);
    setCopiedIdx(idx);
    setTimeout(() => setCopiedIdx(null), 3000);
  };

  // Image Studio advanced generation with prompt & custom upload
  const handleAdvancedImageGenerate = async () => {
    if (!imagePrompt.trim()) return;
    setIsGeneratingImage(true);
    setImageEngineError("");
    setGeneratedImageUrl("");

    try {
      const response = await apiFetch("/api/generate-advanced-image", {
        method: "POST",
        body: JSON.stringify({
          prompt: imagePrompt.trim(),
          aspectRatio,
          inputImage: selectedSourceImage,
          inputMimeType: sourceImageMimeType
        })
      });

      if (!response.ok) {
        throw new Error("El servicio de Imagen falló. Prueba con un prompt descriptivo.");
      }

      const data = await response.json();
      if (data.imageUrl) {
        setGeneratedImageUrl(data.imageUrl);
        setToast({
          message: "🎨 ¡Imagen generada con éxito con gemini-3.1-flash-image!",
          type: "success"
        });
      } else {
        throw new Error("No se devolvió un buffer de imagen.");
      }
    } catch (err: any) {
      console.error(err);
      setImageEngineError(err.message || "Fallo inesperado al crear imagen.");
    } finally {
      setIsGeneratingImage(false);
    }
  };

  // Handle local desktop file uploader as background source for edit mode
  const handleLocalImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      setSelectedSourceImage(reader.result as string);
      setSourceImageMimeType(file.type);
      setEditInstructionMode(true);
      setToast({
        message: "🏞️ Imagen base cargada. ¡Redacta indicaciones para modificarla!",
        type: "info"
      });
    };
    reader.readAsDataURL(file);
  };

  // Add generated asset directly into main media gallery
  const handleSaveAssetToGallery = () => {
    if (!generatedImageUrl) return;
    const finalPrompt = imagePrompt || "Aesthetic social graphic design illustration";
    onAddAsset(finalPrompt, generatedImageUrl);
    setToast({
      message: "💾 ¡Cargado correctamente en la Galería global de Medios!",
      type: "success"
    });
  };

  return (
    <div className="bg-white border border-zinc-200 rounded-3xl p-6 shadow-sm flex flex-col gap-6">
      
      {/* Main Studio Heading */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-zinc-150 pb-5">
        <div>
          <h2 className="text-xl font-black text-zinc-900 font-sans flex items-center gap-2">
            <Sparkles className="text-indigo-600 animate-pulse shrink-0" size={20} />
            Estudio Multimedia IA Avanzado
          </h2>
          <p className="text-xs text-zinc-500 mt-1">
            Dicta notas para planificar campañas de posts directo al calendario o diseña piezas gráficas premium usando Gemini 3.5 & 3.1
          </p>
        </div>

        {/* Tab switcher */}
        <div className="flex bg-zinc-100 rounded-2xl p-1 gap-1 border border-zinc-200 self-start md:self-auto">
          <button
            onClick={() => setActiveTab("voice")}
            className={`px-4 py-2 text-xs font-bold rounded-xl transition-all cursor-pointer flex items-center gap-1.5 ${
              activeTab === "voice"
                ? "bg-white text-zinc-900 shadow-3xs"
                : "text-zinc-500 hover:text-zinc-900"
            }`}
          >
            <Mic size={14} className={activeTab === "voice" ? "text-indigo-600 animate-pulse" : ""} />
            Voz al Calendario
          </button>
          <button
            onClick={() => setActiveTab("images")}
            className={`px-4 py-2 text-xs font-bold rounded-xl transition-all cursor-pointer flex items-center gap-1.5 ${
              activeTab === "images"
                ? "bg-white text-zinc-900 shadow-3xs"
                : "text-zinc-500 hover:text-zinc-900"
            }`}
          >
            <ImageIcon size={14} className={activeTab === "images" ? "text-indigo-600" : ""} />
            Estudio de Imágenes
          </button>
        </div>
      </div>

      {/* Voice Campaign Planner Row */}
      {activeTab === "voice" && (
        <div className="flex flex-col gap-6">
          
          <div className="bg-zinc-50 border border-zinc-200 rounded-2xl p-5 grid grid-cols-1 md:grid-cols-12 gap-5 items-start">
            
            {/* Mic and Tone Config */}
            <div className="md:col-span-4 flex flex-col gap-4">
              <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-400 font-mono">
                1. Capturar tu Voz o Ideas
              </h3>

              {/* Huge recording controller */}
              <div className="flex flex-col items-center justify-center bg-white border border-zinc-200 p-6 rounded-2xl shadow-3xs gap-3">
                <button
                  type="button"
                  onClick={isRecording ? stopVoiceRecording : startVoiceRecording}
                  disabled={isTranscribing}
                  className={`h-16 w-16 rounded-full flex items-center justify-center cursor-pointer transition active:scale-95 border ${
                    isRecording 
                      ? "bg-rose-50 border-rose-200 text-rose-600 animate-pulse" 
                      : "bg-indigo-50 border-indigo-200 text-indigo-700 hover:bg-indigo-110"
                  }`}
                  title={isRecording ? "Detener grabación de voz" : "Grabar ideas continuas de voz"}
                >
                  {isRecording ? (
                    <div className="h-6 w-6 bg-rose-600 rounded" />
                  ) : (
                    <Mic size={28} />
                  )}
                </button>

                <div className="text-center">
                  <span className="text-xs font-bold text-zinc-800">
                    {isRecording ? "Grabando..." : "Grabar tu Brainstorm"}
                  </span>
                  {isRecording && (
                    <p className="text-[11px] font-mono font-medium text-rose-600 mt-0.5">
                      {Math.floor(recordingSeconds / 60)}:
                      {String(recordingSeconds % 60).padStart(2, "0")}
                    </p>
                  )}
                </div>

                {isRecording && (
                  <div className="flex items-center gap-1.5 justify-center py-1">
                    <span className="w-1.5 h-3 bg-rose-500 rounded animate-bounce delay-75" />
                    <span className="w-1.5 h-5 bg-rose-500 rounded animate-bounce" />
                    <span className="w-1.5 h-4 bg-rose-500 rounded animate-bounce delay-150" />
                    <span className="w-1.5 h-6 bg-rose-500 rounded animate-bounce" />
                    <span className="w-1.5 h-3 bg-rose-500 rounded animate-bounce delay-100" />
                  </div>
                )}
              </div>

              {/* Campaign settings */}
              <div className="flex flex-col gap-2.5">
                <div>
                  <label className="text-[10px] font-bold font-mono text-zinc-500 uppercase tracking-wide block mb-1">
                    Acción de Voz / Objetivo
                  </label>
                  <select
                    value={voiceMode}
                    onChange={(e) => {
                      setVoiceMode(e.target.value as "command" | "campaign");
                      setCommandResult(null);
                      setGeneratedCampaign([]);
                    }}
                    className="w-full bg-indigo-50/50 border border-indigo-200 text-indigo-950 font-semibold rounded-xl px-3 py-2 text-xs focus:outline-none focus:ring-1 focus:ring-indigo-600 cursor-pointer"
                  >
                    <option value="command">🎙️ Comando Directo (Agendar 1 Post)</option>
                    <option value="campaign">⚡ Plan Semanal (Crear Campaña)</option>
                  </select>
                </div>

                <div>
                  <label className="text-[10px] font-bold font-mono text-zinc-500 uppercase tracking-wide block mb-1">
                    Tono de Redacción
                  </label>
                  <select
                    value={campaignTone}
                    onChange={(e) => setCampaignTone(e.target.value)}
                    className="w-full bg-white border border-zinc-200 rounded-xl px-3 py-2 text-xs text-zinc-750 focus:outline-none focus:ring-1 focus:ring-indigo-600 cursor-pointer"
                  >
                    <option>Inspirador y Cercano</option>
                    <option>Técnico y Detallado</option>
                    <option>Divertido e Informal</option>
                    <option>Persuasivo y Humano</option>
                    <option>Corporativo y Formal</option>
                  </select>
                </div>

                <div>
                  <label className="text-[10px] font-bold font-mono text-zinc-500 uppercase tracking-wide block mb-1">
                    Canal Destino Principal
                  </label>
                  <select
                    value={selectedCampaignChannel}
                    onChange={(e) => setSelectedCampaignChannel(e.target.value)}
                    className="w-full bg-white border border-zinc-200 rounded-xl px-3 py-2 text-xs text-zinc-750 focus:outline-none focus:ring-1 focus:ring-indigo-600 cursor-pointer"
                  >
                    {channels.map((chan) => (
                      <option key={chan.id} value={chan.id}>
                        {chan.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-[10px] font-bold font-mono text-zinc-500 uppercase tracking-wide block mb-1">
                    Asignar Responsable
                  </label>
                  <select
                    value={campaignAssignee}
                    onChange={(e) => setCampaignAssignee(e.target.value)}
                    className="w-full bg-white border border-zinc-200 rounded-xl px-3 py-2 text-xs text-zinc-750 focus:outline-none focus:ring-1 focus:ring-indigo-600 cursor-pointer"
                  >
                    <option value="Todos">Todos (Equipo)</option>
                    {teamMembers.map((member) => (
                      <option key={member} value={member}>
                        {member}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

            </div>

            {/* Editable notes zone */}
            <div className="md:col-span-8 flex flex-col gap-3 h-full">
              <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-400 font-mono">
                2. Notas o Transcripción de Ideas
              </h3>

              <div className="flex flex-col gap-2.5 h-full">
                <textarea
                  value={transcription}
                  onChange={(e) => setTranscription(e.target.value)}
                  placeholder={
                    voiceMode === "command"
                      ? "Describe tu comando de voz aquí... Ej: 'Programa un post de LinkedIn sobre Inteligencia Artificial para el próximo miércoles a las 10:00' o 'Agenda un post en twitter sobre productividad para mañana a las 15:00'"
                      : "Aquí aparecerá el dictado de tu voz... También puedes escribir o pegar tus ideas sueltas directamente aquí si lo deseas (ej: 'El lunes quiero un post sobre React 19 y optimización, y para el miércoles un hilo de productividad de desarrollo')."
                  }
                  className="w-full min-h-[160px] md:flex-1 bg-white border border-zinc-200 rounded-2xl p-4 text-xs text-zinc-750 focus:outline-none focus:ring-1 focus:ring-indigo-600 leading-relaxed font-sans placeholder-zinc-450 resize-y"
                />

                {isTranscribing && (
                  <div className="text-xs text-indigo-600 bg-indigo-50 px-3 py-2 rounded-xl flex items-center gap-1.5 font-medium leading-none">
                    <RefreshCw size={13} className="animate-spin" />
                    Transcribiendo audio capturado mediante Gemini 3.5...
                  </div>
                )}

                {transcribeError && (
                  <div className="text-xs text-rose-600 bg-rose-50 px-3 py-2 rounded-xl flex items-center gap-1.5 font-medium leading-relaxed">
                    <AlertCircle size={13} className="shrink-0 text-rose-500" />
                    <span>{transcribeError}</span>
                  </div>
                )}

                {voiceMode === "command" ? (
                  <button
                    type="button"
                    disabled={isProcessingCommand || !transcription.trim()}
                    onClick={handleProcessVoiceCommand}
                    className={`w-full py-3 px-4 rounded-xl text-xs font-bold tracking-wide transition flex items-center justify-center gap-2 select-none cursor-pointer border ${
                      isProcessingCommand || !transcription.trim()
                        ? "bg-zinc-100 text-zinc-400 border-zinc-200"
                        : "bg-indigo-600 text-white border-indigo-700 hover:bg-indigo-700 shadow-3xs hover:shadow-2xs active:scale-98 text-white-important"
                    }`}
                  >
                    {isProcessingCommand ? (
                      <>
                        <RefreshCw size={14} className="animate-spin" />
                        Analizando comando de voz con Gemini...
                      </>
                    ) : (
                      <>
                        <Sparkles size={14} className="text-amber-300 animate-pulse" />
                        Interpretar y Programar Publicación &rarr;
                      </>
                    )}
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={isGeneratingCampaign || !transcription.trim()}
                    onClick={handleGenerateCampaign}
                    className={`w-full py-3 px-4 rounded-xl text-xs font-bold tracking-wide transition flex items-center justify-center gap-2 select-none cursor-pointer border ${
                      isGeneratingCampaign || !transcription.trim()
                        ? "bg-zinc-100 text-zinc-400 border-zinc-200"
                        : "bg-gradient-to-r from-indigo-600 to-violet-600 text-white border-indigo-700 shadow-3xs hover:shadow-2xs active:scale-98 text-white-important"
                    }`}
                  >
                    {isGeneratingCampaign ? (
                      <>
                        <RefreshCw size={14} className="animate-spin" />
                        Diseñando campaña secuencial con Gemini...
                      </>
                    ) : (
                      <>
                        <Sparkles size={14} />
                        Estructurar Campaña de Posts Semanales &rarr;
                      </>
                    )}
                  </button>
                )}
              </div>

            </div>

          </div>

          {/* Command Error or Success visualization */}
          {commandError && (
            <div className="text-xs text-rose-600 bg-rose-50 p-4 rounded-2xl border border-rose-100 flex items-center gap-2 font-medium">
              <AlertCircle size={16} className="shrink-0 text-rose-500" />
              <span>{commandError}</span>
            </div>
          )}

          {commandResult && (
            <div className="bg-indigo-50/30 border border-indigo-150 rounded-2xl p-5 flex flex-col gap-4 animate-fade-in">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-3 border-b border-indigo-100/50">
                <div>
                  <h3 className="text-sm font-black text-indigo-950 flex items-center gap-1.5 animate-pulse">
                    <span className="h-2.5 w-2.5 rounded-full bg-indigo-600" />
                    Publicación Interpretada por Voz Lista 🎙️
                  </h3>
                  <p className="text-[11px] text-indigo-600">
                    Gemini analizó tu instrucción verbal y estructuró este post individual para tu calendario en tiempo real.
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setCommandResult(null);
                      setToast({ message: "Comando descartado.", type: "info" });
                    }}
                    className="px-3 py-1.5 bg-white text-zinc-500 border border-zinc-250 font-bold text-xs rounded-xl hover:text-zinc-700 cursor-pointer transition hover:bg-zinc-50"
                  >
                    Descartar
                  </button>
                  <button
                    type="button"
                    onClick={handleInjectCommandResultToCalendar}
                    className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded-xl flex items-center gap-1.5 cursor-pointer shadow-3xs hover:shadow-2xs active:scale-98 transition text-white-important"
                  >
                    <CheckCircle size={13} />
                    Confirmar y Programar en Calendario
                  </button>
                </div>
              </div>

              {/* Card visualizer */}
              <div className="bg-white border border-indigo-100 rounded-xl p-4 flex flex-col md:flex-row gap-5 items-start shadow-3xs">
                
                {/* Visual date sheet block */}
                <div className="w-full md:w-40 shrink-0 flex flex-col items-center bg-zinc-50 border border-zinc-200 rounded-xl overflow-hidden shadow-3xs">
                  <div className="w-full bg-indigo-600 text-white font-mono font-bold text-[10px] tracking-widest text-center py-1 uppercase px-2 select-none">
                    {commandResult.platform}
                  </div>
                  <div className="py-3 px-4 flex flex-col items-center text-center">
                    <Calendar size={22} className="text-indigo-600 mb-1" />
                    <span className="text-xs font-black text-zinc-800 leading-none">
                      {commandResult.date}
                    </span>
                    <span className="text-[10px] text-zinc-400 font-mono mt-1 font-bold flex items-center gap-0.5">
                      <Clock size={10} />
                      {commandResult.time}
                    </span>
                  </div>
                </div>

                <div className="flex-1 flex flex-col gap-3 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-[10px] uppercase font-black tracking-wider text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded border border-indigo-100">
                      Formato: {commandResult.format}
                    </span>
                    <span className="text-[10px] uppercase font-black tracking-wider text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-100">
                      Tono: {campaignTone}
                    </span>
                  </div>

                  <div>
                    <h4 className="text-xs font-extrabold text-zinc-900 border-b border-zinc-100 pb-1 flex items-center gap-1">
                      {commandResult.title}
                    </h4>
                    <p className="text-xs text-zinc-750 mt-2 whitespace-pre-wrap leading-relaxed font-sans bg-zinc-50/50 p-3 rounded-lg border border-zinc-150">
                      {commandResult.body}
                    </p>
                  </div>

                  {/* Tips or Image Prompts inside the command Result */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 mt-1">
                    {commandResult.imagePrompt && (
                      <div className="text-[10px] bg-amber-50/60 border border-amber-100 rounded-xl p-3 flex flex-col gap-1.5">
                        <div className="flex items-center justify-between">
                          <span className="font-extrabold text-amber-900 font-mono flex items-center gap-1 text-[9.5px]">
                            🎨 Prompt para Imagen Gemini:
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              setActiveTab("images");
                              setImagePrompt(commandResult.imagePrompt);
                            }}
                            className="text-[9px] text-indigo-600 font-extrabold hover:underline cursor-pointer"
                          >
                            Editar prompt &rarr;
                          </button>
                        </div>
                        <p className="text-zinc-600 font-mono italic text-[9.5px] leading-relaxed bg-white p-2 rounded border border-amber-100">
                          {commandResult.imagePrompt}
                        </p>
                      </div>
                    )}

                    {commandResult.tips && commandResult.tips.length > 0 && (
                      <div className="text-[10px] bg-emerald-50/40 border border-emerald-100 rounded-xl p-3 flex flex-col gap-1.5">
                        <span className="font-extrabold text-emerald-900 font-mono flex items-center gap-1 text-[9.5px]">
                          💡 Tracción Recomendada:
                        </span>
                        <ul className="list-disc list-inside text-[9.5px] text-zinc-600 pl-1 flex flex-col gap-1">
                          {commandResult.tips.map((tip: string, tIdx: number) => (
                            <li key={tIdx} className="leading-snug">{tip}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                </div>

              </div>
            </div>
          )}

          {/* Generados / Visualizador de Campaña */}
          {campaignError && (
            <div className="text-xs text-rose-600 bg-rose-50 p-4 rounded-2xl border border-rose-100 flex items-center gap-2 font-medium">
              <AlertCircle size={16} className="shrink-0 text-rose-500" />
              <span>{campaignError}</span>
            </div>
          )}

          {generatedCampaign.length > 0 && (
            <div className="flex flex-col gap-4 animate-fade-in">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-black text-zinc-850 flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-full bg-emerald-500 animate-ping" />
                    Propuesta de Campaña Generada por Gemini
                  </h3>
                  <p className="text-[11px] text-zinc-500">
                    Ajusta los detalles visuales de la serie y haz click en "Inyectar" para agendarlos en masa en el calendario.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={handleInjectToCalendar}
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl flex items-center gap-2 cursor-pointer shadow-3xs active:scale-98 transition text-white-important"
                >
                  <Calendar size={13} />
                  Inyectar Campaña Completa al Calendario
                </button>
              </div>

              {/* Grid of proposed posts */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {generatedCampaign.map((post, idx) => (
                  <div key={idx} className="bg-white border border-zinc-200 rounded-2xl p-4 flex flex-col gap-3 shadow-[0_4px_12px_rgba(0,0,0,0.01)] hover:border-zinc-300 transition-colors">
                    
                    {/* Header */}
                    <div className="flex justify-between items-center bg-zinc-50 border border-zinc-150 p-2.5 rounded-xl">
                      <div className="flex items-center gap-1.5">
                        <span className="text-[10px] uppercase font-black tracking-wider text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded">
                          {post.relativeDay}
                        </span>
                        <span className="text-zinc-400 font-bold text-[10px] font-mono flex items-center gap-1">
                          <Clock size={10} />
                          {post.time}
                        </span>
                      </div>
                      
                      <div className="flex items-center gap-1.5">
                        <span className={`text-[10px] font-bold font-mono px-2 py-0.5 rounded uppercase ${
                          post.platform === "linkedin" ? "bg-blue-50 text-blue-700 border border-blue-150" :
                          post.platform === "twitter" ? "bg-zinc-100 text-zinc-800 border border-zinc-150" :
                          "bg-purple-50 text-purple-700 border border-purple-150"
                        }`}>
                          {post.platform}
                        </span>
                        <span className="text-[9px] bg-zinc-100 text-zinc-500 font-mono px-1.5 py-0.5 rounded">
                          {post.format}
                        </span>
                      </div>
                    </div>

                    {/* Post Content */}
                    <div className="flex flex-col gap-1.5.5">
                      <h4 className="text-xs font-bold text-zinc-850 leading-snug">
                        {post.title}
                      </h4>
                      <p className="text-[11px] text-zinc-650 leading-relaxed font-sans whitespace-pre-wrap max-h-[140px] overflow-y-auto pr-1 border border-transparent hover:border-zinc-150 rounded-lg p-1.5 hover:bg-zinc-50 transition-all">
                        {post.body}
                      </p>
                    </div>

                    {/* Prompts graphic design / tips */}
                    <div className="text-[10px] bg-amber-50/50 border border-amber-100 rounded-xl p-2.5 flex flex-col gap-1.5">
                      <div className="flex items-center justify-between">
                        <span className="font-extrabold text-amber-800 font-mono flex items-center gap-1 text-[9.5px]">
                          🎨 Prompt para Imagen Promocional:
                        </span>
                        {/* Inline Image Quick Generator */}
                        <button
                          type="button"
                          onClick={() => {
                            setActiveTab("images");
                            setImagePrompt(post.imagePrompt);
                          }}
                          className="text-[9px] text-indigo-700 font-bold hover:underline cursor-pointer flex items-center gap-0.5"
                          title="Cargar prompt en el Estudio de Arte"
                        >
                          Ir a Estudio &rarr;
                        </button>
                      </div>
                      <p className="text-zinc-600 font-mono italic text-[9.5px] leading-snug leading-tight bg-white p-1.5 rounded border border-amber-150">
                        {post.imagePrompt}
                      </p>
                    </div>

                    {/* Quick Tips */}
                    <div className="flex flex-col gap-1">
                      <span className="text-[10px] font-bold text-zinc-400 font-mono">
                        💡 Tips de Tracción:
                      </span>
                      <ul className="list-disc list-inside text-[9.5px] text-zinc-500 pl-1 flex flex-col gap-0.5">
                        {(post.tips || []).map((tip: string, tIdx: number) => (
                          <li key={tIdx} className="truncate" title={tip}>{tip}</li>
                        ))}
                      </ul>
                    </div>

                    {/* Copy action */}
                    <button
                      type="button"
                      onClick={() => handleCopyBody(post.body, idx)}
                      className="w-full py-1.5 bg-zinc-100 hover:bg-zinc-200 text-[10.5px] font-semibold text-zinc-650 rounded-xl transition flex items-center justify-center gap-1 cursor-pointer border border-zinc-250 select-none"
                    >
                      {copiedIdx === idx ? (
                        <>
                          <Check size={12} className="text-emerald-600" />
                          ¡Copiado de forma exitosa!
                        </>
                      ) : (
                        <>
                          <Copy size={12} />
                          Copiar Texto del Borrador
                        </>
                      )}
                    </button>

                  </div>
                ))}
              </div>

            </div>
          )}

        </div>
      )}

      {/* Advanced Image Studio View */}
      {activeTab === "images" && (
        <div className="flex flex-col gap-6">

          <div className="bg-zinc-50 border border-zinc-200 rounded-2xl p-5 grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
            
            {/* Visual Prompts Setup (Left Block) */}
            <div className="md:col-span-7 flex flex-col gap-4">
              <div className="flex justify-between items-center">
                <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-400 font-mono">
                  Configuración del Prompt Visual
                </h3>
                <span className="text-[9px] font-black uppercase tracking-wider font-mono bg-indigo-50 text-indigo-600 px-2 py-0.5 rounded border border-indigo-150 select-none">
                  gemini-3.1-flash-image
                </span>
              </div>

              {/* Editable Prompt */}
              <div className="flex flex-col gap-2">
                <label className="text-[10px] font-bold font-mono text-zinc-500 uppercase tracking-wide block">
                  Descripción visual (Inglés sugerido para máxima fidelidad)
                </label>
                <textarea
                  value={imagePrompt}
                  onChange={(e) => setImagePrompt(e.target.value)}
                  placeholder="e.g. A sleek glass office desk focused on an iPad, warm soft focus lighting, flat vector modern colors, premium social media banner, 1K resolution"
                  className="w-full min-h-[110px] bg-white border border-zinc-200 rounded-2xl p-4 text-xs text-zinc-750 focus:outline-none focus:ring-1 focus:ring-indigo-600 leading-relaxed font-mono"
                />
              </div>

              {/* Selectors aspect ratio */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[10px] font-bold font-mono text-zinc-500 uppercase tracking-wide block mb-1">
                    Relación de Aspecto (Ratio)
                  </label>
                  <select
                    value={aspectRatio}
                    onChange={(e) => setAspectRatio(e.target.value)}
                    className="w-full bg-white border border-zinc-200 rounded-xl px-3 py-2 text-xs text-zinc-750 focus:outline-none focus:ring-1 focus:ring-indigo-600 cursor-pointer"
                  >
                    <option value="1:1">1:1 (Cuadrado estándar feed)</option>
                    <option value="16:9">16:9 (Panorámico blog/youtube)</option>
                    <option value="9:16">9:16 (Vertical Reels/Tiktok)</option>
                    <option value="4:3">4:3 (Compresión intermedia)</option>
                    <option value="1:4">1:4 (Infografía ultra-vertical)</option>
                    <option value="4:1">4:1 (Banner estrecho superior)</option>
                  </select>
                </div>

                <div>
                  <label className="text-[10px] font-bold font-mono text-zinc-500 uppercase tracking-wide block mb-1">
                    Estilos Pre-definidos Rápidos
                  </label>
                  <select
                    onChange={(e) => {
                      if (e.target.value) {
                        setImagePrompt(prev => {
                          const cleaned = prev.split(". Style and lighting:")[0].trim();
                          return cleaned ? `${cleaned}. Style and lighting: ${e.target.value}` : e.target.value;
                        });
                      }
                    }}
                    className="w-full bg-white border border-zinc-200 rounded-xl px-3 py-2 text-xs text-zinc-750 focus:outline-none focus:ring-1 focus:ring-indigo-600 cursor-pointer"
                  >
                    <option value="">Selección libre...</option>
                    <option value="Sleek premium tech vector illustration, soft neon glows, isometric perspective">Tecnología Vectorial</option>
                    <option value="Professional candid photograph, raw light, warm architectural focus, shallow depth of field">Fotografía Profesional</option>
                    <option value="Pastel abstract clay render, smooth geometric shapes, minimal clean background">Estilo "Clay" 3D Mínimo</option>
                    <option value="Cyberpunk neon lighting, deep contrasting dark elements, sharp tech visual">Cyberpunk Contraste Oscuro</option>
                    <option value="Hand-drawn modern creative sketch, colored markers style, artistic white background">Boceto Creativo Humano</option>
                  </select>
                </div>
              </div>

              {/* Source base image for edits (Remixing Feature) */}
              <div className="bg-white border border-zinc-200 p-4 rounded-2xl flex flex-col gap-3 shadow-3xs">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5">
                    <UploadCloud size={14} className="text-indigo-600" />
                    <span className="text-xs font-bold text-zinc-800 font-sans">
                      {editInstructionMode ? "Modo Remezclar / Editar Activo 🔧" : "Modo de Creación"}
                    </span>
                  </div>
                  {editInstructionMode && (
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedSourceImage("");
                        setEditInstructionMode(false);
                      }}
                      className="text-[10px] font-bold text-rose-600 hover:underline cursor-pointer"
                    >
                      Remover base
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-center">
                  
                  {/* File selector input */}
                  <div className="relative border border-dashed border-zinc-200 rounded-xl p-3 flex flex-col items-center justify-center text-center bg-zinc-50 hover:bg-zinc-100 transition-colors">
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleLocalImageUpload}
                      className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
                    />
                    <Upload size={14} className="text-zinc-400 mb-1" />
                    <span className="text-[10px] font-bold text-zinc-700">Subir imagen local</span>
                    <span className="text-[8px] text-zinc-400">Para editarla con Gemini</span>
                  </div>

                  {/* Or select from gallery */}
                  <div>
                    <label className="text-[9px] font-bold font-mono text-zinc-400 uppercase tracking-wide block mb-1">
                      Cargar desde tu Galería
                    </label>
                    <select
                      onChange={(e) => {
                        if (e.target.value) {
                          setSelectedSourceImage(e.target.value);
                          setSourceImageMimeType("image/png");
                          setEditInstructionMode(true);
                        }
                      }}
                      className="w-full bg-white border border-zinc-200 rounded-xl px-2 py-1.5 text-[10px] text-zinc-650 focus:outline-none"
                    >
                      <option value="">Seleccionar recurso...</option>
                      {mediaAssets.map((asset) => (
                        <option key={asset.id} value={asset.url}>
                          {asset.prompt.substring(0, 30)}...
                        </option>
                      ))}
                    </select>
                  </div>

                </div>

                {selectedSourceImage && (
                  <div className="flex items-center gap-2 bg-indigo-50/60 p-2 rounded-xl border border-indigo-100">
                    <img
                      src={selectedSourceImage}
                      alt="Base remezclar"
                      className="h-9 w-9 object-cover rounded-md border border-indigo-200 shrink-0"
                    />
                    <div className="min-w-0">
                      <p className="text-[10px] font-bold text-indigo-950 truncate">
                        Imagen Base Vinculada
                      </p>
                      <p className="text-[9px] text-indigo-600">
                        Escribe instrucciones arriba especificando los cambios deseados.
                      </p>
                    </div>
                  </div>
                )}
              </div>

              {imageEngineError && (
                <div className="text-xs text-rose-600 bg-rose-50 px-3 py-2.5 rounded-xl border border-rose-100 flex items-center gap-1.5 font-medium leading-relaxed">
                  <AlertCircle size={13} className="shrink-0 text-rose-500" />
                  <span>{imageEngineError}</span>
                </div>
              )}

              {/* Generate Actuator Button */}
              <button
                type="button"
                disabled={isGeneratingImage || !imagePrompt.trim()}
                onClick={handleAdvancedImageGenerate}
                className={`w-full py-3 px-4 rounded-xl text-xs font-bold tracking-wide transition flex items-center justify-center gap-2 select-none cursor-pointer border ${
                  isGeneratingImage || !imagePrompt.trim()
                    ? "bg-zinc-100 text-zinc-400 border-zinc-200"
                    : "bg-indigo-600 hover:bg-indigo-705 text-white border-indigo-700 shadow-3xs hover:shadow-2xs active:scale-98 text-white-important"
                }`}
              >
                {isGeneratingImage ? (
                  <>
                    <RefreshCw size={14} className="animate-spin" />
                    Procesando renderizado gráfico con Gemini...
                  </>
                ) : (
                  <>
                    <Sparkle size={14} />
                    {editInstructionMode ? "Aplicar Edición / Remezcla de Imagen 🎨" : "Generar Gráfica Avanzada con IA 🎨"}
                  </>
                )}
              </button>

            </div>

            {/* Generated Piece Canvas (Right Block) */}
            <div className="md:col-span-5 flex flex-col gap-3 h-full">
              <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-400 font-mono">
                Canvas de Previsualización
              </h3>

              <div className="relative aspect-square w-full bg-white border border-zinc-200 rounded-2xl flex flex-col items-center justify-center overflow-hidden p-4 shadow-3xs min-h-[280px]">
                {isGeneratingImage ? (
                  <div className="flex flex-col items-center justify-center text-center p-6 gap-3 select-none">
                    <RefreshCw size={24} className="animate-spin text-indigo-600" />
                    <div>
                      <p className="text-xs font-bold text-zinc-800">
                        Esbozándote ideas altamente visuales...
                      </p>
                      <p className="text-[10px] text-zinc-400 mt-1 leading-snug">
                        Gemini 3.1 está puliendo balances de color, iluminación y composición para tus redes
                      </p>
                    </div>
                  </div>
                ) : generatedImageUrl ? (
                  <div className="absolute inset-0 flex items-center justify-center bg-zinc-900 group">
                    <img
                      src={generatedImageUrl}
                      alt="Generado avanzado de arte"
                      className="max-h-full max-w-full object-contain"
                      referrerPolicy="no-referrer"
                    />

                    {/* Quick HUD controls overlay on hover */}
                    <div className="absolute bottom-3 left-3 right-3 flex justify-between gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity bg-zinc-950/80 rounded-xl p-2 backdrop-blur-xs">
                      <button
                        type="button"
                        onClick={handleSaveAssetToGallery}
                        className="px-2.5 py-1 text-[10px] bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-lg cursor-pointer transition select-none flex items-center gap-1 text-white-important"
                      >
                        <CheckCircle size={11} />
                        Guardar en Galería
                      </button>

                      <a
                        href={generatedImageUrl}
                        download={`ai-studio-visual-${Date.now()}.png`}
                        className="px-2.5 py-1 text-[10px] bg-zinc-800 hover:bg-zinc-700 text-white font-bold border border-zinc-700 rounded-lg cursor-pointer transition select-none flex items-center gap-1 text-white-important"
                        title="Descargar archivo en disco local"
                      >
                        <Download size={11} />
                        Descargar HD
                      </a>
                    </div>
                  </div>
                ) : (
                  <div className="text-center p-6 flex flex-col items-center gap-2 select-none">
                    <ImageIcon size={32} className="text-zinc-350" />
                    <div>
                      <p className="text-xs font-black text-zinc-700">Tu Canvas está vacío</p>
                      <p className="text-[10px] text-zinc-400 mt-1 leading-snug">
                        Escribe un prompt descriptivo a la izquierda y presiona el botón para dar inicio a la creación gráfica.
                      </p>
                    </div>
                  </div>
                )}
              </div>

              {generatedImageUrl && (
                <div className="flex justify-between items-center bg-emerald-50 border border-emerald-150 p-2.5 rounded-xl text-[10px] text-emerald-800 font-medium">
                  <span className="flex items-center gap-1 leading-none shrink-0">
                    <CheckCircle size={12} className="text-emerald-600" />
                    ¡Visual listo para incorporarse a tus posts!
                  </span>
                  <button
                    type="button"
                    onClick={handleSaveAssetToGallery}
                    className="text-indigo-700 font-extrabold hover:underline"
                  >
                    Guardar en Galería gratis &rarr;
                  </button>
                </div>
              )}

            </div>

          </div>

        </div>
      )}

    </div>
  );
}

import React, { useState } from "react";
import { MediaAsset, ContentItem } from "../types";
import { 
  Image as ImageIcon, 
  Trash, 
  Copy, 
  Check, 
  Plus, 
  Sparkles, 
  Calendar,
  AlertCircle,
  RefreshCw,
  Search,
  ExternalLink,
  Download,
  X,
  Smile,
  Type as FontIcon
} from "lucide-react";

interface MediaGalleryProps {
  assets: MediaAsset[];
  onAddAsset: (prompt: string, url: string) => void;
  onDeleteAsset: (id: string) => void;
  onUseAssetInDraft: (asset: MediaAsset) => void;
  itemsForAssignment: ContentItem[];
  onAssignToPost: (asset: MediaAsset, postId: string) => void;
}

export default function MediaGallery({
  assets,
  onAddAsset,
  onDeleteAsset,
  onUseAssetInDraft,
  itemsForAssignment,
  onAssignToPost
}: MediaGalleryProps) {
  // Local state for standalone generator
  const [newPrompt, setNewPrompt] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  
  // Search state
  const [searchQuery, setSearchQuery] = useState("");
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Selected asset for modal detail view
  const [selectedAsset, setSelectedAsset] = useState<MediaAsset | null>(null);

  // Meme creation states
  const [memeAsset, setMemeAsset] = useState<MediaAsset | null>(null);
  const [memeTopText, setMemeTopText] = useState("");
  const [memeBottomText, setMemeBottomText] = useState("");
  const [memeTheme, setMemeTheme] = useState("");
  const [textSize, setTextSize] = useState<"small" | "medium" | "large">("medium");
  const [textColor, setTextColor] = useState<"white" | "yellow" | "black">("white");
  
  // AI meme suggestions
  const [aiSuggestions, setAiSuggestions] = useState<Array<{ topText: string; bottomText: string; description: string }>>([]);
  const [isGeneratingMemeText, setIsGeneratingMemeText] = useState(false);
  const [memeTextError, setMemeTextError] = useState<string | null>(null);
  const [isSavingMeme, setIsSavingMeme] = useState(false);
  const [memeSaveSuccess, setMemeSaveSuccess] = useState(false);

  const fetchMemeSuggestions = async () => {
    if (!memeAsset) return;
    setIsGeneratingMemeText(true);
    setMemeTextError(null);
    try {
      const response = await fetch("/api/generate-meme-text", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          imagePrompt: memeAsset.prompt,
          customTheme: memeTheme
        })
      });
      if (!response.ok) {
        throw new Error("No se pudo conectar con el motor de memes de la IA.");
      }
      const data = await response.json();
      if (data.memeOptions) {
        setAiSuggestions(data.memeOptions);
      } else {
        setAiSuggestions([]);
      }
    } catch (err: any) {
      setMemeTextError(err.message || "Error al solicitar ideas de memes.");
    } finally {
      setIsGeneratingMemeText(false);
    }
  };

  const handleSaveMeme = async () => {
    if (!memeAsset) return;
    setIsSavingMeme(true);
    setMemeTextError(null);
    try {
      const dataUrl = await generateMemeCanvas(
        memeAsset,
        memeTopText,
        memeBottomText,
        textSize,
        textColor
      );
      
      const desc = `[Meme] ${memeTopText ? memeTopText + " / " : ""}${memeBottomText}`;
      onAddAsset(desc, dataUrl);
      setMemeSaveSuccess(true);
      setTimeout(() => {
        setMemeSaveSuccess(false);
        setMemeAsset(null); // Close workshop
        // Reset states
        setMemeTopText("");
        setMemeBottomText("");
        setMemeTheme("");
        setAiSuggestions([]);
      }, 1500);
    } catch (err: any) {
      console.error("Canvas rendering fallback activated:", err);
      // Fallback: Save with original url but adding custom title
      const desc = `[Meme] T: ${memeTopText || 'Sin texto'} / B: ${memeBottomText || 'Sin texto'}`;
      onAddAsset(desc, memeAsset.url);
      setMemeSaveSuccess(true);
      setTimeout(() => {
        setMemeSaveSuccess(false);
        setMemeAsset(null);
        setMemeTopText("");
        setMemeBottomText("");
        setMemeTheme("");
        setAiSuggestions([]);
      }, 1500);
    } finally {
      setIsSavingMeme(false);
    }
  };

  const handleDownloadAsset = (asset: MediaAsset) => {
    const link = document.createElement("a");
    link.href = asset.url;
    link.download = `imagen-generada-${asset.id}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Triggering generation via backend Coder API
  const handleGenerateStandalone = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPrompt.trim()) {
      setErrorMsg("Por favor, describe la imagen que quieres generar.");
      return;
    }

    setIsGenerating(true);
    setErrorMsg("");

    try {
      const response = await fetch("/api/generate-image", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt: newPrompt })
      });

      if (!response.ok) {
        const errData = await response.json();
        throw new Error(errData.error || "Fallo en la comunicación con el motor de generación visual.");
      }

      const data = await response.json();
      if (data.imageUrl) {
        onAddAsset(newPrompt, data.imageUrl);
        setNewPrompt(""); // Clear input on success
      } else {
        throw new Error("No se obtuvieron datos binarios válidos.");
      }
    } catch (err: any) {
      console.error(err);
      setErrorMsg(err.message || "No se pudo generar la imagen. Asegúrate de tener tu API Key configurada.");
    } finally {
      setIsGenerating(false);
    }
  };

  const handleCopyPrompt = (id: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  // Filter gallery items by search query
  const filteredAssets = assets.filter((asset) => 
    asset.prompt.toLowerCase().includes(searchQuery.toLowerCase()) ||
    (asset.associatedPostTitle && asset.associatedPostTitle.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  return (
    <div id="media-gallery-container" className="bg-white p-6 rounded-3xl border border-zinc-150 shadow-sm flex flex-col gap-6">
      
      {/* Gallery Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-zinc-100 pb-5">
        <div>
          <div className="flex items-center gap-2">
            <div className="p-2.5 bg-teal-50 text-teal-600 rounded-2xl">
              <ImageIcon size={20} />
            </div>
            <div>
              <h2 className="text-xl font-bold font-sans tracking-tight text-zinc-900 leading-none">
                Galería de Medios
              </h2>
              <p className="text-xs text-zinc-400 mt-1">Tu reservorio de recursos visuales e indicaciones</p>
            </div>
          </div>
        </div>

        {/* Search bar inside gallery */}
        <div className="relative w-full sm:w-64">
          <Search size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-400 pointer-events-none" />
          <input
            type="text"
            placeholder="Buscar por indicación o post..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-zinc-50 border border-zinc-200 rounded-xl pl-9 pr-4 py-2 text-xs focus:outline-none focus:ring-1 focus:ring-indigo-600 focus:bg-white"
          />
        </div>
      </div>

      {/* Standalone generator console */}
      <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100/80">
        <span className="text-[10px] font-bold font-mono text-slate-500 uppercase tracking-widest block mb-1.5">
          🎨 Generador Visual Rápido (Guardar en Banco)
        </span>
        <form onSubmit={handleGenerateStandalone} className="flex gap-2">
          <input
            type="text"
            value={newPrompt}
            onChange={(e) => setNewPrompt(e.target.value)}
            placeholder="Ej: A cartoon-style illustration of a happy programmer sitting at a neon desk..."
            className="flex-1 bg-white border border-zinc-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:ring-1 focus:ring-indigo-600"
          />
          <button
            type="submit"
            disabled={isGenerating || !newPrompt.trim()}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 shrink-0 cursor-pointer ${
              isGenerating 
                ? "bg-zinc-200 text-zinc-400 cursor-not-allowed" 
                : "bg-teal-600 hover:bg-teal-700 text-white shadow-sm"
            }`}
          >
            {isGenerating ? (
              <>
                <RefreshCw size={12} className="animate-spin" />
                Creando...
              </>
            ) : (
              <>
                <Sparkles size={12} />
                Generar
              </>
            )}
          </button>
        </form>
        {errorMsg && (
          <div className="flex items-center gap-1.5 text-[11px] text-red-600 font-semibold mt-2">
            <AlertCircle size={12} />
            <span>{errorMsg}</span>
          </div>
        )}
      </div>

      {/* Media elements Grid */}
      {filteredAssets.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-5">
          {filteredAssets.map((asset) => (
            <div 
              key={asset.id} 
              className="group relative bg-white rounded-2xl border border-zinc-150 overflow-hidden shadow-sm hover:shadow-md transition-all flex flex-col justify-between"
            >
              {/* Image Frame */}
              <div 
                className="relative aspect-square bg-zinc-100 overflow-hidden cursor-zoom-in group/frame"
                onClick={() => setSelectedAsset(asset)}
              >
                <img
                  src={asset.url}
                  alt={asset.prompt}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                />
                
                {/* Actions overlay */}
                <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-all duration-200 p-3 flex flex-col justify-between">
                  <div className="flex items-center justify-between gap-1.5 flex-wrap">
                    <span className="text-[9px] font-bold text-white bg-zinc-900/60 backdrop-blur-sm px-2 py-1 rounded-md">
                      Ver detalle completo 🔍
                    </span>
                    <div className="flex items-center gap-1">
                      {/* Meme generator button */}
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setMemeAsset(asset);
                        }}
                        className="p-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg transition-all text-[11px] font-bold flex items-center gap-0.5 cursor-pointer shadow-3xs"
                        title="Generar un meme gracioso con esta imagen"
                      >
                        🎭 Meme
                      </button>
                      
                      {/* Re-use action button */}
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          onUseAssetInDraft(asset);
                        }}
                        className="p-1.5 bg-white/95 text-zinc-800 hover:bg-white rounded-lg transition-all text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                        title="Cargar esta imagen al borrador activo"
                      >
                        <Plus size={12} /> Usar en Borrador
                      </button>
                    </div>
                  </div>

                  {/* Prompt Preview Overlay */}
                  <p className="text-[10px] text-white/95 line-clamp-3 font-mono leading-snug bg-black/50 p-2 rounded-lg">
                    "{asset.prompt}"
                  </p>
                </div>
              </div>

              {/* Card Footer Info */}
              <div className="p-3.5 flex flex-col gap-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="max-w-[70%]">
                    <p className="text-[10px] font-bold text-zinc-400 font-mono">PROMPT:</p>
                    <p className="text-[11px] text-zinc-700 font-sans line-clamp-1 italic" title={asset.prompt}>
                      "{asset.prompt}"
                    </p>
                  </div>
                  {/* Floating copy prompt button */}
                  <button
                    onClick={() => handleCopyPrompt(asset.id, asset.prompt)}
                    className="p-1.5 bg-zinc-50 hover:bg-indigo-50 hover:text-indigo-650 rounded-lg text-zinc-500 transition cursor-pointer"
                    title="Copiar prompt de generación"
                  >
                    {copiedId === asset.id ? <Check size={12} className="text-emerald-600" /> : <Copy size={12} />}
                  </button>
                </div>

                {/* Association selector & Badge */}
                <div className="border-t border-zinc-100 pt-2.5 flex flex-col gap-2">
                  {asset.associatedPostTitle ? (
                    <div className="flex items-center justify-between text-[10px] bg-indigo-50/50 p-1.5 rounded-lg border border-indigo-100/50">
                      <span className="text-zinc-500 truncate max-w-[130px]" title={asset.associatedPostTitle}>
                        📌 {asset.associatedPostTitle}
                      </span>
                      <span className="text-indigo-700 font-bold select-none whitespace-nowrap">Post Vinculado</span>
                    </div>
                  ) : (
                    <div className="flex flex-col gap-1.5">
                      <span className="text-[9px] text-zinc-400 font-bold font-mono">VINCULAR A UN POST:</span>
                      <select
                        onChange={(e) => {
                          if (e.target.value) {
                            onAssignToPost(asset, e.target.value);
                            e.target.value = ""; // Reset dropdown selection back to index
                          }
                        }}
                        className="bg-zinc-50 border border-zinc-200 rounded-lg px-2 py-1 text-[10px] text-zinc-650 focus:outline-none focus:ring-1 focus:ring-indigo-600"
                        defaultValue=""
                      >
                        <option value="" disabled>Selecciona un post...</option>
                        {itemsForAssignment.map((item) => (
                          <option key={item.id} value={item.id}>
                            [{item.date}] {item.title}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

                  {/* Actions Row */}
                  <div className="flex items-center justify-between border-t border-zinc-50 pt-2 text-[10px]">
                    <span className="text-zinc-400 font-mono">Agregada: {asset.createdAt}</span>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => setMemeAsset(asset)}
                        className="text-indigo-600 hover:text-indigo-800 flex items-center gap-0.5 font-bold cursor-pointer"
                        title="Crear un meme gracioso a partir de esta imagen"
                      >
                        🎭 Crear Meme
                      </button>
                      <span className="text-zinc-200">|</span>
                      <button
                        onClick={() => onDeleteAsset(asset.id)}
                        className="text-zinc-400 hover:text-rose-600 flex items-center gap-0.5 font-bold cursor-pointer"
                        title="Eliminar de la galería"
                      >
                        <Trash size={10} /> Eliminar
                      </button>
                    </div>
                  </div>
                </div>
              </div>

            </div>
          ))}
        </div>
      ) : (
        <div className="text-center py-12 text-zinc-400 rounded-3xl bg-zinc-50/50 border border-dashed border-zinc-200 select-none">
          <ImageIcon size={36} className="mx-auto mb-2.5 text-zinc-300" />
          <span className="text-xs block font-bold text-zinc-600">Galería Vacía</span>
          <p className="text-[11px] text-zinc-400 max-w-[280px] mx-auto mt-1 leading-normal">
            No encontramos imágenes que coincidan con tu búsqueda. ¡Genera una nueva arriba o vincula la de tus borradores activos!
          </p>
        </div>
      )}

      {/* 🔍 DETAILED MEDIA MODAL VIEW */}
      {selectedAsset && (
        <div 
          className="fixed inset-0 bg-zinc-950/70 backdrop-blur-sm flex items-center justify-center p-4 sm:p-6 z-50 transition-all animate-in fade-in duration-205"
          onClick={() => setSelectedAsset(null)}
        >
          <div 
            className="relative bg-white rounded-3xl border border-zinc-200 shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto flex flex-col md:flex-row gap-6 p-6 sm:p-8 animate-in zoom-in-95 duration-200"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Close Button */}
            <button
              onClick={() => setSelectedAsset(null)}
              className="absolute right-4 top-4 p-2 bg-zinc-100 hover:bg-zinc-200 text-zinc-600 hover:text-zinc-900 rounded-full transition cursor-pointer"
              title="Cerrar modal"
            >
              <X size={16} />
            </button>

            {/* Left Frame: Image Area */}
            <div className="w-full md:w-1/2 flex flex-col gap-3">
              <div className="relative aspect-square bg-zinc-50 rounded-2xl border border-zinc-150 overflow-hidden shadow-inner flex items-center justify-center">
                <img
                  src={selectedAsset.url}
                  alt={selectedAsset.prompt}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-contain"
                />
              </div>
              <div className="flex items-center justify-between text-xs font-mono text-zinc-500 px-1">
                <span className="flex items-center gap-1">
                  <Calendar size={12} /> Creado: {selectedAsset.createdAt}
                </span>
                <span>ID: #{selectedAsset.id.substring(0, 8)}</span>
              </div>
            </div>

            {/* Right Frame: Meta information & Action console */}
            <div className="w-full md:w-1/2 flex flex-col justify-between gap-6">
              <div className="flex flex-col gap-4">
                <div>
                  <span className="bg-teal-50 text-teal-700 text-[10px] font-bold font-mono px-2 py-0.5 rounded-full uppercase tracking-wider">
                    Vista Ampliada de Recurso
                  </span>
                  <h3 className="text-xl font-bold text-zinc-900 mt-1 font-sans">
                    Detalles del Recurso Visual
                  </h3>
                </div>

                {/* Prompt Section */}
                <div className="bg-zinc-50 border border-zinc-150 rounded-2xl p-4 relative">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[10px] font-bold text-zinc-400 font-mono tracking-wider uppercase">
                      📝 Prompt de Generación Completo
                    </span>
                    <button
                      onClick={() => handleCopyPrompt(selectedAsset.id, selectedAsset.prompt)}
                      className="text-xs text-indigo-650 hover:text-indigo-800 font-bold flex items-center gap-1 cursor-pointer"
                    >
                      {copiedId === selectedAsset.id ? (
                        <>
                          <Check size={12} className="text-emerald-700" />
                          <span className="text-emerald-700 font-mono">¡Copiado!</span>
                        </>
                      ) : (
                        <>
                          <Copy size={12} />
                          <span>Copiar Prompt</span>
                        </>
                      )}
                    </button>
                  </div>
                  <p className="text-xs text-zinc-800 leading-relaxed font-mono select-all max-h-40 overflow-y-auto pr-1">
                    "{selectedAsset.prompt}"
                  </p>
                </div>

                {/* Link Association Section */}
                <div className="border border-zinc-150 rounded-2xl p-4 flex flex-col gap-3">
                  <span className="text-[10px] font-bold text-zinc-400 font-mono tracking-wider uppercase block">
                    📌 Vinculación y Asociación de Publicación
                  </span>
                  
                  {selectedAsset.associatedPostTitle ? (
                    <div className="flex items-center justify-between text-xs bg-indigo-50/50 p-3 rounded-xl border border-indigo-100">
                      <div className="flex flex-col gap-0.5 truncate">
                        <span className="text-indigo-900 font-bold text-[11px]">Asociado con éxito:</span>
                        <span className="text-zinc-600 truncate font-semibold" title={selectedAsset.associatedPostTitle}>
                          {selectedAsset.associatedPostTitle}
                        </span>
                      </div>
                      <span className="text-[9.5px] bg-indigo-100 text-indigo-700 font-bold px-2 py-0.5 rounded-md self-center">
                        Vinculado
                      </span>
                    </div>
                  ) : (
                    <div className="flex flex-col gap-1.5">
                      <p className="text-[11px] text-zinc-500">
                        Esta imagen no está vinculada a ningún borrador del calendario. Vincula el recurso para visualizarla directamente en tu grilla.
                      </p>
                      <select
                        onChange={(e) => {
                          if (e.target.value) {
                            // Find post title to update modal UI instantly
                            const found = itemsForAssignment.find(item => item.id === e.target.value);
                            onAssignToPost(selectedAsset, e.target.value);
                            if (found) {
                              selectedAsset.associatedPostId = found.id;
                              selectedAsset.associatedPostTitle = found.title;
                            }
                            e.target.value = "";
                          }
                        }}
                        className="bg-zinc-50 border border-zinc-200 rounded-xl px-3 py-2 text-xs text-zinc-700 focus:outline-none focus:ring-1 focus:ring-indigo-600 cursor-pointer"
                        defaultValue=""
                      >
                        <option value="" disabled>Selecciona una publicación del calendario...</option>
                        {itemsForAssignment.map((item) => (
                          <option key={item.id} value={item.id}>
                            [{item.date}] {item.title} ({item.platform})
                          </option>
                        ))}
                      </select>
                    </div>
                  )}
                </div>
              </div>

              {/* Modal Core Actions Console */}
              <div className="border-t border-zinc-100 pt-5 flex flex-col sm:flex-row gap-2.5">
                <button
                  onClick={() => {
                    onUseAssetInDraft(selectedAsset);
                    setSelectedAsset(null);
                  }}
                  className="flex-1 bg-teal-600 hover:bg-teal-700 text-white py-2.5 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 shadow-sm cursor-pointer"
                >
                  <Plus size={14} /> Usar en Borrador Activo
                </button>

                <button
                  onClick={() => {
                    setMemeAsset(selectedAsset);
                    setSelectedAsset(null);
                  }}
                  className="px-4 py-2.5 bg-indigo-50 border border-indigo-200 text-indigo-700 hover:bg-indigo-100 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer"
                  title="Generar un meme gracioso con esta imagen utilizando Gemini"
                >
                  🎭 Crear Meme
                </button>

                <button
                  onClick={() => handleDownloadAsset(selectedAsset)}
                  className="px-4 py-2.5 bg-white border border-zinc-250 text-zinc-700 hover:bg-zinc-100 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer"
                  title="Guardar archivo PNG en tu dispositivo"
                >
                  <Download size={14} /> Descargar PNG
                </button>

                <button
                  onClick={() => {
                    if (confirm("¿Estás seguro de que quieres eliminar esta imagen de forma permanente?")) {
                      onDeleteAsset(selectedAsset.id);
                      setSelectedAsset(null);
                    }
                  }}
                  className="px-4 py-2.5 bg-rose-50 hover:bg-rose-100 border border-rose-150 text-rose-700 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer"
                  title="Eliminar de la galería"
                >
                  <Trash size={14} /> Eliminar
                </button>
              </div>
            </div>

          </div>
        </div>
      )}

      {/* 🎭 INTERACTIVE MEME WORKBENCH MODAL */}
      {memeAsset && (
        <div 
          className="fixed inset-0 bg-zinc-950/75 backdrop-blur-md flex items-center justify-center p-4 sm:p-6 z-50 transition-all animate-in fade-in duration-200"
          onClick={() => {
            if (!isSavingMeme) setMemeAsset(null);
          }}
        >
          <div 
            className="relative bg-white rounded-3xl border border-zinc-200 shadow-2xl max-w-5xl w-full max-h-[92vh] overflow-y-auto flex flex-col md:flex-row gap-6 p-6 sm:p-8 animate-in zoom-in-95 duration-200"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Close Button */}
            {!isSavingMeme && (
              <button
                onClick={() => setMemeAsset(null)}
                className="absolute right-4 top-4 p-2 bg-zinc-100 hover:bg-zinc-200 text-zinc-600 hover:text-zinc-900 rounded-full transition cursor-pointer"
                title="Cerrar creador de memes"
              >
                <X size={16} />
              </button>
            )}

            {/* Left Column: Interactive Real-Time Meme Preview */}
            <div className="w-full md:w-1/2 flex flex-col gap-4">
              <span className="text-[10px] font-bold font-mono text-indigo-600 uppercase tracking-widest flex items-center gap-1">
                👁️ Vista Previa en Tiempo Real:
              </span>
              
              <div 
                id="meme-preview-sandbox"
                className="relative aspect-square bg-zinc-900 rounded-2xl border border-zinc-950 overflow-hidden shadow-inner flex items-center justify-center select-none"
              >
                <img
                  src={memeAsset.url}
                  alt="Original meme board"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-contain pointer-events-none opacity-90"
                />
                
                {/* Simulated Meme Top Text Overlay */}
                {memeTopText.trim() && (
                  <div 
                    className={`absolute inset-x-0 top-0 text-center uppercase font-sans font-black tracking-wide text-white break-words select-none px-4 pt-4 leading-tight ${
                      textSize === "small" 
                        ? "text-base sm:text-lg" 
                        : textSize === "large" 
                        ? "text-2.5xl sm:text-4xl" 
                        : "text-xl sm:text-2.5xl"
                    } ${
                      textColor === "yellow" ? "text-amber-400" : textColor === "black" ? "text-zinc-950" : "text-white"
                    }`}
                    style={{ textShadow: textColor === "black" ? "1px 1px 0 #fff, -1px -1px 0 #fff, 1px -1px 0 #fff, -1px 1px 0 #fff, 0px 2px 4px rgba(0,0,0,0.4)" : "2px 2px 0 #000, -2px -2px 0 #000, 2px -2px 0 #000, -2px 2px 0 #000, 0px 4px 6px rgba(0,0,0,0.5)" }}
                  >
                    {memeTopText}
                  </div>
                )}

                {/* Simulated Meme Bottom Text Overlay */}
                {memeBottomText.trim() && (
                  <div 
                    className={`absolute inset-x-0 bottom-0 text-center uppercase font-sans font-black tracking-wide break-words select-none px-4 pb-4 leading-tight ${
                      textSize === "small" 
                        ? "text-base sm:text-lg" 
                        : textSize === "large" 
                        ? "text-2.5xl sm:text-4xl" 
                        : "text-xl sm:text-2.5xl"
                    } ${
                      textColor === "yellow" ? "text-amber-400" : textColor === "black" ? "text-zinc-950" : "text-white"
                    }`}
                    style={{ textShadow: textColor === "black" ? "1px 1px 0 #fff, -1px -1px 0 #fff, 1px -1px 0 #fff, -1px 1px 0 #fff, 0px 2px 4px rgba(0,0,0,0.4)" : "2px 2px 0 #000, -2px -2px 0 #000, 2px -2px 0 #000, -2px 2px 0 #000, 0px 4px 6px rgba(0,0,0,0.5)" }}
                  >
                    {memeBottomText}
                  </div>
                )}
              </div>
              
              {/* Design customizers */}
              <div className="bg-zinc-50 border border-zinc-150 p-4 rounded-2xl flex flex-col gap-3">
                <span className="text-[10px] font-bold font-mono text-zinc-400 uppercase tracking-wider">🎨 Personalizar Diseño</span>
                
                <div className="grid grid-cols-2 gap-4">
                  {/* Text Size */}
                  <div className="flex flex-col gap-1.5">
                    <span className="text-[10px] text-zinc-500 font-extrabold uppercase">Tamaño Texto:</span>
                    <div className="flex bg-white border border-zinc-200 rounded-xl p-0.5 gap-1">
                      {(["small", "medium", "large"] as const).map((sz) => (
                        <button
                          key={sz}
                          type="button"
                          onClick={() => setTextSize(sz)}
                          className={`flex-1 text-[10.5px] font-bold py-1.5 rounded-lg transition-all capitalize cursor-pointer select-none ${
                            textSize === sz 
                              ? "bg-indigo-600 text-white shadow-3xs" 
                              : "text-zinc-650 hover:bg-zinc-100"
                          }`}
                        >
                          {sz === "small" ? "Peq" : sz === "medium" ? "Med" : "Gde"}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Text Color */}
                  <div className="flex flex-col gap-1.5">
                    <span className="text-[10px] text-zinc-500 font-extrabold uppercase">Color de Letra:</span>
                    <div className="flex bg-white border border-zinc-200 rounded-xl p-0.5 gap-1">
                      {(["white", "yellow", "black"] as const).map((col) => (
                        <button
                          key={col}
                          type="button"
                          onClick={() => setTextColor(col)}
                          className={`flex-1 text-[10.5px] font-bold py-1.5 rounded-lg transition-all capitalize cursor-pointer select-none ${
                            textColor === col 
                              ? "bg-indigo-600 text-white shadow-3xs" 
                              : "text-zinc-650 hover:bg-zinc-100"
                          }`}
                        >
                          {col === "white" ? "Blanco" : col === "yellow" ? "Amarillo" : "Negro"}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Right Column: Custom text setup and Gemini AI generator */}
            <div className="w-full md:w-1/2 flex flex-col justify-between gap-5">
              <div className="flex flex-col gap-5">
                <div>
                  <span className="bg-indigo-50 text-indigo-700 text-[10px] font-extrabold font-mono px-2.5 py-1 rounded-lg uppercase tracking-wider">
                    Generador de Memes con Gemini
                  </span>
                  <h3 className="text-xl font-bold text-zinc-900 mt-1.5 font-sans tracking-tight">
                    Inserta un toque de humor viral
                  </h3>
                  <p className="text-xs text-zinc-400 mt-1 leading-normal">
                    Redacta tus propias frases ingeniosas o solicita a Gemini ideas creativas y ultra-relatables.
                  </p>
                </div>

                {/* Custom input fields */}
                <div className="flex flex-col gap-3">
                  <div className="flex flex-col gap-1">
                    <label className="text-[10px] font-bold text-zinc-500 font-mono uppercase tracking-wider">Texto Superior (Setup):</label>
                    <input
                      type="text"
                      value={memeTopText}
                      onChange={(e) => setMemeTopText(e.target.value)}
                      placeholder="Ej: CUANDO ENTRAS A LA REUNIÓN DE LAS 9 AM"
                      className="bg-zinc-50 border border-zinc-200 rounded-xl px-3 py-2.5 text-xs text-zinc-800 focus:outline-none focus:ring-1 focus:ring-indigo-600 focus:bg-white transition-all uppercase placeholder:normal-case font-semibold"
                    />
                  </div>

                  <div className="flex flex-col gap-1">
                    <label className="text-[10px] font-bold text-zinc-500 font-mono uppercase tracking-wider">Texto Inferior (Punchline):</label>
                    <input
                      type="text"
                      value={memeBottomText}
                      onChange={(e) => setMemeBottomText(e.target.value)}
                      placeholder="Ej: Y SÓLO DICEN QUE TU ARCHIVO ESTÁ DAÑADO"
                      className="bg-zinc-50 border border-zinc-200 rounded-xl px-3 py-2.5 text-xs text-zinc-800 focus:outline-none focus:ring-1 focus:ring-indigo-600 focus:bg-white transition-all uppercase placeholder:normal-case font-semibold"
                    />
                  </div>
                </div>

                {/* AI Text suggestion tool area */}
                <div className="bg-gradient-to-br from-indigo-50/50 to-purple-50/50 border border-indigo-100 p-4 rounded-2xl flex flex-col gap-3">
                  <span className="text-[10px] font-bold text-indigo-700 font-mono uppercase tracking-wide flex items-center gap-1.5">
                    <Sparkles size={13} className="text-indigo-600 animate-pulse" />
                    Sugerencias Creativas de Gemini IA
                  </span>
                  
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={memeTheme}
                      onChange={(e) => setMemeTheme(e.target.value)}
                      placeholder="Ej: programador cansado, marketing digital, lunes en la mañana..."
                      className="flex-1 bg-white border border-zinc-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:ring-1 focus:ring-indigo-600 placeholder:text-zinc-400"
                    />
                    <button
                      type="button"
                      onClick={fetchMemeSuggestions}
                      disabled={isGeneratingMemeText}
                      className="px-3 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold transition flex items-center gap-1 shrink-0 cursor-pointer disabled:bg-zinc-200 disabled:text-zinc-400"
                    >
                      {isGeneratingMemeText ? (
                        <>
                          <RefreshCw size={11} className="animate-spin" />
                          Generando...
                        </>
                      ) : (
                        <>
                          <Sparkles size={11} />
                          Sugerir
                        </>
                      )}
                    </button>
                  </div>

                  {memeTextError && (
                    <div className="text-[10px] text-rose-600 font-bold font-mono">
                      ⚠️ {memeTextError}
                    </div>
                  )}

                  {/* Suggestions List */}
                  {aiSuggestions.length > 0 && (
                    <div className="flex flex-col gap-2 mt-1.5 max-h-48 overflow-y-auto pr-1">
                      {aiSuggestions.map((s, index) => (
                        <div 
                          key={index}
                          onClick={() => {
                            setMemeTopText(s.topText);
                            setMemeBottomText(s.bottomText);
                          }}
                          className="bg-white hover:bg-indigo-50/60 border border-zinc-150 hover:border-indigo-200 p-3 rounded-xl cursor-pointer transition flex flex-col gap-1.5 shadow-3xs"
                        >
                          <div className="flex justify-between items-center">
                            <span className="text-[8.5px] font-black uppercase text-indigo-500 font-mono tracking-wide">💡 Opción {index + 1}</span>
                            <span className="text-[8px] text-zinc-400 font-medium italic">{s.description}</span>
                          </div>
                          <div className="text-[10px] font-mono leading-normal text-zinc-800">
                            <div className="font-extrabold uppercase text-indigo-700">T: "{s.topText}"</div>
                            <div className="font-extrabold uppercase mt-0.5 text-pink-600">B: "{s.bottomText}"</div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Core Save Button Footer within Workshop */}
              <div className="border-t border-zinc-150 pt-4.5 flex flex-col gap-3">
                {memeSaveSuccess ? (
                  <div className="bg-emerald-50 text-emerald-800 border border-emerald-150 rounded-2xl p-3 text-xs font-bold text-center animate-bounce flex items-center justify-center gap-1.5 select-none animate-in zoom-in-95">
                    <Check size={16} className="text-emerald-600 animate-pulse" />
                    ¡Meme guardado y sumado a tu Galería de Medios!
                  </div>
                ) : (
                  <div className="flex gap-2">
                    <button
                      type="button"
                      disabled={isSavingMeme || (!memeTopText.trim() && !memeBottomText.trim())}
                      onClick={handleSaveMeme}
                      className="flex-1 bg-indigo-600 hover:bg-indigo-700 text-white py-3 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 shadow-sm cursor-pointer disabled:bg-zinc-200 disabled:text-zinc-400 disabled:cursor-not-allowed"
                    >
                      {isSavingMeme ? (
                        <>
                          <RefreshCw size={13} className="animate-spin" />
                          Procesando canvas y guardando...
                        </>
                      ) : (
                        <>
                          <Smile size={13} />
                          Guardar Meme en Galería
                        </>
                      )}
                    </button>
                    
                    <button
                      type="button"
                      disabled={isSavingMeme}
                      onClick={() => setMemeAsset(null)}
                      className="px-4 py-3 bg-zinc-100 hover:bg-zinc-200 border border-zinc-200 text-zinc-700 rounded-xl text-xs font-black transition cursor-pointer"
                    >
                      Cancelar
                    </button>
                  </div>
                )}
              </div>
            </div>

          </div>
        </div>
      )}

    </div>
  );
}

// 🎨 HIGH-FIDELITY CLIENT SIDE HTML5 CANVAS MEME TEXT BURNING RENDERER
export function generateMemeCanvas(
  asset: MediaAsset,
  topText: string,
  bottomText: string,
  textSize: "small" | "medium" | "large",
  textColor: "white" | "yellow" | "black"
): Promise<string> {
  return new Promise<string>((resolve, reject) => {
    const img = new Image();
    // Enable CORS requests if server allows, otherwise handles locally proxied structures
    img.crossOrigin = "anonymous";
    img.onload = () => {
      try {
        const canvas = document.createElement("canvas");
        
        // Match original resolution context to preserve full crispness
        canvas.width = img.naturalWidth || img.width || 600;
        canvas.height = img.naturalHeight || img.height || 600;
        
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          reject(new Error("No se pudo obtener el contexto 2D del Canvas"));
          return;
        }
        
        // Draw base source visual
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        
        // Setup typography scales
        let sizeFactor = 0.07; // 7% of picture width is beautiful default
        if (textSize === "small") sizeFactor = 0.052;
        if (textSize === "large") sizeFactor = 0.095;
        
        const computedFontPx = Math.floor(canvas.width * sizeFactor);
        
        // Choose Impact or fall back to high precision sans-serif
        ctx.font = `900 ${computedFontPx}px 'Impact', 'Arial Black', sans-serif`;
        ctx.textAlign = "center";
        ctx.textBaseline = "top";
        
        // Set styles matching selected theme
        ctx.fillStyle = textColor === "yellow" ? "#FBBF24" : textColor === "black" ? "#09090b" : "#FFFFFF";
        ctx.strokeStyle = textColor === "black" ? "#FFFFFF" : "#000000";
        ctx.lineWidth = Math.max(3, Math.floor(computedFontPx * 0.16));
        ctx.lineJoin = "round";
        
        const maxLineWidth = canvas.width * 0.92;
        const computedLineHeight = computedFontPx * 1.12;
        
        // Text wrapper helper function
        const drawWrappedMemeText = (text: string, x: number, isBottom: boolean) => {
          const words = text.split(" ");
          let currentLine = "";
          const lines = [];
          
          for (let n = 0; n < words.length; n++) {
            const testLine = currentLine + words[n] + " ";
            const metrics = ctx.measureText(testLine);
            if (metrics.width > maxLineWidth && n > 0) {
              lines.push(currentLine);
              currentLine = words[n] + " ";
            } else {
              currentLine = testLine;
            }
          }
          lines.push(currentLine);
          
          if (isBottom) {
            // Render upwards from bottom padding
            const totalTextHeight = lines.length * computedLineHeight;
            let currentY = canvas.height - totalTextHeight - (canvas.height * 0.035);
            ctx.textBaseline = "top";
            
            for (let i = 0; i < lines.length; i++) {
              const lineText = lines[i].trim();
              ctx.strokeText(lineText, x, currentY);
              ctx.fillText(lineText, x, currentY);
              currentY += computedLineHeight;
            }
          } else {
            // Render standard downwards from top padding
            let currentY = canvas.height * 0.035;
            ctx.textBaseline = "top";
            
            for (let i = 0; i < lines.length; i++) {
              const lineText = lines[i].trim();
              ctx.strokeText(lineText, x, currentY);
              ctx.fillText(lineText, x, currentY);
              currentY += computedLineHeight;
            }
          }
        };
        
        if (topText.trim()) {
          drawWrappedMemeText(topText.toUpperCase(), canvas.width / 2, false);
        }
        
        if (bottomText.trim()) {
          drawWrappedMemeText(bottomText.toUpperCase(), canvas.width / 2, true);
        }
        
        const outputBase64 = canvas.toDataURL("image/png");
        resolve(outputBase64);
      } catch (canvasErr) {
        reject(canvasErr);
      }
    };
    
    img.onerror = (err) => {
      reject(new Error("Error al cargar la imagen seleccionada para procesarla en el canvas."));
    };
    
    // Set source URI
    img.src = asset.url;
  });
}

import React, { useState, useEffect } from "react";
import { frameworks } from "../data";
import { X, Sparkles, AlertCircle, HelpCircle, BookOpen, ChevronRight, Copy, Check, Terminal } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

interface FormulasGuideModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function FormulasGuideModal({ isOpen, onClose }: FormulasGuideModalProps) {
  const [activeFormulaId, setActiveFormulaId] = useState<string>("aida");
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Close on ESC key press
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    if (isOpen) {
      window.addEventListener("keydown", handleKeyDown);
    }
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, onClose]);

  const activeFramework = frameworks.find((f) => f.id === activeFormulaId) || frameworks[0];

  const handleCopy = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  // Helper function to split the formula structure into steps visually
  const getStructureSteps = (structureText: string) => {
    return structureText.split("->").map((step) => step.trim());
  };

  // Human friendly labels and badge themes for each formula type
  const getFormulaBadge = (id: string) => {
    switch (id) {
      case "aida":
        return { label: "Conversión de Ventas", color: "text-amber-700 bg-amber-50 border-amber-200" };
      case "pas":
        return { label: "Vídeo Corto & Reels", color: "text-rose-700 bg-rose-50 border-rose-200" };
      case "hook_story_offer":
        return { label: "Storytelling Emocional", color: "text-violet-700 bg-violet-50 border-violet-200" };
      case "before_after_bridge":
        return { label: "Transformación Rápida", color: "text-blue-700 bg-blue-50 border-blue-200" };
      default:
        return { label: "Marketing Generativo", color: "text-zinc-700 bg-zinc-50 border-zinc-200" };
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div 
          id="formulas-guide-backdrop"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-zinc-950/60 backdrop-blur-sm select-none"
          onClick={onClose}
        >
          {/* Prevent clicks inside modal from closing */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 15 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 10 }}
            transition={{ type: "spring", duration: 0.35 }}
            id="formulas-guide-container"
            className="bg-white rounded-3xl border border-zinc-200/80 shadow-2xl w-full max-w-3xl overflow-hidden flex flex-col max-h-[90vh]"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal header */}
            <div className="bg-gradient-to-r from-zinc-50 to-zinc-100/55 px-6 py-4 border-b border-zinc-150 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="h-9 w-9 bg-indigo-50 border border-indigo-200 text-indigo-600 rounded-xl flex items-center justify-center">
                  <BookOpen size={18} />
                </div>
                <div>
                  <h3 className="text-sm sm:text-base font-extrabold text-zinc-900 tracking-tight font-sans">
                    Guía de Fórmulas de Copywriting Viral
                  </h3>
                  <p className="text-[10px] text-zinc-500 font-medium">
                    Los esqueletos lógicos detrás de los posts y guiones de mayor alcance.
                  </p>
                </div>
              </div>
              <button
                onClick={onClose}
                className="h-8 w-8 hover:bg-zinc-200/70 border border-zinc-200 rounded-full flex items-center justify-center text-zinc-400 hover:text-zinc-700 transition cursor-pointer"
              >
                <X size={15} />
              </button>
            </div>

            {/* Modal Content layout */}
            <div className="flex flex-col md:flex-row md:divide-x md:divide-zinc-150 overflow-hidden flex-1">
              
              {/* Left Column: Selector sidebar (Scrollable horizontally on mobile) */}
              <div className="bg-zinc-50/55 p-3 md:w-60 flex flex-row md:flex-col gap-2 overflow-x-auto md:overflow-y-auto shrink-0 scrollbar-none border-b md:border-b-0 border-zinc-100">
                <span className="hidden md:block text-[9.5px] uppercase font-black text-zinc-400 font-mono tracking-widest mb-2 px-2.5">
                  Fórmulas de Copy
                </span>
                {frameworks.map((f) => {
                  const isSelected = f.id === activeFormulaId;
                  const customBadge = getFormulaBadge(f.id);
                  return (
                    <button
                      key={f.id}
                      onClick={() => setActiveFormulaId(f.id)}
                      className={`text-left p-2.5 rounded-2xl border transition-all flex flex-col gap-1 shrink-0 md:shrink w-[135px] sm:w-[155px] md:w-full select-none cursor-pointer ${
                        isSelected
                          ? "border-indigo-600 bg-white shadow-3xs text-indigo-700 ring-2 ring-indigo-500/5 font-extrabold scale-95 md:scale-100"
                          : "border-zinc-200 bg-white hover:bg-zinc-50 hover:border-zinc-300 text-zinc-650"
                      }`}
                    >
                      <h4 className="text-[11px] font-black line-clamp-1">{f.name}</h4>
                      <span className={`text-[8px] font-bold px-1.5 py-0.2 rounded border font-sans w-fit leading-none ${customBadge.color}`}>
                        {customBadge.label}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Right Column: Deep Formula details */}
              <div className="p-5 flex-1 overflow-y-auto flex flex-col gap-5 custom-scrollbar text-left">
                
                {/* Title & Description banner */}
                <div>
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="text-[10px] font-black bg-indigo-100 text-indigo-700 px-2 py-0.5 rounded-full uppercase tracking-wide font-mono">
                      {activeFramework.id.toUpperCase()}
                    </span>
                    <span className="text-zinc-500 font-bold text-[10px]">&bull; {getFormulaBadge(activeFramework.id).label}</span>
                  </div>
                  <h4 className="text-base font-extrabold text-zinc-900 mt-1 font-sans">
                    {activeFramework.name}
                  </h4>
                  <p className="text-xs text-zinc-500 mt-1 leading-relaxed font-sans">
                    {activeFramework.description}
                  </p>
                </div>

                {/* Paso a paso visual design framework */}
                <div className="bg-indigo-50/20 rounded-2xl border border-indigo-100 p-4">
                  <span className="text-[10px] uppercase font-black text-indigo-650 font-mono tracking-wider block mb-2.5">
                    Secuencia del Paso a Paso
                  </span>
                  
                  <div className="flex flex-col gap-2.5">
                    {getStructureSteps(activeFramework.structure).map((step, sIdx) => (
                      <div key={sIdx} className="flex gap-3 hover:translate-x-0.5 transition-transform">
                        <div className="h-6 w-6 rounded-full bg-indigo-100 text-indigo-700 border border-indigo-200/50 flex flex-col items-center justify-center font-bold font-mono text-[10.5px] shrink-0 mt-0.5">
                          {sIdx + 1}
                        </div>
                        <p className="text-xs text-zinc-700 font-sans leading-relaxed pt-0.5">
                          {step}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Practical interactive Copy Example */}
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[10px] uppercase font-black text-zinc-400 font-mono tracking-wider">
                      Ejemplo Práctico de Post
                    </span>
                    <button
                      onClick={() => handleCopy(activeFramework.example, "example")}
                      className="text-[9.5px] font-bold text-indigo-600 hover:text-indigo-800 transition flex items-center gap-1 bg-indigo-50 border border-indigo-100 hover:border-indigo-200 px-2 py-1 rounded-lg cursor-pointer"
                    >
                      {copiedId === "example" ? (
                        <>
                          <Check size={10} /> Copiado
                        </>
                      ) : (
                        <>
                          <Copy size={10} /> Copiar Ejemplo
                        </>
                      )}
                    </button>
                  </div>

                  {/* Highlighted text block */}
                  <div className="bg-zinc-50 border border-zinc-200 rounded-2xl p-4 font-normal relative leading-relaxed overflow-hidden text-zinc-850">
                    <div className="absolute right-3 top-3 opacity-15 select-none pointer-events-none">
                      <Terminal size={32} className="text-zinc-650" />
                    </div>
                    <p className="text-xs whitespace-pre-wrap font-sans">
                      {activeFramework.example}
                    </p>
                  </div>
                </div>

                {/* Pro Tips box */}
                <div className="bg-amber-50/35 border border-amber-200/60 rounded-2xl p-3.5 flex gap-2.5">
                  <Sparkles size={16} className="text-amber-600 shrink-0 mt-0.5 animate-pulse" />
                  <div className="leading-snug">
                    <span className="text-[10.5px] font-black text-amber-800 uppercase block font-sans">
                      Consejo Pro para esta fórmula:
                    </span>
                    <p className="text-[10px] text-zinc-505 mt-0.5 leading-relaxed font-sans font-medium">
                      {activeFormulaId === "aida" && "No extiendas el interés por mucho tiempo; pasa rápido a generar deseo tocando los beneficios reales o numéricos."}
                      {activeFormulaId === "pas" && "La clave del PAS está en la Agitación. Haz que el dolor se sienta tan urgente que sea imposible ignorar la solución."}
                      {activeFormulaId === "hook_story_offer" && "La historia debe centrarse en un momento de quiebre simple. Evita las introducciones largas e innecesarias."}
                      {activeFormulaId === "before_after_bridge" && "Haz un contraste muy dramático entre el Antes y el Después para maximizar la curiosidad sobre el puente."}
                    </p>
                  </div>
                </div>

              </div>

            </div>

            {/* Modal Drawer Footer */}
            <div className="bg-zinc-50 border-t border-zinc-150 px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-3 text-zinc-400 text-[10px] font-mono select-none">
              <span>Saber más &bull; Cabs Copywriting Academy 2026</span>
              <button
                onClick={onClose}
                className="px-4 py-2 bg-zinc-900 border border-zinc-900 hover:bg-zinc-800 text-white font-extrabold text-[11px] rounded-xl transition cursor-pointer select-none"
              >
                Entendido
              </button>
            </div>

          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

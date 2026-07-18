import React, { useState, useEffect } from "react";
import { 
  Terminal, 
  Trash2, 
  RefreshCw, 
  AlertCircle, 
  CheckCircle2, 
  Clock, 
  ExternalLink,
  Search,
  Filter,
  ShieldCheck,
  Cpu
} from "lucide-react";
import { db } from "../firebase";
import { collection, getDocs, query, orderBy, deleteDoc, doc, addDoc } from "firebase/firestore";

export interface PublishingLog {
  id: string;
  itemId: string;
  postTitle: string;
  platform: string;
  status: "success" | "error" | "pending";
  message: string;
  timestamp: string;
  publicationId?: string;
  technicalDetails?: string;
  accountName?: string;
}

interface UploadLogViewerProps {
  currentUser: any;
  refreshTrigger?: number;
}

// Global helper to append a log from anywhere
export async function addPublishingLog(currentUser: any, log: Omit<PublishingLog, "id" | "timestamp">) {
  const timestampStr = new Date().toLocaleDateString("es-ES", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit"
  });

  const finalLog: Omit<PublishingLog, "id"> = {
    ...log,
    timestamp: timestampStr
  };

  if (currentUser) {
    try {
      await addDoc(collection(db, "publishingLogs"), {
        ...finalLog,
        userId: currentUser.uid,
        createdAt: new Date().getTime()
      });
    } catch (e) {
      console.error("Error adding remote firestore log:", e);
    }
  }

  // Always keep a local mirror for fallback
  try {
    const existing = localStorage.getItem("planner_publishing_logs");
    const logsList = existing ? JSON.parse(existing) : [];
    logsList.unshift({ id: `log-${Date.now()}-${Math.random()}`, ...finalLog });
    localStorage.setItem("planner_publishing_logs", JSON.stringify(logsList.slice(0, 100))); // Keep last 100
  } catch (e) {
    console.error("Error saving local log:", e);
  }
}

export default function UploadLogViewer({ currentUser, refreshTrigger }: UploadLogViewerProps) {
  const [logs, setLogs] = useState<PublishingLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [platformFilter, setPlatformFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");

  const fetchLogs = async () => {
    setLoading(true);
    let loadedLogs: PublishingLog[] = [];

    if (currentUser) {
      try {
        const q = query(collection(db, "publishingLogs"), orderBy("createdAt", "desc"));
        const snapshot = await getDocs(q);
        snapshot.forEach((docSnap) => {
          const data = docSnap.data();
          if (data.userId === currentUser.uid) {
            loadedLogs.push({
              id: docSnap.id,
              itemId: data.itemId || "",
              postTitle: data.postTitle || "Sin Título",
              platform: data.platform || "",
              status: data.status || "success",
              message: data.message || "",
              timestamp: data.timestamp || "",
              publicationId: data.publicationId || "",
              technicalDetails: data.technicalDetails || "",
              accountName: data.accountName || ""
            });
          }
        });
      } catch (err) {
        console.error("Error retrieving firestore logs:", err);
      }
    }

    // Fallback/Merge with local storage
    try {
      const local = localStorage.getItem("planner_publishing_logs");
      if (local) {
        const parsed = JSON.parse(local);
        // If there are firestore logs, merge or only use local if firestore is empty
        if (loadedLogs.length === 0) {
          loadedLogs = parsed;
        } else {
          // Merge avoiding duplicates by title & timestamp
          parsed.forEach((pl: any) => {
            if (!loadedLogs.some(rl => rl.timestamp === pl.timestamp && rl.postTitle === pl.postTitle)) {
              loadedLogs.push(pl);
            }
          });
        }
      }
    } catch (e) {}

    // Initial system default logs if absolutely empty
    if (loadedLogs.length === 0) {
      loadedLogs = [
        {
          id: "sys-1",
          itemId: "init",
          postTitle: "Sistema de Auto-Publicación Inicializado",
          platform: "system",
          status: "success",
          message: "El visor de logs y el motor de colas están activos y listos.",
          timestamp: new Date().toLocaleDateString("es-ES", {
            year: "numeric",
            month: "short",
            day: "numeric",
            hour: "2-digit",
            minute: "2-digit"
          }),
          accountName: "Servidor Principal"
        }
      ];
    }

    setLogs(loadedLogs);
    setLoading(false);
  };

  useEffect(() => {
    fetchLogs();
  }, [currentUser, refreshTrigger]);

  const handleClearLogs = async () => {
    if (window.confirm("¿Seguro que deseas eliminar todo el historial de logs de publicación?")) {
      setLoading(true);
      localStorage.removeItem("planner_publishing_logs");
      
      if (currentUser) {
        try {
          const q = query(collection(db, "publishingLogs"));
          const snapshot = await getDocs(q);
          for (const docSnap of snapshot.docs) {
            if (docSnap.data().userId === currentUser.uid) {
              await deleteDoc(doc(db, "publishingLogs", docSnap.id));
            }
          }
        } catch (e) {
          console.error("Error deleting remote logs:", e);
        }
      }
      
      setLogs([]);
      setLoading(false);
    }
  };

  const filteredLogs = logs.filter((log) => {
    const matchesSearch = 
      log.postTitle.toLowerCase().includes(searchTerm.toLowerCase()) ||
      log.message.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (log.accountName && log.accountName.toLowerCase().includes(searchTerm.toLowerCase())) ||
      (log.technicalDetails && log.technicalDetails.toLowerCase().includes(searchTerm.toLowerCase()));

    const matchesPlatform = platformFilter === "all" || log.platform === platformFilter;
    const matchesStatus = statusFilter === "all" || log.status === statusFilter;

    return matchesSearch && matchesPlatform && matchesStatus;
  });

  return (
    <div className="bg-white border border-zinc-200 rounded-3xl p-6 shadow-3xs text-left flex flex-col gap-5 animate-in fade-in duration-200">
      
      {/* Log Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-zinc-100 pb-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-emerald-50 text-emerald-700 rounded-xl border border-emerald-150">
            <Terminal size={20} className="text-emerald-600" />
          </div>
          <div>
            <h3 className="text-sm font-black text-zinc-950 flex items-center gap-1.5">
              📋 Historial de Subidas y Logs de Servidor
            </h3>
            <p className="text-[11px] text-zinc-500 font-medium mt-0.5">
              Trazabilidad completa de las APIs oficiales para depuración de estados de publicación.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={fetchLogs}
            className="p-2 hover:bg-zinc-100 text-zinc-600 hover:text-zinc-900 border border-zinc-200 rounded-xl transition cursor-pointer"
            title="Refrescar logs"
          >
            <RefreshCw size={14} className={loading ? "animate-spin" : ""} />
          </button>
          <button
            type="button"
            onClick={handleClearLogs}
            className="px-3 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-100 rounded-xl text-xs font-bold flex items-center gap-1 transition cursor-pointer"
            title="Limpiar todos los logs"
          >
            <Trash2 size={13} />
            <span>Limpiar</span>
          </button>
        </div>
      </div>

      {/* Filtering and Searching Bar */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
        {/* Search Input */}
        <div className="md:col-span-6 relative">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400" />
          <input 
            type="text"
            placeholder="Buscar por post, cuenta o detalles técnicos..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full text-xs font-bold text-zinc-800 bg-zinc-50 border border-zinc-250 rounded-xl pl-9 pr-3 py-2.5 focus:bg-white focus:ring-1 focus:ring-indigo-500 focus:outline-none transition shadow-3xs"
          />
        </div>

        {/* Platform filter */}
        <div className="md:col-span-3">
          <select
            value={platformFilter}
            onChange={(e) => setPlatformFilter(e.target.value)}
            className="w-full text-xs font-bold text-zinc-700 bg-zinc-50 border border-zinc-250 rounded-xl px-3 py-2.5 focus:bg-white focus:outline-none transition shadow-3xs"
          >
            <option value="all">🌐 Plataformas: Todas</option>
            <option value="twitter">X / Twitter</option>
            <option value="youtube">YouTube</option>
            <option value="tiktok">TikTok</option>
            <option value="instagram">Instagram</option>
            <option value="system">Sistema</option>
          </select>
        </div>

        {/* Status filter */}
        <div className="md:col-span-3">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="w-full text-xs font-bold text-zinc-700 bg-zinc-50 border border-zinc-250 rounded-xl px-3 py-2.5 focus:bg-white focus:outline-none transition shadow-3xs"
          >
            <option value="all">📊 Estado: Todos</option>
            <option value="success">🟢 Éxito</option>
            <option value="error">🔴 Error de API</option>
            <option value="pending">🟡 Pendiente</option>
          </select>
        </div>
      </div>

      {/* Logs Table / List */}
      {loading ? (
        <div className="py-12 text-center flex flex-col items-center justify-center gap-2">
          <RefreshCw className="animate-spin text-zinc-400" size={24} />
          <span className="text-xs text-zinc-500 font-semibold">Cargando bitácora de operaciones...</span>
        </div>
      ) : filteredLogs.length === 0 ? (
        <div className="py-12 text-center border-2 border-dashed border-zinc-200 rounded-2xl flex flex-col items-center justify-center gap-2">
          <span className="text-2xl">🔍</span>
          <p className="text-xs text-zinc-500 font-bold">No se encontraron logs con los filtros aplicados.</p>
        </div>
      ) : (
        <div className="flex flex-col gap-3 max-h-[450px] overflow-y-auto pr-1">
          {filteredLogs.map((log) => (
            <div 
              key={log.id} 
              className={`p-4 rounded-2xl border transition text-left flex flex-col gap-3 ${
                log.status === "error" 
                  ? "bg-rose-50/30 border-rose-150 hover:bg-rose-50/50" 
                  : log.status === "pending"
                    ? "bg-amber-50/20 border-amber-150 hover:bg-amber-50/35"
                    : "bg-emerald-50/10 border-emerald-150 hover:bg-emerald-50/20"
              }`}
            >
              {/* Header Info */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="flex items-center gap-2 flex-wrap">
                  {log.status === "error" ? (
                    <span className="inline-flex items-center gap-1 bg-rose-100 border border-rose-200 text-rose-800 text-[10px] font-black uppercase px-2 py-0.5 rounded-md">
                      <AlertCircle size={11} /> API Error
                    </span>
                  ) : log.status === "pending" ? (
                    <span className="inline-flex items-center gap-1 bg-amber-100 border border-amber-200 text-amber-800 text-[10px] font-black uppercase px-2 py-0.5 rounded-md">
                      <Clock size={11} /> En Cola
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 bg-emerald-100 border border-emerald-200 text-emerald-800 text-[10px] font-black uppercase px-2 py-0.5 rounded-md">
                      <CheckCircle2 size={11} /> Éxito
                    </span>
                  )}

                  <span className="text-xs font-black text-zinc-900 truncate max-w-[200px]">
                    {log.postTitle}
                  </span>

                  <span className="text-[9px] font-mono font-bold uppercase tracking-wider bg-zinc-100 border border-zinc-200 text-zinc-650 px-1.5 py-0.5 rounded">
                    {log.platform}
                  </span>
                </div>

                <div className="flex items-center gap-1.5 text-[10px] text-zinc-400 font-mono font-bold">
                  <Clock size={11} />
                  <span>{log.timestamp}</span>
                </div>
              </div>

              {/* Message Details */}
              <div className="text-xs text-zinc-750 font-medium leading-relaxed pl-1">
                {log.message}
                {log.accountName && (
                  <span className="ml-1.5 font-bold text-indigo-700">
                    (&rarr; {log.accountName})
                  </span>
                )}
              </div>

              {/* Details & Metadata Section */}
              {(log.publicationId || log.technicalDetails) && (
                <div className="bg-zinc-950 text-zinc-200 font-mono text-[10.5px] p-3 rounded-xl border border-zinc-850 mt-1 flex flex-col gap-2">
                  {log.publicationId && (
                    <div className="flex items-center justify-between gap-4 border-b border-zinc-900 pb-1.5">
                      <span className="text-zinc-500 font-bold shrink-0">ID de Recurso:</span>
                      <span className="text-emerald-400 truncate font-extrabold max-w-[250px] flex items-center gap-1">
                        {log.publicationId}
                        <ExternalLink size={10} className="text-zinc-600 shrink-0 cursor-pointer hover:text-emerald-300" />
                      </span>
                    </div>
                  )}

                  {log.technicalDetails && (
                    <div className="flex flex-col gap-1">
                      <span className="text-zinc-500 font-bold">Detalles Técnicos / Respuesta del Servidor:</span>
                      <pre className="text-[10px] text-zinc-300 whitespace-pre-wrap leading-relaxed max-w-full overflow-x-auto select-all">
                        {log.technicalDetails}
                      </pre>
                    </div>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Footer statistics bar */}
      <div className="bg-zinc-50 border border-zinc-200 px-4 py-3.5 rounded-2xl flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-1.5 text-zinc-600 font-bold">
          <Cpu size={14} className="text-zinc-500 animate-spin animate-duration-3000" />
          <span>Motor del Servidor: Conectado</span>
        </div>
        <div className="flex items-center gap-3.5 font-mono font-bold text-[10.5px]">
          <span className="text-emerald-700">Éxitos: {logs.filter(l => l.status === "success").length}</span>
          <span className="text-rose-700">Errores: {logs.filter(l => l.status === "error").length}</span>
          <span className="text-zinc-500">Total: {logs.length}</span>
        </div>
      </div>

    </div>
  );
}

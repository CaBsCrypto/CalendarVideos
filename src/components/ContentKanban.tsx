import React, { useState, useEffect } from "react";
import { ContentItem, Status, Platform, ContentChannel } from "../types";
import { motion } from "motion/react";
import { 
  Calendar, 
  MessageSquare, 
  User, 
  ArrowLeftRight, 
  CheckCircle2, 
  Clock, 
  FileText, 
  UserCheck, 
  Plus,
  ArrowRight,
  ArrowLeft,
  Filter,
  GripVertical,
  Search,
  X
} from "lucide-react";

interface ContentKanbanProps {
  items: ContentItem[];
  onEditItem: (item: ContentItem) => void;
  onStatusChange: (itemId: string, newStatus: Status) => void;
  onQuickAddItem: (date: string) => void;
  teamMembers?: string[];
  channels?: ContentChannel[];
  onReorderItems?: (items: ContentItem[]) => void;
}

const COLUMNS: { id: Status; title: string; color: string; bg: string; text: string; iconBg: string }[] = [
  { 
    id: "idea", 
    title: "Ideas / Backlog", 
    color: "border-amber-250", 
    bg: "bg-amber-50/20", 
    text: "text-amber-800",
    iconBg: "bg-amber-100/75"
  },
  { 
    id: "researching", 
    title: "Investigación", 
    color: "border-blue-250", 
    bg: "bg-blue-50/20", 
    text: "text-blue-800",
    iconBg: "bg-blue-100/75"
  },
  { 
    id: "drafted", 
    title: "En Redacción", 
    color: "border-violet-250", 
    bg: "bg-violet-50/20", 
    text: "text-violet-800",
    iconBg: "bg-violet-100/75"
  },
  { 
    id: "needs_review", 
    title: "Necesita Revisión", 
    color: "border-rose-250", 
    bg: "bg-rose-50/20", 
    text: "text-rose-800",
    iconBg: "bg-rose-100/75"
  },
  { 
    id: "scheduled", 
    title: "Agendado", 
    color: "border-indigo-250", 
    bg: "bg-indigo-50/20", 
    text: "text-indigo-800",
    iconBg: "bg-indigo-100/75"
  },
  { 
    id: "published", 
    title: "Publicado", 
    color: "border-emerald-250", 
    bg: "bg-emerald-50/20", 
    text: "text-emerald-800",
    iconBg: "bg-emerald-100/75"
  }
];

// Helper to determine urgency dynamically based on remaining days to the scheduled/publication date
const getTaskUrgency = (item: ContentItem, todayStr: string): { label: string; badgeClass: string; dotClass: string } => {
  if (item.status === "published") {
    return {
      label: "🟢 Publicado",
      badgeClass: "bg-emerald-50 text-emerald-700 border-emerald-200/50 hover:bg-emerald-100/50",
      dotClass: "bg-emerald-500",
    };
  }

  if (!item.date) {
    return {
      label: "⚪ Sin Fecha",
      badgeClass: "bg-zinc-50 text-zinc-500 border-zinc-200/50 hover:bg-zinc-100/50",
      dotClass: "bg-zinc-400",
    };
  }

  try {
    const todayParts = todayStr.split("-").map(Number);
    const itemParts = item.date.split("-").map(Number);

    if (todayParts.length === 3 && itemParts.length === 3) {
      const todayDate = new Date(todayParts[0], todayParts[1] - 1, todayParts[2]);
      const itemDate = new Date(itemParts[0], itemParts[1] - 1, itemParts[2]);
      
      const oneDayMs = 24 * 60 * 60 * 1000;
      const diffDays = Math.round((itemDate.getTime() - todayDate.getTime()) / oneDayMs);

      if (diffDays < 0) {
        return {
          label: "🔴 Demorado",
          badgeClass: "bg-rose-50 text-rose-700 border-rose-250 animate-pulse font-extrabold shadow-sm",
          dotClass: "bg-rose-500 animate-ping",
        };
      } else if (diffDays === 0) {
        return {
          label: "⚡ Crítico (Hoy)",
          badgeClass: "bg-amber-50 text-amber-705 border-amber-300 animate-pulse font-extrabold shadow-sm",
          dotClass: "bg-amber-500 animate-ping",
        };
      } else if (diffDays <= 2) {
        return {
          label: "🟠 Alta Prioridad",
          badgeClass: "bg-orange-50 text-orange-700 border-orange-200 font-bold",
          dotClass: "bg-orange-500",
        };
      } else if (diffDays <= 7) {
        return {
          label: "🔵 Media (Próximo)",
          badgeClass: "bg-blue-50 text-blue-700 border-blue-200/80",
          dotClass: "bg-blue-500",
        };
      } else {
        return {
          label: "⚪ Baja Prioridad",
          badgeClass: "bg-zinc-50 text-zinc-500 border-zinc-200/60",
          dotClass: "bg-zinc-400",
        };
      }
    }
  } catch (err) {
    console.error("Error computing task urgency", err);
  }

  return {
    label: "⚪ Planificado",
    badgeClass: "bg-zinc-50 text-zinc-500 border-zinc-200/60",
    dotClass: "bg-zinc-400",
  };
};

export default function ContentKanban({
  items,
  onEditItem,
  onStatusChange,
  onQuickAddItem,
  teamMembers,
  channels,
  onReorderItems
}: ContentKanbanProps) {
  const finalTeamMembers = ["Todos", ...(teamMembers || [
    "Sofi (Copywriter)",
    "Alex (Designer)",
    "Martín (Video Editor)",
    "Lucía (Social Lead)",
    "Edu (Growth Marketing)"
  ])];

  const [assigneeFilter, setAssigneeFilter] = useState("Todos");
  const [platformFilter, setPlatformFilter] = useState<Platform | "All">("All");
  const [searchQuery, setSearchQuery] = useState("");

  // States to handle pending WIP workload limits and user confirmation before moving/dragging
  const [itemsBeforeDrag, setItemsBeforeDrag] = useState<ContentItem[] | null>(null);
  const [wipConfirmation, setWipConfirmation] = useState<{
    colId: Status;
    limit: number;
    pendingAction: () => void;
  } | null>(null);

  const handleConfirmWIPMove = () => {
    if (wipConfirmation) {
      wipConfirmation.pendingAction();
      setWipConfirmation(null);
      setItemsBeforeDrag(null);
    }
  };

  const handleCancelWIPMove = () => {
    if (itemsBeforeDrag) {
      setLocalItems(itemsBeforeDrag);
    }
    setWipConfirmation(null);
    setItemsBeforeDrag(null);
  };

  const checkAndConfirmWIPMove = (
    itemId: string,
    targetColId: Status,
    onConfirm: () => void,
    onCancel: () => void
  ) => {
    const originalItem = (itemsBeforeDrag || items).find((i) => i.id === itemId);
    if (!originalItem) {
      onConfirm();
      return;
    }

    // Checking if the item actually changes columns. Sorting inside the same column is fine.
    if (originalItem.status === targetColId) {
      onConfirm();
      return;
    }

    const targetColItemsCount = (itemsBeforeDrag || items).filter((i) => i.status === targetColId).length;
    const limit = columnLimits[targetColId] || 999;

    if (targetColItemsCount >= limit) {
      setWipConfirmation({
        colId: targetColId,
        limit,
        pendingAction: onConfirm,
      });
    } else {
      onConfirm();
    }
  };

  const todayDateStr = (() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  })();

  const todayLabel = (() => {
    const d = new Date();
    const months = ["Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Sep", "Oct", "Nov", "Dic"];
    return `Hoy (${d.getDate()} ${months[d.getMonth()]})`;
  })();

  // Collapsed columns state for horizontal Trello-style layout
  const [collapsedColumns, setCollapsedColumns] = useState<Record<Status, boolean>>(() => {
    const saved = localStorage.getItem("planner_kanban_collapsed");
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        // Fallback
      }
    }
    return {
      idea: false,
      researching: false,
      drafted: false,
      needs_review: false,
      scheduled: false,
      published: false
    };
  });

  const toggleColumnCollapse = (colId: Status) => {
    setCollapsedColumns(prev => {
      const updated = { ...prev, [colId]: !prev[colId] };
      localStorage.setItem("planner_kanban_collapsed", JSON.stringify(updated));
      return updated;
    });
  };

  // Persistent Work-in-Progress (WIP) workload limits per column to prevent burnout
  const [columnLimits, setColumnLimits] = useState<Record<Status, number>>(() => {
    const saved = localStorage.getItem("planner_kanban_limits");
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        // Fallback to default limits
      }
    }
    return {
      idea: 6,
      researching: 3,
      drafted: 4,
      needs_review: 4,
      scheduled: 5,
      published: 8
    };
  });

  // Persist workload limits whenever adjusted by the team
  useEffect(() => {
    localStorage.setItem("planner_kanban_limits", JSON.stringify(columnLimits));
  }, [columnLimits]);

  // Local transient order to keep drag and drop reordering responsive at 120 FPS
  const [localItems, setLocalItems] = useState<ContentItem[]>(items);

  // Drag and drop states
  const [draggingItemId, setDraggingItemId] = useState<string | null>(null);
  const [dragOverColId, setDragOverColId] = useState<Status | null>(null);

  // Mobile navigation state (which column tab to focus on cellular views)
  const [activeMobileColumn, setActiveMobileColumn] = useState<Status>("idea");

  // Sync back local items with external updates when not dragging
  useEffect(() => {
    if (!draggingItemId) {
      setLocalItems(items);
    }
  }, [items, draggingItemId]);

  // Filter content
  const filteredItems = localItems.filter((item) => {
    const matchesAssignee = assigneeFilter === "Todos" || item.assignedTo === assigneeFilter;
    const matchesPlatform = platformFilter === "All" || item.platform === platformFilter;
    
    const query = searchQuery.trim().toLowerCase();
    const matchesSearch = !query || 
      (item.title || "").toLowerCase().includes(query) ||
      (item.idea || "").toLowerCase().includes(query) ||
      (item.body || "").toLowerCase().includes(query) ||
      (item.assignedTo || "").toLowerCase().includes(query) ||
      (item.platform || "").toLowerCase().includes(query);

    return matchesAssignee && matchesPlatform && matchesSearch;
  });

  const getPlatformIcon = (plat: Platform) => {
    switch (plat) {
      case "youtube": return "📺";
      case "twitter": return "🐦";
      case "linkedin": return "💼";
      case "tiktok": return "🎵";
      case "instagram": return "📸";
      case "blog": return "✍️";
      default: return "📄";
    }
  };

  // Drag over target card: immediately swaps position in local state for dynamic custom animation feedback
  const handleDragOverCard = (e: React.DragEvent, targetItem: ContentItem) => {
    e.preventDefault();
    if (!draggingItemId || draggingItemId === targetItem.id) return;

    const draggedIdx = localItems.findIndex((i) => i.id === draggingItemId);
    const targetIdx = localItems.findIndex((i) => i.id === targetItem.id);

    if (draggedIdx === -1 || targetIdx === -1) return;

    if (draggedIdx !== targetIdx) {
      const nextItems = [...localItems];
      const [draggedItem] = nextItems.splice(draggedIdx, 1);
      
      const updatedItem = {
        ...draggedItem,
        status: targetItem.status
      };

      nextItems.splice(targetIdx, 0, updatedItem);
      setLocalItems(nextItems);
    }
  };

  // Drag over empty column area or when column has no card: appends or moves card status
  const handleDragOverColumn = (e: React.DragEvent, colId: Status) => {
    e.preventDefault();
    if (!draggingItemId) return;

    const item = localItems.find((i) => i.id === draggingItemId);
    if (!item || item.status === colId) return;

    const draggedIdx = localItems.findIndex((i) => i.id === draggingItemId);
    if (draggedIdx === -1) return;

    const nextItems = [...localItems];
    const [draggedItem] = nextItems.splice(draggedIdx, 1);
    
    const updatedItem = {
      ...draggedItem,
      status: colId
    };

    // Find the last index of items in this column
    const lastItemOfColIdx = nextItems.map((item, index) => ({ item, index }))
                                      .filter((x) => x.item.status === colId)
                                      .pop()?.index;

    if (lastItemOfColIdx !== undefined) {
      nextItems.splice(lastItemOfColIdx + 1, 0, updatedItem);
    } else {
      nextItems.push(updatedItem);
    }

    setLocalItems(nextItems);
  };

  const shiftStatus = (itemId: string, currentStatus: Status, direction: "left" | "right") => {
    const statuses: Status[] = ["idea", "researching", "drafted", "needs_review", "scheduled", "published"];
    const currentIndex = statuses.indexOf(currentStatus);
    let nextIndex = direction === "left" ? currentIndex - 1 : currentIndex + 1;
    if (nextIndex >= 0 && nextIndex < statuses.length) {
      const nextStatus = statuses[nextIndex];
      
      const handleProceedShift = () => {
        const updatedList = localItems.map((i) => {
          if (i.id === itemId) return { ...i, status: nextStatus };
          return i;
        });

        const finalized = updatedList.map((item, idx) => ({
          ...item,
          order: idx
        }));

        setLocalItems(finalized);
        onReorderItems?.(finalized);
        onStatusChange(itemId, nextStatus);
        setActiveMobileColumn(nextStatus);
        setItemsBeforeDrag(null);
      };

      const handleCancelShift = () => {
        // Safe rejection, no state updates
      };

      // Set itemsBeforeDrag to current state so we can restore if needed
      setItemsBeforeDrag([...localItems]);

      checkAndConfirmWIPMove(itemId, nextStatus, handleProceedShift, handleCancelShift);
    }
  };

  // Extract assignee initials if present
  const getInitials = (name?: string) => {
    if (!name) return "👤";
    const parts = name.split(" ");
    if (parts.length >= 2) {
      return (parts[0][0] + parts[1][0]).toUpperCase();
    }
    return name.substring(0, 2).toUpperCase();
  };

  return (
    <div id="kanban-module-container" className="flex flex-col gap-5 mt-2 animate-in fade-in duration-200">
      
      {/* WIP WORKLOAD LIMIT EXCEEDED MANUAL CONFIRMATION TOAST */}
      {wipConfirmation && (
        <div id="wip-warning-toast" className="bg-amber-50 border-2 border-amber-300 p-4 rounded-2xl shadow-sm flex flex-col sm:flex-row items-center justify-between gap-4 animate-in slide-in-from-top-4 duration-300">
          <div className="flex items-center gap-3">
            <span className="text-2xl animate-bounce shrink-0">⚠️</span>
            <div>
              <h4 className="text-xs font-black text-amber-900 uppercase">Confirmación de Límite WIP Excedido</h4>
              <p className="text-[11.5px] text-amber-850 mt-0.5 leading-relaxed">
                La columna <strong className="text-amber-950 font-extrabold">"{COLUMNS.find(c => c.id === wipConfirmation.colId)?.title.split(" / ")[0]}"</strong> ya ha alcanzado su límite de trabajo predefinido (WIP: {wipConfirmation.limit} ítems). ¿Deseas proceder con el movimiento de todas formas?
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0 w-full sm:w-auto justify-end">
            <button
              id="wip-confirm-btn"
              onClick={handleConfirmWIPMove}
              className="px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white font-extrabold text-[10.5px] uppercase rounded-xl shadow-xs transition-all cursor-pointer whitespace-nowrap active:scale-95"
            >
              Sí, proceder
            </button>
            <button
              id="wip-cancel-btn"
              onClick={handleCancelWIPMove}
              className="px-4 py-2 bg-white hover:bg-zinc-150 text-zinc-700 font-extrabold text-[10.5px] uppercase rounded-xl transition-all cursor-pointer whitespace-nowrap active:scale-95 border border-zinc-200 shadow-3xs"
            >
              No, cancelar
            </button>
          </div>
        </div>
      )}
      
      {/* Filters / Utility Bar */}
      <div id="kanban-filter-header" className="bg-white p-4 rounded-2xl border border-zinc-150 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-3xs">
        <div className="flex flex-col sm:flex-row sm:items-center gap-3 w-full md:w-auto">
          <div className="flex items-center gap-2">
            <Filter size={15} className="text-zinc-500" />
            <span className="text-xs font-bold text-zinc-700 shrink-0">Tablero de Trabajo</span>
          </div>

          {/* Quick Search Bar */}
          <div className="relative w-full sm:w-64">
            <span className="absolute inset-y-0 left-0 flex items-center pl-3 pointer-events-none text-zinc-400">
              <Search size={13} />
            </span>
            <input
              id="kanban-search-input"
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Buscar título o contenido de la idea..."
              className="w-full bg-zinc-50 hover:bg-zinc-100/50 focus:bg-white text-xs pl-8 pr-8 py-1.5 rounded-lg border border-zinc-200 focus:outline-none focus:ring-2 focus:ring-indigo-100 focus:border-indigo-500 transition duration-150 text-zinc-850 font-medium"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                className="absolute inset-y-0 right-0 flex items-center pr-2.5 text-zinc-400 hover:text-zinc-650 cursor-pointer"
                title="Limpiar búsqueda"
              >
                <X size={13} className="hover:scale-110 active:scale-90 transition-all" />
              </button>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 w-full md:w-auto justify-between md:justify-end">
          {/* Filter standard creators */}
          <div className="flex items-center gap-1.5">
            <span className="text-[10px] uppercase font-bold text-zinc-400 font-mono">Responsable:</span>
            <select
              value={assigneeFilter}
              onChange={(e) => setAssigneeFilter(e.target.value)}
              className="bg-zinc-50 border border-zinc-200 text-xs px-2.5 py-1.5 rounded-lg text-zinc-700 focus:outline-none focus:ring-1 focus:ring-indigo-500 cursor-pointer"
            >
              {finalTeamMembers.map((member) => (
                <option key={member} value={member}>
                  {member}
                </option>
              ))}
            </select>
          </div>

          {/* Filter platform */}
          <div className="flex items-center gap-1.5">
            <span className="text-[10px] uppercase font-bold text-zinc-400 font-mono">Red Social:</span>
            <select
              value={platformFilter}
              onChange={(e) => setPlatformFilter(e.target.value as Platform | "All")}
              className="bg-zinc-50 border border-zinc-200 text-xs px-2.5 py-1.5 rounded-lg text-zinc-700 focus:outline-none focus:ring-1 focus:ring-indigo-500 cursor-pointer"
            >
              <option value="All">Todas las Redes</option>
              <option value="youtube">YouTube</option>
              <option value="twitter">Twitter (X)</option>
              <option value="linkedin">LinkedIn</option>
              <option value="tiktok">TikTok</option>
              <option value="blog">Blog</option>
            </select>
          </div>

          <button
            onClick={() => onQuickAddItem(new Date().toISOString().split("T")[0])}
            className="px-3.5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold text-[11px] rounded-lg transition flex items-center gap-1 cursor-pointer shadow-3xs hover:shadow-2xs"
          >
            <Plus size={12} /> Nueva Idea
          </button>
        </div>
      </div>

      {/* MOBILE SEGMENT SELECTOR: Improves space constraints significantly on devices */}
      <div className="flex md:hidden bg-zinc-100 p-1 rounded-2xl gap-1 overflow-x-auto scrollbar-none shadow-inner">
        {COLUMNS.map((col) => {
          const colItemsCount = filteredItems.filter((i) => i.status === col.id).length;
          const isSelected = activeMobileColumn === col.id;
          return (
            <button
              key={col.id}
              onClick={() => setActiveMobileColumn(col.id)}
              className={`flex-1 min-w-[95px] text-center py-2 px-2.5 rounded-xl text-[10.5px] font-bold font-sans transition-all flex flex-col items-center justify-center gap-0.5 select-none shrink-0 ${
                isSelected 
                  ? "bg-white text-indigo-700 shadow-sm border border-zinc-100 scale-95" 
                  : "text-zinc-500 hover:text-zinc-800 hover:bg-white/40"
              }`}
            >
              <span className="truncate max-w-full font-extrabold">{col.title.split(" / ")[0]}</span>
              <span className={`text-[8.5px] px-1.5 py-0.2 rounded-full font-mono font-black leading-none ${
                isSelected ? `${col.iconBg} ${col.text}` : "bg-zinc-200 text-zinc-600"
              }`}>
                {colItemsCount}
              </span>
            </button>
          );
        })}
      </div>

      {/* Grid of columns */}
      <div id="kanban-grid-cols" className="flex flex-col md:flex-row md:overflow-x-auto md:pb-4 gap-4 items-start w-full min-h-[550px] scrollbar-thin scrollbar-thumb-zinc-300">
        {COLUMNS.map((col) => {
          const colItems = filteredItems.filter((i) => i.status === col.id);
          const isMobileHidden = activeMobileColumn !== col.id;
          const isDragOver = dragOverColId === col.id;
          const isLimitReached = colItems.length >= (columnLimits[col.id] || 999);
          const isCollapsed = collapsedColumns[col.id];

          const totalReach = colItems.reduce((acc, item) => acc + (Number(item.reachEstimate) || 0), 0);
          const totalLikes = colItems.reduce((acc, item) => acc + (Number(item.likesEstimate) || 0), 0);
          const totalShares = colItems.reduce((acc, item) => acc + (Number(item.sharesEstimate) || 0), 0);

          return (
            <div 
              key={col.id} 
              onDragOver={(e) => {
                e.preventDefault();
                if (dragOverColId !== col.id) {
                  setDragOverColId(col.id);
                }
                handleDragOverColumn(e, col.id);
              }}
              onDragEnter={(e) => {
                e.preventDefault();
                setDragOverColId(col.id);
              }}
              onDragLeave={() => {
                if (dragOverColId === col.id) {
                  setDragOverColId(null);
                }
              }}
              onDrop={(e) => {
                e.preventDefault();
                setDragOverColId(null);
                
                const itemId = draggingItemId || e.dataTransfer.getData("text/plain");
                if (!itemId) {
                  setDraggingItemId(null);
                  return;
                }

                const handleProceedMove = () => {
                  const finalized = localItems.map((item, idx) => ({
                    ...item,
                    order: idx
                  }));

                  if (onReorderItems) {
                    onReorderItems(finalized);
                  } else {
                    onStatusChange(itemId, col.id);
                  }
                  setDraggingItemId(null);
                  setItemsBeforeDrag(null);
                };

                const handleCancelMove = () => {
                  if (itemsBeforeDrag) {
                    setLocalItems(itemsBeforeDrag);
                  }
                  setDraggingItemId(null);
                  setItemsBeforeDrag(null);
                };

                checkAndConfirmWIPMove(itemId, col.id, handleProceedMove, handleCancelMove);
              }}
              className={`rounded-2xl border transition-all duration-300 p-3.5 ${
                isMobileHidden ? "hidden md:flex" : "flex"
              } ${
                isCollapsed
                  ? "md:w-[56px] md:min-w-[56px] md:p-2.5 h-[500px] flex flex-col items-center justify-start bg-zinc-100/60 border-zinc-200 select-none shadow-3xs"
                  : `md:w-[290px] md:min-w-[290px] md:shrink-0 lg:w-[310px] lg:min-w-[310px] h-full min-h-[500px] flex flex-col justify-between ${
                      isDragOver 
                        ? isLimitReached
                          ? "border-rose-400 border-dashed bg-rose-50/20 ring-4 ring-rose-500/15 shadow-[0_0_22px_rgba(239,68,68,0.25)] scale-[1.01]"
                          : "border-dashed border-indigo-400 bg-indigo-50/40 ring-4 ring-indigo-500/10 scale-[1.01]" 
                        : isLimitReached
                          ? `border-rose-300 bg-rose-50/10 ${col.bg}`
                          : `${col.color} ${col.bg}`
                    }`
              }`}
            >
              {isCollapsed ? (
                /* Collapsed Column View */
                <div className="flex flex-col items-center gap-4 h-full w-full py-2 select-none">
                  {/* Expand button */}
                  <button
                    onClick={() => toggleColumnCollapse(col.id)}
                    className="h-7 w-7 rounded-lg bg-white border border-zinc-200 hover:bg-zinc-100 flex items-center justify-center cursor-pointer text-zinc-600 transition shadow-3xs"
                    title="Expandir columna"
                  >
                    <ArrowLeftRight size={11} className="text-zinc-500" />
                  </button>

                  {/* Badge with count */}
                  <span className={`text-[10px] font-black px-1.5 py-0.5 rounded-md leading-none ${col.iconBg} ${col.text}`}>
                    {colItems.length}
                  </span>

                  {/* Vertically rotated heading */}
                  <div className="flex-1 flex items-center justify-center overflow-hidden my-4">
                    <h4 
                      className="text-[11.5px] font-black tracking-widest text-zinc-650 uppercase font-sans whitespace-nowrap"
                      style={{ writingMode: "vertical-lr", transform: "rotate(180deg)" }}
                    >
                      {col.title.split(" / ")[0]}
                    </h4>
                  </div>
                </div>
              ) : (
                /* Standard Column View */
                <>
                  <div>
                    {/* Column header */}
                    <div className="flex items-center justify-between mb-3.5 border-b border-zinc-150 pb-2 flex-wrap gap-1.5">
                      <div className="flex items-center gap-1.5">
                        {/* Mobile back navigation to previous column */}
                        {(() => {
                          const colIdx = COLUMNS.findIndex(v => v.id === col.id);
                          if (colIdx > 0) {
                            return (
                              <button
                                onClick={() => setActiveMobileColumn(COLUMNS[colIdx - 1].id)}
                                className="flex md:hidden p-1 bg-zinc-100 hover:bg-zinc-200 text-zinc-600 rounded-lg shrink-0 transition cursor-pointer"
                                title="Anterior etapa"
                              >
                                <ArrowLeft size={11} />
                              </button>
                            );
                          }
                          return null;
                        })()}

                        <span className={`text-[9.5px] font-black px-2 py-0.5 rounded-md transition-all ${
                          isLimitReached 
                            ? "bg-rose-500 text-white animate-pulse" 
                            : `${col.iconBg} ${col.text}`
                        }`}>
                          {colItems.length}
                        </span>
                        
                        <h4 className="text-[11.5px] font-black tracking-tight text-zinc-800 uppercase font-sans flex items-center gap-1">
                          <span>{col.title.split(" / ")[0]}</span>
                          {isLimitReached && (
                            <span className="h-1.5 w-1.5 rounded-full bg-rose-500 animate-ping inline-block" title="Límite alcanzado" />
                          )}
                        </h4>

                        {/* Mobile forward navigation to next column */}
                        {(() => {
                          const colIdx = COLUMNS.findIndex(v => v.id === col.id);
                          if (colIdx < COLUMNS.length - 1) {
                            return (
                              <button
                                onClick={() => setActiveMobileColumn(COLUMNS[colIdx + 1].id)}
                                className="flex md:hidden p-1 bg-zinc-100 hover:bg-zinc-200 text-zinc-600 rounded-lg shrink-0 transition cursor-pointer"
                                title="Siguiente etapa"
                              >
                                <ArrowRight size={11} />
                              </button>
                            );
                          }
                          return null;
                        })()}
                      </div>

                      <div className="flex items-center gap-1.5">
                        {/* Minimize / Collapse Button */}
                        <button
                          onClick={() => toggleColumnCollapse(col.id)}
                          className="p-1 hover:bg-zinc-200/50 rounded text-zinc-500 hover:text-zinc-800 transition cursor-pointer hidden md:block"
                          title="Colapsar columna horizontalmente"
                        >
                          <ArrowLeftRight size={11} />
                        </button>

                        {/* Limit control adjustments (WIP limit) */}
                        <div className="flex items-center gap-1 text-[9.5px] shrink-0 bg-zinc-100 border border-zinc-200/60 px-1.5 py-0.5 rounded-lg font-sans select-none">
                          <span className="text-zinc-400 font-bold">Lím:</span>
                          <button
                            onClick={() => setColumnLimits(prev => ({ ...prev, [col.id]: Math.max(1, prev[col.id] - 1) }))}
                            className="px-1 font-extrabold text-zinc-500 hover:text-indigo-600 transition cursor-pointer select-none"
                            title="Disminuir límite"
                          >
                            -
                          </button>
                          <span className={`font-mono text-[9px] font-black min-w-[12px] text-center ${isLimitReached ? "text-rose-600 font-extrabold" : "text-zinc-700"}`}>
                            {columnLimits[col.id]}
                          </span>
                          <button
                            onClick={() => setColumnLimits(prev => ({ ...prev, [col.id]: prev[col.id] + 1 }))}
                            className="px-1 font-extrabold text-zinc-500 hover:text-indigo-600 transition cursor-pointer select-none"
                            title="Aumentar límite"
                          >
                            +
                          </button>
                        </div>
                      </div>
                    </div>

                    {/* Column Statistics - Projected Reach & Engagement */}
                    <div className="mb-3.5 p-2.5 bg-white/70 backdrop-blur-sm border border-zinc-200/50 rounded-xl flex flex-col gap-1 shadow-sm select-none animate-in fade-in duration-200">
                      <div className="flex items-center justify-between">
                        <span className="text-[9px] font-extrabold text-zinc-400 uppercase tracking-wider font-sans">
                          Alcance total (Reach)
                        </span>
                        <span className="text-[10px] font-black text-indigo-700 font-mono bg-indigo-50 px-1.5 py-0.5 rounded-md flex items-center gap-1">
                          👁️ {totalReach >= 1000000 
                            ? `${(totalReach / 1000000).toFixed(1)}M` 
                            : totalReach >= 1000 
                              ? `${(totalReach / 1000).toFixed(1)}k` 
                              : totalReach}
                        </span>
                      </div>
                      {(totalLikes > 0 || totalShares > 0) && (
                        <div className="flex items-center justify-between text-[8px] border-t border-zinc-100 pt-1 text-zinc-500 font-sans">
                          <span className="text-zinc-400 font-medium">Reacción estim.</span>
                          <div className="flex gap-2 font-mono font-bold">
                            {totalLikes > 0 && <span className="text-rose-600" title="Total Likes">❤️ {totalLikes >= 1000 ? `${(totalLikes/1000).toFixed(1)}k` : totalLikes}</span>}
                            {totalShares > 0 && <span className="text-emerald-600" title="Total Shares">🔄 {totalShares >= 1000 ? `${(totalShares/1000).toFixed(1)}k` : totalShares}</span>}
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Resumen Diario widget */}
                    {(() => {
                      const todayItems = colItems.filter((i) => i.date === todayDateStr);
                      const count = todayItems.length;
                      return (
                        <div 
                          className={`mb-3 p-2.5 bg-gradient-to-r ${
                            count > 0 
                              ? "from-amber-50 to-amber-100/50 border-amber-200 text-amber-950" 
                              : "from-zinc-50 to-zinc-100/30 border-zinc-150 text-zinc-650"
                          } border rounded-xl flex items-center justify-between select-none shadow-3xs hover:shadow-2xs transition-all duration-200`}
                        >
                          <div className="flex items-center gap-2">
                            <span className="relative flex h-2 w-2">
                              {count > 0 && (
                                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75"></span>
                              )}
                              <span className={`relative inline-flex rounded-full h-2 w-2 ${count > 0 ? "bg-amber-500 animate-pulse" : "bg-zinc-300"}`}></span>
                            </span>
                            <div className="flex flex-col">
                              <span className="text-[8px] font-black uppercase tracking-widest text-zinc-400 leading-none">Resumen Diario</span>
                              <span className="text-[10px] font-bold text-zinc-700 mt-1 leading-none">{todayLabel}</span>
                            </div>
                          </div>
                          
                          <div className="flex items-center">
                            {count > 0 ? (
                              <span className="bg-amber-150 text-amber-950 border border-amber-300/40 text-[9px] font-black px-1.5 py-0.5 rounded-lg flex items-center gap-1">
                                <span className="animate-bounce">🔔</span> {count} {count === 1 ? "vence hoy" : "vencen hoy"}
                              </span>
                            ) : (
                              <span className="text-[9px] font-bold text-zinc-400 font-mono px-1 py-0.5">
                                0 pendientes
                              </span>
                            )}
                          </div>
                        </div>
                      );
                    })()}

                    {/* Overlimit Warning Banner when card is dragged over has reached capacity */}
                    {isDragOver && isLimitReached && (
                      <div className="mb-2.5 p-2 rounded-xl bg-rose-50 border border-rose-200 text-rose-750 text-rose-700 font-semibold font-sans text-[10px] flex items-center gap-1.5 animate-in slide-in-from-top-2 duration-150">
                        <span className="animate-bounce shrink-0">⚠️</span>
                        <span>Límite de trabajo (WIP) alcanzado</span>
                      </div>
                    )}

                    {/* Column content items */}
                    <div className="flex flex-col gap-2.5 overflow-y-auto max-h-[600px] pr-1">
                      {colItems.length > 0 ? (
                        colItems.map((item) => (
                          <motion.div
                            layout
                            key={item.id}
                            onClick={() => onEditItem(item)}
                            draggable="true"
                            onDragStart={(e) => {
                              const dragEvent = e as unknown as React.DragEvent;
                              dragEvent.dataTransfer.setData("text/plain", item.id);
                              dragEvent.dataTransfer.effectAllowed = "move";
                              setDraggingItemId(item.id);
                              setItemsBeforeDrag([...localItems]);
                            }}
                            onDragOver={(e) => {
                              e.preventDefault();
                              e.stopPropagation(); // Avoid triggering column-level reordering
                              handleDragOverCard(e, item);
                            }}
                            onDragEnd={() => {
                              setDraggingItemId(null);
                              setDragOverColId(null);
                              // If there is an active WIP confirmation, let it handle the commit or revert
                              if (wipConfirmation) {
                                return;
                              }
                              // Ensure we save the order when drag ends normally
                              const finalized = localItems.map((item, idx) => ({
                                ...item,
                                order: idx
                              }));
                              onReorderItems?.(finalized);
                              setItemsBeforeDrag(null);
                            }}
                            className={`group bg-white p-3 rounded-xl border border-zinc-150 hover:border-indigo-400 hover:shadow-md hover:scale-[1.025] active:scale-[0.985] transition-all duration-200 cursor-grab active:cursor-grabbing relative select-none ${
                              draggingItemId === item.id 
                                ? "opacity-35 border-dashed border-indigo-300 scale-95 shadow-inner" 
                                : ""
                            }`}
                          >
                            {/* Upper line: Platform token & initials */}
                            <div className="flex items-center justify-between gap-1 mb-2">
                              <span className="text-[9px] font-extrabold font-mono text-zinc-500 bg-zinc-50 px-1.5 py-0.5 rounded border border-zinc-100 uppercase tracking-tight flex items-center gap-1">
                                <span>{getPlatformIcon(item.platform)}</span>
                                <span>{item.platform}</span>
                              </span>

                              <div className="flex items-center gap-1">
                                {/* Grip Indicator to denote draggable layout */}
                                <GripVertical size={11} className="text-zinc-300 group-hover:text-zinc-400 transition cursor-grab" />
                                <span 
                                  className="h-5 w-5 rounded-full bg-zinc-150 text-[8px] font-bold font-mono text-zinc-700 flex items-center justify-center border border-white"
                                  title={item.assignedTo || "Sin responsable asignado"}
                                >
                                  {getInitials(item.assignedTo)}
                                </span>
                              </div>
                            </div>

                            {/* Urgency & Priority Badge based on publication date */}
                            {(() => {
                              const urgency = getTaskUrgency(item, todayDateStr);
                              return (
                                <div className="mb-2 flex items-center select-none">
                                  <span className={`text-[8px] font-black tracking-wider uppercase px-2 py-0.5 rounded-full border flex items-center gap-1.5 shadow-3xs leading-none transition-all duration-300 ${urgency.badgeClass}`}>
                                    <span className={`h-1.5 w-1.5 rounded-full ${urgency.dotClass}`} />
                                    {urgency.label}
                                  </span>
                                </div>
                              );
                            })()}

                            {/* Title & Idea Summary */}
                            <h5 className="text-[11px] font-black text-zinc-900 group-hover:text-indigo-700 transition leading-snug">
                              {item.title}
                            </h5>
                            <p className="text-[10px] text-zinc-400 mt-1 truncate">
                              {item.idea ?? ""}
                            </p>

                            {item.channelId && (
                              <div className="mt-1.5 flex flex-wrap">
                                <span className="text-[8px] font-black uppercase font-sans px-1.5 py-0.5 bg-zinc-100 text-zinc-700 rounded-md border border-zinc-200 shadow-sm leading-none">
                                  {channels?.find(c => c.id === item.channelId)?.name || item.channelId}
                                </span>
                              </div>
                            )}

                            {/* Custom tags */}
                            {item.tags && item.tags.length > 0 && (
                              <div className="mt-2 flex flex-wrap gap-1">
                                {item.tags.map((t) => (
                                  <span key={t} className="text-[8px] font-black uppercase font-mono px-1.5 py-0.5 bg-indigo-50 text-indigo-700 rounded border border-indigo-150 shadow-3xs leading-none">
                                    #{t}
                                  </span>
                                ))}
                              </div>
                            )}

                            {/* Lower elements: date banner & comments counter */}
                            <div className="flex flex-col gap-2 mt-3 pt-2.5 border-t border-zinc-100 text-[9px] font-mono text-zinc-500">
                              <div className="flex items-center justify-between">
                                <span className={`flex items-center gap-1.5 opacity-90 ${item.date === todayDateStr ? "text-amber-700 font-extrabold" : ""}`}>
                                  <Clock size={10} className={item.date === todayDateStr ? "text-amber-500 animate-pulse" : ""} />
                                  <span>{item.date}</span>
                                  {item.date === todayDateStr && (
                                    <span className="text-[7.5px] bg-amber-100 text-amber-950 border border-amber-300/40 px-1 py-0.2 rounded font-sans uppercase font-black tracking-wider animate-pulse leading-none select-none">
                                      HOY 🔔
                                    </span>
                                  )}
                                </span>

                                <div className="flex items-center gap-2">
                                  {item.comments && item.comments.length > 0 && (
                                    <span className="flex items-center gap-0.5 text-indigo-600 bg-indigo-50 px-1 py-0.5 rounded font-bold" title="Comentarios del equipo">
                                      <MessageSquare size={9} />
                                      {item.comments.length}
                                    </span>
                                  )}
                                </div>
                              </div>

                              {/* State shift controls panel: responsive, non-overlapping, and super touch-friendly */}
                              <div className="flex items-center justify-between gap-1 bg-zinc-50 border border-zinc-150 rounded-lg p-1.5 mt-1 select-none">
                                <span className="text-[8px] font-black text-zinc-400 uppercase tracking-widest font-sans pl-1">
                                  Estado:
                                </span>
                                
                                <div className="flex items-center gap-1.5">
                                  {col.id !== "idea" && (
                                    <button
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        shiftStatus(item.id, item.status, "left");
                                      }}
                                      className="p-1 hover:bg-white rounded border border-zinc-200 text-zinc-650 hover:text-indigo-600 transition cursor-pointer flex items-center justify-center bg-white shadow-3xs"
                                      title="Mover a etapa anterior"
                                    >
                                      <ArrowLeft size={10} />
                                    </button>
                                  )}
                                  
                                  <span className="text-[8.5px] font-bold text-zinc-500 bg-zinc-200/40 px-1.5 py-0.5 rounded uppercase font-mono max-w-[80px] truncate">
                                    {col.title.split(" / ")[0]}
                                  </span>

                                  {col.id !== "published" && (
                                    <button
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        shiftStatus(item.id, item.status, "right");
                                      }}
                                      className="p-1 hover:bg-white rounded border border-zinc-200 text-zinc-650 hover:text-indigo-605 transition cursor-pointer flex items-center justify-center bg-white shadow-3xs"
                                      title="Mover a etapa siguiente"
                                    >
                                      <ArrowRight size={10} />
                                    </button>
                                  )}
                                </div>
                              </div>
                            </div>
                          </motion.div>
                        ))
                      ) : (
                        <div className="text-center py-8 text-zinc-400/80 rounded-xl bg-zinc-50/10 border border-dashed border-zinc-150 select-none">
                          <p className="text-[9.5px]">Vacío</p>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Quick column action */}
                  <button
                    onClick={() => onQuickAddItem(new Date().toISOString().split("T")[0])}
                    className="mt-4 w-full text-center py-1.5 rounded-lg border border-zinc-200 hover:bg-zinc-50 hover:border-indigo-300 text-[10px] font-bold text-zinc-505 hover:text-indigo-600 transition flex items-center justify-center gap-1 cursor-pointer bg-white"
                  >
                    <Plus size={10} /> Añadir a esta etapa
                  </button>
                </>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

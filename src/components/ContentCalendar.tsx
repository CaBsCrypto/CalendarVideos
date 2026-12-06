import React, { useState } from "react";
import { ContentItem, Platform, ContentChannel } from "../types";
import { 
  ChevronLeft, 
  ChevronRight, 
  Plus, 
  Youtube, 
  Twitter, 
  Linkedin, 
  Video, 
  BookOpen,
  Sparkles,
  CalendarDays,
  CalendarRange,
  ChevronDown,
  Check,
  Globe,
  Trash2,
  Pencil,
  X
} from "lucide-react";

interface ContentCalendarProps {
  items: ContentItem[];
  selectedDate: string; // YYYY-MM-DD
  onSelectDate: (date: string) => void;
  onEditItem: (item: ContentItem) => void;
  onQuickAddItem: (date: string) => void;
  channels?: ContentChannel[];
  activeChannelId?: string;
  setActiveChannelId?: (id: string) => void;
  onAddChannel?: (chan: ContentChannel) => void;
  onDeleteChannel?: (chanId: string, name: string) => void;
  onUpdateChannel?: (updatedChan: ContentChannel) => void;
}

export default function ContentCalendar({
  items,
  selectedDate,
  onSelectDate,
  onEditItem,
  onQuickAddItem,
  channels = [],
  activeChannelId = "All",
  setActiveChannelId,
  onAddChannel,
  onDeleteChannel,
  onUpdateChannel
}: ContentCalendarProps) {
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [showNewChannelForm, setShowNewChannelForm] = useState(false);
  const [newChanName, setNewChanName] = useState("");
  const [newChanColor, setNewChanColor] = useState("indigo");

  const [editingChannelId, setEditingChannelId] = useState<string | null>(null);
  const [editChanName, setEditChanName] = useState("");
  const [editChanColor, setEditChanColor] = useState("indigo");

  const colorOptions = [
    { value: "indigo", label: "Azul/Índigo", className: "bg-indigo-500" },
    { value: "sky", label: "Celeste/Sky", className: "bg-sky-500" },
    { value: "amber", label: "Naranja/Ámbar", className: "bg-amber-500" },
    { value: "emerald", label: "Verde/Esmeralda", className: "bg-emerald-500" },
    { value: "rose", label: "Coral/Rose", className: "bg-rose-500" },
    { value: "purple", label: "Púrpura/Violeta", className: "bg-purple-500" },
    { value: "red", label: "Rojo/Carmesí", className: "bg-red-500" }
  ];

  const getChannelColorCircle = (color: string) => {
    switch (color) {
      case "indigo":
      case "#6366f1":
        return "bg-indigo-500";
      case "sky": return "bg-sky-500";
      case "amber": return "bg-amber-500";
      case "emerald": return "bg-emerald-500";
      case "rose": return "bg-rose-500";
      case "purple": return "bg-purple-500";
      case "red": return "bg-red-500";
      default: return "bg-zinc-400";
    }
  };

  const handleCreateChannelInside = () => {
    if (!newChanName.trim()) return;
    const newChanId = `canal-${Date.now()}`;
    const newChan: ContentChannel = {
      id: newChanId,
      name: newChanName.trim(),
      color: newChanColor,
    };
    if (onAddChannel) {
      onAddChannel(newChan);
    }
    if (setActiveChannelId) {
      setActiveChannelId(newChanId);
    }
    setNewChanName("");
    setShowNewChannelForm(false);
  };

  const handleSaveEditChannel = (chanId: string) => {
    if (!editChanName.trim()) return;
    if (onUpdateChannel) {
      onUpdateChannel({
        id: chanId,
        name: editChanName.trim(),
        color: editChanColor
      });
    }
    setEditingChannelId(null);
  };

  // Get today's local date string (YYYY-MM-DD)
  const getTodayDateString = () => {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
  };

  const todayStr = getTodayDateString();
  const todayDateObj = new Date();
  const todayFormattedText = `Hoy (${todayDateObj.getDate()} de ${todayDateObj.toLocaleDateString("es-ES", { month: "short" })})`;

  // Base viewed calendar screen on current month
  const [currentDate, setCurrentDate] = useState(() => {
    const d = new Date();
    return new Date(d.getFullYear(), d.getMonth(), 1);
  });

  const [viewMode, setViewMode] = useState<"month" | "week" | "year" >("month");
  const [weekOffset, setWeekOffset] = useState(0); // 0 = current week, -1 = last week, etc.

  const monthNames = [
    "Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio",
    "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"
  ];

  const daysOfWeek = ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"];

  // Helper calculations for calendar grid
  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();

  // First day of target month (0 for Sunday, 1 for Monday...)
  const firstDayIndex = new Date(year, month, 1).getDay();
  // Adjust to start on Monday (0 -> 6, 1 -> 0, etc.)
  const adjustedFirstDayIndex = firstDayIndex === 0 ? 6 : firstDayIndex - 1;

  const totalDaysInMonth = new Date(year, month + 1, 0).getDate();

  const getDaysOfTargetWeek = () => {
    const today = new Date();
    const targetDate = new Date(today);
    targetDate.setDate(today.getDate() + (weekOffset * 7));
    
    const currentDayOfWeek = targetDate.getDay(); 
    const distanceToMonday = currentDayOfWeek === 0 ? -6 : 1 - currentDayOfWeek;
    
    const monday = new Date(targetDate);
    monday.setDate(targetDate.getDate() + distanceToMonday);
    
    const days = [];
    for (let i = 0; i < 7; i++) {
      const day = new Date(monday);
      day.setDate(monday.getDate() + i);
      const y = day.getFullYear();
      const m = String(day.getMonth() + 1).padStart(2, "0");
      const d = String(day.getDate()).padStart(2, "0");
      const dateString = `${y}-${m}-${d}`;
      days.push({
        dateString,
        dayName: daysOfWeek[i],
        dayNumber: day.getDate(),
        monthName: monthNames[day.getMonth()],
        year: day.getFullYear(),
        dayObject: day,
      });
    }
    return days;
  };

  const targetWeekDays = getDaysOfTargetWeek();
  const weekDateStrings = targetWeekDays.map(d => d.dateString);

  const getWeekRangeText = () => {
    const firstDay = targetWeekDays[0];
    const lastDay = targetWeekDays[6];
    if (firstDay.monthName === lastDay.monthName) {
      return `Semana del ${firstDay.dayNumber} al ${lastDay.dayNumber} de ${firstDay.monthName} ${firstDay.year}`;
    } else {
      return `Semana del ${firstDay.dayNumber} de ${firstDay.monthName.substring(0, 3)} al ${lastDay.dayNumber} de ${lastDay.monthName.substring(0, 3)} ${lastDay.year}`;
    }
  };

  // We filter the visible items depending on viewed items in month/week/year
  const visibleItems = viewMode === "month"
    ? items
    : viewMode === "week"
    ? items.filter(item => weekDateStrings.includes(item.date))
    : items.filter(item => item.date.startsWith(`${year}-`));

  // KPI Aggregated Summaries
  const totalItems = visibleItems.length;
  const totalReach = visibleItems.reduce((acc, item) => acc + (Number(item.reachEstimate) || 0), 0);
  const totalLikes = visibleItems.reduce((acc, item) => acc + (Number(item.likesEstimate) || 0), 0);
  const totalShares = visibleItems.reduce((acc, item) => acc + (Number(item.sharesEstimate) || 0), 0);

  const handlePrevMonth = () => {
    setCurrentDate(new Date(year, month - 1, 1));
  };

  const handleNextMonth = () => {
    setCurrentDate(new Date(year, month + 1, 1));
  };

  const handleGoToToday = () => {
    const today = new Date();
    setCurrentDate(new Date(today.getFullYear(), today.getMonth(), 1));
    setWeekOffset(0);
    onSelectDate(todayStr);
  };

  // Generate complete days array
  const calendarCells: { dateString: string; dayNumber: number; isCurrentMonth: boolean }[] = [];

  // Previous month padding
  const prevMonthDaysCount = new Date(year, month, 0).getDate();
  for (let i = adjustedFirstDayIndex - 1; i >= 0; i--) {
    const prevDay = prevMonthDaysCount - i;
    const prevMonthIdx = month === 0 ? 11 : month - 1;
    const prevYear = month === 0 ? year - 1 : year;
    const formattedDate = `${prevYear}-${String(prevMonthIdx + 1).padStart(2, "0")}-${String(prevDay).padStart(2, "0")}`;
    calendarCells.push({
      dateString: formattedDate,
      dayNumber: prevDay,
      isCurrentMonth: false
    });
  }

  // Current month days
  for (let d = 1; d <= totalDaysInMonth; d++) {
    const formattedDate = `${year}-${String(month + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
    calendarCells.push({
      dateString: formattedDate,
      dayNumber: d,
      isCurrentMonth: true
    });
  }

  // Next month padding
  const totalCells = Math.ceil(calendarCells.length / 7) * 7;
  const remainingCells = totalCells - calendarCells.length;
  for (let d = 1; d <= remainingCells; d++) {
    const nextMonthIdx = month === 11 ? 0 : month + 1;
    const nextYear = month === 11 ? year + 1 : year;
    const formattedDate = `${nextYear}-${String(nextMonthIdx + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
    calendarCells.push({
      dateString: formattedDate,
      dayNumber: d,
      isCurrentMonth: false
    });
  }

  // Group cells into weeks
  const weeks: typeof calendarCells[] = [];
  for (let i = 0; i < calendarCells.length; i += 7) {
    weeks.push(calendarCells.slice(i, i + 7));
  }

  // Find icon for platform
  const renderPlatformIcon = (platform: Platform) => {
    switch (platform) {
      case "youtube": return <Youtube size={12} className="text-rose-500" />;
      case "twitter": return <Twitter size={12} className="text-zinc-750" />;
      case "linkedin": return <Linkedin size={12} className="text-blue-600" />;
      case "tiktok": return <Video size={12} className="text-pink-500" />;
      case "blog": return <BookOpen size={12} className="text-amber-500" />;
    }
  };

  const getPlatformColors = (platform: Platform) => {
    switch (platform) {
      case "youtube": return "border-l-rose-500 bg-rose-50 text-rose-950";
      case "twitter": return "border-l-zinc-800 bg-zinc-50 text-zinc-950";
      case "linkedin": return "border-l-blue-600 bg-blue-50/60 text-blue-950";
      case "tiktok": return "border-l-pink-500 bg-pink-50 text-pink-950";
      case "blog": return "border-l-amber-500 bg-amber-50/60 text-amber-950";
    }
  };

  const getStatusBadgeClass = (status: string) => {
    switch (status) {
      case "idea": return "bg-amber-100 text-amber-800";
      case "researching": return "bg-purple-100 text-purple-800";
      case "drafted": return "bg-blue-100 text-blue-800";
      case "needs_review": return "bg-rose-100 text-rose-800 border border-rose-200";
      case "scheduled": return "bg-indigo-100 text-indigo-800_";
      case "published": return "bg-emerald-100 text-emerald-800";
      default: return "bg-zinc-100 text-zinc-800";
    }
  };

  return (
    <div id="calendar-view" className="bg-white p-4 sm:p-6 rounded-3xl border border-zinc-150 shadow-sm">
      {/* Calendar Header Controls */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-6">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-indigo-50 text-indigo-600 rounded-2xl shrink-0">
            {viewMode === "year" ? (
              <CalendarDays size={20} className="text-indigo-600 animate-pulse" />
            ) : viewMode === "month" ? (
              <CalendarDays size={20} />
            ) : (
              <CalendarRange size={20} />
            )}
          </div>
          <div>
            <h2 className="text-lg sm:text-xl font-bold font-sans tracking-tight text-zinc-900 leading-none">
              {viewMode === "year" 
                ? `Planificación Anual ${year}` 
                : viewMode === "month" 
                ? `${monthNames[month]} ${year}` 
                : getWeekRangeText()}
            </h2>
            <p className="text-xs text-zinc-400 mt-1">
              {viewMode === "year"
                ? "Distribución Completa de Contenido del Año"
                : viewMode === "month"
                ? "Planificación y Cronograma Mensual"
                : "Organización Detallada de la Semana"}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap sm:flex-nowrap">
          {/* Channel Selector Dropdown */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setIsDropdownOpen(!isDropdownOpen)}
              className="px-3 py-1.5 text-xs font-bold text-zinc-700 bg-zinc-100 hover:bg-zinc-200 hover:text-zinc-900 border border-zinc-200 rounded-xl transition duration-150 flex items-center gap-1.5 cursor-pointer max-w-[180px]"
              title="Seleccionar canal"
            >
              {activeChannelId === "All" ? (
                <>
                  <Globe size={13} className="text-zinc-500 shrink-0" />
                  <span className="truncate">Todos los Canales</span>
                </>
              ) : (
                <>
                  <span className={`h-2.5 w-2.5 rounded-full ${getChannelColorCircle(channels.find(c => c.id === activeChannelId)?.color || "indigo")} shrink-0`} />
                  <span className="truncate">{channels.find(c => c.id === activeChannelId)?.name || "Canal"}</span>
                </>
              )}
              <ChevronDown size={14} className="text-zinc-450 shrink-0 ml-0.5" />
            </button>

            {isDropdownOpen && (
              <>
                {/* Overlay to close on click outside */}
                <div 
                  className="fixed inset-0 z-40" 
                  onClick={() => {
                    setIsDropdownOpen(false);
                    setShowNewChannelForm(false);
                  }} 
                />
                
                <div className="absolute right-0 mt-1.5 w-60 bg-white border border-zinc-200 rounded-2xl shadow-xl p-3 z-50 flex flex-col gap-2 max-h-[380px] overflow-y-auto animate-in fade-in slide-in-from-top-2 duration-150">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-450 px-1 select-none">Canal Actual</span>
                  
                  {/* option: All channels */}
                  <button
                    type="button"
                    onClick={() => {
                      if (setActiveChannelId) setActiveChannelId("All");
                      setIsDropdownOpen(false);
                    }}
                    className={`w-full flex items-center justify-between text-left px-2 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                      activeChannelId === "All" 
                        ? "bg-indigo-50 text-indigo-750" 
                        : "text-zinc-755 hover:bg-zinc-50"
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <Globe size={13} className="text-zinc-500" />
                      <span>Todos los Canales</span>
                    </div>
                    {activeChannelId === "All" && <Check size={14} className="text-indigo-650" />}
                  </button>

                  <div className="h-[1px] bg-zinc-100 my-0.5" />

                  {/* Options: Channels */}
                  <div className="flex flex-col gap-1 max-h-[160px] overflow-y-auto pr-1">
                    {channels.map((chan) => (
                      <div key={chan.id}>
                        {editingChannelId === chan.id ? (
                          <div className="flex flex-col gap-1.5 p-2 bg-zinc-50 border border-zinc-200 rounded-xl my-1">
                            <input
                              type="text"
                              value={editChanName}
                              onChange={(e) => setEditChanName(e.target.value)}
                              className="w-full bg-white border border-zinc-200 rounded-lg px-2 py-1 text-[11px] text-zinc-800 font-sans focus:outline-none focus:ring-1 focus:ring-indigo-600 duration-150"
                              placeholder="Nombre"
                              autoFocus
                            />
                            <div className="flex items-center justify-between gap-1">
                              <div className="flex gap-1 flex-wrap">
                                {colorOptions.map((opt) => (
                                  <button
                                    key={opt.value}
                                    type="button"
                                    onClick={() => setEditChanColor(opt.value)}
                                    className={`h-3 w-3 rounded-full transition ${opt.className} ${
                                      editChanColor === opt.value ? "ring-2 ring-zinc-700 scale-110" : "hover:scale-105"
                                    }`}
                                    title={opt.label}
                                  />
                                ))}
                              </div>
                              <div className="flex gap-1 shrink-0 ml-1">
                                <button
                                  type="button"
                                  onClick={() => setEditingChannelId(null)}
                                  className="p-1 text-zinc-400 hover:text-zinc-600 cursor-pointer"
                                  title="Cancelar"
                                >
                                  <X size={12} />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleSaveEditChannel(chan.id)}
                                  disabled={!editChanName.trim()}
                                  className="p-1 text-emerald-600 hover:text-emerald-700 disabled:opacity-50 cursor-pointer"
                                  title="Guardar"
                                >
                                  <Check size={12} />
                                </button>
                              </div>
                            </div>
                          </div>
                        ) : (
                          <div
                            className={`group/chanRow flex items-center justify-between px-2 py-1.5 rounded-lg text-xs font-semibold ${
                              activeChannelId === chan.id 
                                ? "bg-indigo-50 text-indigo-750" 
                                : "text-zinc-755 hover:bg-zinc-50"
                            }`}
                          >
                            <button
                              type="button"
                              onClick={() => {
                                if (setActiveChannelId) setActiveChannelId(chan.id);
                                setIsDropdownOpen(false);
                              }}
                              className="flex-1 flex items-center gap-2 text-left cursor-pointer min-w-0"
                            >
                              <span className={`h-2 w-2 rounded-full ${getChannelColorCircle(chan.color)} shrink-0`} />
                              <span className="truncate">{chan.name}</span>
                            </button>
                            
                            <div className="flex items-center gap-1 shrink-0 ml-1">
                              {activeChannelId === chan.id && (
                                <Check size={14} className="text-indigo-650 font-extrabold" />
                              )}
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setEditingChannelId(chan.id);
                                  setEditChanName(chan.name);
                                  setEditChanColor(chan.color);
                                }}
                                className="opacity-0 group-hover/chanRow:opacity-100 hover:text-indigo-650 text-zinc-400 p-0.5 rounded cursor-pointer transition"
                                title="Editar Canal"
                              >
                                <Pencil size={11} />
                              </button>
                              {channels.length > 1 && (
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    if (onDeleteChannel) {
                                      onDeleteChannel(chan.id, chan.name);
                                    }
                                  }}
                                  className="opacity-0 group-hover/chanRow:opacity-100 hover:text-red-650 text-zinc-400 p-0.5 rounded cursor-pointer transition"
                                  title="Eliminar Canal"
                                >
                                  <Trash2 size={12} />
                                </button>
                              )}
                            </div>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>

                  <div className="h-[1px] bg-zinc-100 my-0.5" />

                  {/* Creation Inline Form */}
                  {!showNewChannelForm ? (
                    <button
                      type="button"
                      onClick={() => setShowNewChannelForm(true)}
                      className="w-full flex items-center justify-center gap-1 bg-zinc-50 hover:bg-zinc-100 border border-zinc-200 rounded-xl py-1.5 text-xs font-bold text-indigo-650 cursor-pointer duration-150"
                    >
                      <Plus size={13} /> Agregar Canal
                    </button>
                  ) : (
                    <div className="bg-zinc-50 border border-zinc-150 rounded-xl p-2.5 flex flex-col gap-2 shadow-inner">
                      <div className="flex flex-col gap-0.5">
                        <span className="text-[9px] font-bold uppercase tracking-wider text-indigo-650">Crear Canal</span>
                        <input
                          type="text"
                          value={newChanName}
                          onChange={(e) => setNewChanName(e.target.value)}
                          placeholder="Nombre marca/canal"
                          className="w-full bg-white border border-zinc-200 rounded-lg px-2 py-1 text-[11px] text-zinc-800 focus:outline-none focus:ring-1 focus:ring-indigo-600 duration-150"
                        />
                      </div>
                      
                      <div className="flex flex-col gap-0.5">
                        <span className="text-[9px] font-bold uppercase tracking-wider text-zinc-400">Color distintivo</span>
                        <div className="flex gap-1.5 flex-wrap py-0.5">
                          {colorOptions.map((opt) => (
                            <button
                              key={opt.value}
                              type="button"
                              onClick={() => setNewChanColor(opt.value)}
                              className={`h-4 w-4 rounded-full transition relative shrink-0 cursor-pointer ${opt.className} ${
                                newChanColor === opt.value ? "ring-2 ring-zinc-700 ring-offset-1 scale-110" : "hover:scale-105"
                              }`}
                              title={opt.label}
                            />
                          ))}
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 mt-1">
                        <button
                          type="button"
                          onClick={() => {
                            setShowNewChannelForm(false);
                            setNewChanName("");
                          }}
                          className="flex-1 py-1 text-[10px] text-zinc-500 hover:text-zinc-700 text-center font-bold cursor-pointer"
                        >
                          Cancelar
                        </button>
                        <button
                          type="button"
                          onClick={handleCreateChannelInside}
                          disabled={!newChanName.trim()}
                          className="px-3 py-1 bg-indigo-650 hover:bg-indigo-750 disabled:opacity-50 text-white font-extrabold text-[10px] rounded-lg shadow-sm transition shrink-0 cursor-pointer"
                        >
                          Guardar
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </>
            )}
          </div>

          {/* Selector de Vista: Mes vs Semana vs Año */}
          <div className="flex bg-zinc-100 p-0.5 rounded-xl border border-zinc-200 text-xs font-bold leading-none shrink-0 border-zinc-300">
            <button
              type="button"
              onClick={() => setViewMode("month")}
              className={`px-3 py-1.5 rounded-lg transition cursor-pointer select-none flex items-center gap-1 leading-none ${
                viewMode === "month"
                  ? "bg-white text-indigo-650 shadow-xs"
                  : "text-zinc-550 hover:text-zinc-900"
              }`}
            >
              Mes
            </button>
            <button
              type="button"
              onClick={() => setViewMode("week")}
              className={`px-3 py-1.5 rounded-lg transition cursor-pointer select-none flex items-center gap-1 leading-none ${
                viewMode === "week"
                  ? "bg-white text-indigo-650 shadow-xs"
                  : "text-zinc-550 hover:text-zinc-900"
              }`}
            >
              Semanal
            </button>
            <button
              type="button"
              onClick={() => setViewMode("year")}
              className={`px-3 py-1.5 rounded-lg transition cursor-pointer select-none flex items-center gap-1 leading-none ${
                viewMode === "year"
                  ? "bg-white text-indigo-650 shadow-xs"
                  : "text-zinc-550 hover:text-zinc-900"
              }`}
            >
              Año
            </button>
          </div>

          <button
            onClick={handleGoToToday}
            className="px-3 py-1.5 text-xs font-semibold text-indigo-600 hover:text-indigo-700 bg-indigo-50 hover:bg-indigo-100 rounded-xl transition cursor-pointer shrink-0"
          >
            {viewMode === "year" ? `Año Actual (${new Date().getFullYear()})` : viewMode === "month" ? todayFormattedText : "Esta Semana"}
          </button>
          <div className="flex items-center bg-zinc-100 p-0.5 rounded-xl border border-zinc-200 shrink-0">
            <button
              onClick={
                viewMode === "year" 
                  ? () => {
                      const today = new Date();
                      setCurrentDate(new Date(year - 1, today.getMonth(), 1));
                    }
                  : viewMode === "month" 
                  ? handlePrevMonth 
                  : () => setWeekOffset(prev => prev - 1)
              }
              className="p-1.5 hover:bg-white rounded-lg transition text-zinc-600 cursor-pointer"
              title={
                viewMode === "year" 
                  ? "Año Anterior" 
                  : viewMode === "month" 
                  ? "Mes Anterior" 
                  : "Semana Anterior"
              }
            >
              <ChevronLeft size={16} />
            </button>
            <button
              onClick={
                viewMode === "year" 
                  ? () => {
                      const today = new Date();
                      setCurrentDate(new Date(year + 1, today.getMonth(), 1));
                    }
                  : viewMode === "month" 
                  ? handleNextMonth 
                  : () => setWeekOffset(next => next + 1)
              }
              className="p-1.5 hover:bg-white rounded-lg transition text-zinc-600 cursor-pointer"
              title={
                viewMode === "year" 
                  ? "Año Siguiente" 
                  : viewMode === "month" 
                  ? "Mes Siguiente" 
                  : "Semana Siguiente"
              }
            >
              <ChevronRight size={16} />
            </button>
          </div>
        </div>
      </div>

      {/* KPI PROJECTIONS SUMMARY BAR */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-zinc-50 rounded-2xl border border-zinc-150 p-4 mb-5">
        <div>
          <span className="text-[10px] font-bold font-mono text-zinc-450 uppercase tracking-wider block">
            📅 Total Publicaciones
          </span>
          <span className="text-base font-extrabold text-zinc-700 mt-1 block">
            {totalItems} <span className="text-xs text-zinc-400 font-medium font-sans">posts</span>
          </span>
        </div>
        <div>
          <span className="text-[10px] font-bold font-mono text-emerald-600/90 uppercase tracking-wider block">
            📊 Alcance Proyectado
          </span>
          <span className="text-base font-extrabold text-emerald-650 mt-1 block">
            {totalReach.toLocaleString("es-ES")} <span className="text-xs text-emerald-500 font-medium font-sans">impr.</span>
          </span>
        </div>
        <div>
          <span className="text-[10px] font-bold font-mono text-indigo-600/90 uppercase tracking-wider block">
            ❤️ Likes Estimados
          </span>
          <span className="text-base font-extrabold text-indigo-700 mt-1 block">
            {totalLikes.toLocaleString("es-ES")} <span className="text-xs text-indigo-500 font-medium font-sans">reac.</span>
          </span>
        </div>
        <div>
          <span className="text-[10px] font-bold font-mono text-rose-500/90 uppercase tracking-wider block">
            🔄 Compartidos / RTs
          </span>
          <span className="text-base font-extrabold text-rose-600 mt-1 block">
            {totalShares.toLocaleString("es-ES")} <span className="text-xs text-rose-500 font-medium font-sans">shares</span>
          </span>
        </div>
      </div>

      {viewMode === "year" ? (
        /* VISTA ANUAL DETALLADA E INTERACTIVA */
        <div id="calendar-year-view" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 mt-2 animate-in fade-in duration-200">
          {monthNames.map((mName, mIdx) => {
            const mStr = String(mIdx + 1).padStart(2, "0");
            const prefix = `${year}-${mStr}`;
            const monthlyPosts = items.filter(i => {
              const matchedChannel = activeChannelId === "All" || i.channelId === activeChannelId;
              return matchedChannel && i.date.startsWith(prefix);
            });
            const isCurrentMonth = todayDateObj.getFullYear() === year && todayDateObj.getMonth() === mIdx;

            // Group by platform
            const youtubeCount = monthlyPosts.filter(i => i.platform === "youtube").length;
            const twitterCount = monthlyPosts.filter(i => i.platform === "twitter").length;
            const linkedinCount = monthlyPosts.filter(i => i.platform === "linkedin").length;
            const tiktokCount = monthlyPosts.filter(i => i.platform === "tiktok").length;
            const blogCount = monthlyPosts.filter(i => i.platform === "blog").length;

            const totalMonthlyReach = monthlyPosts.reduce((acc, item) => acc + (Number(item.reachEstimate) || 0), 0);
            
            // Build calendar cells for heatmap
            const daysInMonth = new Date(year, mIdx + 1, 0).getDate();
            const firstDayIdx = new Date(year, mIdx, 1).getDay();
            const adjustedStart = firstDayIdx === 0 ? 6 : firstDayIdx - 1;

            return (
              <div
                key={mName}
                onClick={() => {
                  setCurrentDate(new Date(year, mIdx, 1));
                  setViewMode("month");
                }}
                className={`bg-white rounded-3xl border p-4 sm:p-5 flex flex-col justify-between transition-all group cursor-pointer duration-200 ${
                  isCurrentMonth
                    ? "border-indigo-650 bg-indigo-50/10 ring-2 ring-indigo-600/15 shadow-md scale-[1.01]"
                    : "border-zinc-200 hover:border-indigo-400 hover:shadow-2xs hover:scale-[1.01]"
                }`}
              >
                <div>
                  <div className="flex items-center justify-between border-b border-zinc-100 pb-2.5 mb-3.5">
                    <span className="text-sm font-black text-zinc-800 uppercase tracking-wide">
                      {mName}
                    </span>
                    <span className={`text-[10px] font-mono px-2 py-0.5 rounded-full font-black ${
                      isCurrentMonth 
                        ? "bg-indigo-600 text-white" 
                        : "bg-zinc-100 text-zinc-550"
                    }`}>
                      {year}
                    </span>
                  </div>

                  {/* KPIs del Mes */}
                  <div className="flex items-center justify-between mb-3 leading-normal">
                    <div>
                      <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest block leading-none">
                        PRODUCCIÓN
                      </span>
                      <span className="text-xl font-black font-sans text-zinc-800 leading-none mt-1 block">
                        {monthlyPosts.length} <span className="text-xs text-zinc-500 font-bold">posts</span>
                      </span>
                    </div>
                    <div className="text-right">
                      <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest block leading-none">
                        REACH EST.
                      </span>
                      <span className="text-xs font-black font-mono text-emerald-650 leading-none mt-1 block">
                        {totalMonthlyReach >= 1000 ? `${(totalMonthlyReach / 1000).toFixed(1)}k` : totalMonthlyReach} impr.
                      </span>
                    </div>
                  </div>

                  {/* Mini-calendario / Mapa de calor */}
                  <div className="mb-4">
                    <div className="grid grid-cols-7 gap-0.5 text-center text-[7.5px] font-semibold text-zinc-350 select-none mb-1">
                      <span>L</span><span>M</span><span>X</span><span>J</span><span>V</span><span>S</span><span>D</span>
                    </div>
                    <div className="grid grid-cols-7 gap-0.5">
                      {/* Leading empty spots */}
                      {Array.from({ length: adjustedStart }).map((_, placeholderIdx) => (
                        <div key={`p-${placeholderIdx}`} className="aspect-square rounded-[3px] bg-transparent" />
                      ))}
                      {/* Active days list */}
                      {Array.from({ length: daysInMonth }).map((_, dayIdx) => {
                        const dayNum = dayIdx + 1;
                        const dateString = `${year}-${String(mIdx + 1).padStart(2, "0")}-${String(dayNum).padStart(2, "0")}`;
                        const postsThisDay = monthlyPosts.filter(p => p.date === dateString);
                        const hasPost = postsThisDay.length > 0;
                        
                        let bgColorClass = "bg-zinc-100 hover:bg-zinc-200/50";
                        let titleText = `${dayNum} ${mName}: Sin publicaciones`;
                        
                        if (hasPost) {
                          const primaryPost = postsThisDay[0];
                          titleText = `${dayNum} ${mName}: ${postsThisDay.length} post(s) (${primaryPost.title})`;
                          switch (primaryPost.platform) {
                            case "youtube":
                              bgColorClass = "bg-rose-500 hover:brightness-110";
                              break;
                            case "twitter":
                              bgColorClass = "bg-zinc-800 hover:brightness-115";
                              break;
                            case "linkedin":
                              bgColorClass = "bg-blue-600 hover:brightness-110";
                              break;
                            case "tiktok":
                              bgColorClass = "bg-pink-500 hover:brightness-110";
                              break;
                            case "blog":
                              bgColorClass = "bg-amber-500 hover:brightness-110";
                              break;
                          }
                        }

                        return (
                          <div
                            key={`d-${dayNum}`}
                            className={`aspect-square rounded-[2px] transition ${bgColorClass}`}
                            title={titleText}
                          />
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* Resumen por Plataforma & Ver Detalles */}
                <div className="border-t border-zinc-100 pt-3 mt-auto">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1 flex-wrap">
                      {youtubeCount > 0 && (
                        <span className="flex items-center gap-0.5 text-[9.5px] font-mono font-bold text-rose-600 bg-rose-50 px-1.5 py-0.5 rounded" title="Youtube">
                          🔴 {youtubeCount}
                        </span>
                      )}
                      {linkedinCount > 0 && (
                        <span className="flex items-center gap-0.5 text-[9.5px] font-mono font-bold text-blue-700 bg-blue-50 px-1.5 py-0.5 rounded" title="LinkedIn">
                          💼 {linkedinCount}
                        </span>
                      )}
                      {twitterCount > 0 && (
                        <span className="flex items-center gap-0.5 text-[9.5px] font-mono font-bold text-zinc-755 bg-zinc-50 px-1.5 py-0.5 rounded" title="Twitter/X">
                          🐦 {twitterCount}
                        </span>
                      )}
                      {tiktokCount > 0 && (
                        <span className="flex items-center gap-0.5 text-[9.5px] font-mono font-bold text-pink-600 bg-pink-50 px-1.5 py-0.5 rounded" title="TikTok">
                          🎵 {tiktokCount}
                        </span>
                      )}
                      {blogCount > 0 && (
                        <span className="flex items-center gap-0.5 text-[9.5px] font-mono font-bold text-amber-700 bg-amber-50 px-1.5 py-0.5 rounded" title="Blog">
                          📝 {blogCount}
                        </span>
                      )}
                      {monthlyPosts.length === 0 && (
                        <span className="text-[10px] text-zinc-400 italic">
                          Sin publicaciones
                        </span>
                      )}
                    </div>
                    <span className="text-[10.5px] text-indigo-650 group-hover:text-indigo-750 font-extrabold flex items-center gap-0.5 font-sans">
                      Detalles &rarr;
                    </span>
                  </div>
                </div>

              </div>
            );
          })}
        </div>
      ) : viewMode === "week" ? (
        /* VISTA SEMANAL DETALLADA */
        <div id="weekly-detailed-view" className="flex flex-col gap-4 mt-2 animate-in fade-in duration-200">
          {targetWeekDays.map((day) => {
            const formattedDateString = day.dateString;
            const hasPostOnThisDay = items.filter(
              i => i.date === formattedDateString && (activeChannelId === "All" || i.channelId === activeChannelId)
            );
            const isToday = formattedDateString === todayStr;
            const isSelected = selectedDate === formattedDateString;

            return (
              <div
                key={formattedDateString}
                onClick={() => onSelectDate(formattedDateString)}
                className={`bg-white rounded-2xl border p-4 sm:p-5 flex flex-col md:flex-row md:items-start gap-4 transition duration-200 cursor-pointer ${
                  isSelected
                    ? "border-indigo-600 bg-indigo-50/10 ring-2 ring-indigo-605/35 shadow-md"
                    : isToday
                    ? "border-emerald-300 bg-emerald-50/10 hover:border-emerald-400 shadow-xs"
                    : "border-zinc-200 hover:border-zinc-300 hover:shadow-2xs"
                }`}
              >
                {/* Day indicator badge / header */}
                <div className="flex items-center md:flex-col md:items-start shrink-0 min-w-[130px] sm:min-w-[150px] justify-between md:justify-start gap-2 border-b md:border-b-0 pb-2 md:pb-0 border-zinc-100">
                  <div className="flex items-center md:items-start gap-2 md:flex-col md:gap-0.5">
                    <span className="text-xs sm:text-sm font-black text-zinc-500 capitalize tracking-wide font-sans leading-none">
                      {day.dayName}
                    </span>
                    <span className="text-xl sm:text-2xl font-black font-mono text-zinc-850 tracking-tight leading-none mt-0.5">
                      {day.dayNumber}
                    </span>
                  </div>
                  <div className="flex items-center md:items-start md:flex-col shrink-0 gap-1.5 md:gap-0">
                    <span className="text-[10px] font-bold font-mono text-zinc-400 uppercase tracking-widest leading-none mt-1">
                      {day.monthName.substring(0, 3)} {day.year}
                    </span>
                    {isToday && (
                      <span className="bg-emerald-600 text-white font-black text-[9px] px-2 py-0.5 rounded-full uppercase tracking-wider shadow-xs mt-1 self-start select-none leading-none">
                        Hoy
                      </span>
                    )}
                  </div>
                </div>

                {/* Day Content (Scheduled Posts) */}
                <div className="flex-1 flex flex-col gap-3 min-w-0">
                  {hasPostOnThisDay.length === 0 ? (
                    <div className="flex items-center justify-between py-2 sm:py-3 border border-dashed border-zinc-200 bg-zinc-50/30 rounded-xl px-4">
                      <span className="text-xs text-zinc-400 italic font-medium font-sans">
                        Sin publicaciones planificadas
                      </span>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          onQuickAddItem(formattedDateString);
                        }}
                        className="px-2.5 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-650 font-bold text-[10px] rounded-lg transition flex items-center gap-1 cursor-pointer leading-none"
                      >
                        <Plus size={11} className="stroke-[2.5]" /> Planificar
                      </button>
                    </div>
                  ) : (
                    <div className="flex flex-col gap-2.5">
                      {hasPostOnThisDay.map((item) => {
                        const matChan = item.channelId ? channels?.find(c => c.id === item.channelId) : null;
                        return (
                          <div
                            key={item.id}
                            onClick={(e) => {
                              e.stopPropagation();
                              onEditItem(item);
                            }}
                            className={`p-3 rounded-xl border border-zinc-200 bg-zinc-50/15 hover:brightness-[0.98] transition flex flex-col sm:flex-row sm:items-center justify-between gap-4 cursor-pointer`}
                          >
                            <div className="flex-1 min-w-0 flex items-start gap-2.5">
                              {/* Icon of platform */}
                              <div className="mt-0.5 shrink-0 p-1.5 bg-white rounded-lg border border-zinc-150 shadow-3xs">
                                {renderPlatformIcon(item.platform)}
                              </div>
                              <div className="min-w-0 flex-1">
                                <div className="flex items-center gap-1.5 flex-wrap mb-1">
                                  <span className="text-xs font-extrabold text-zinc-850 hover:text-zinc-950 font-sans truncate block max-w-[200px] sm:max-w-xs leading-tight">
                                    {item.title}
                                  </span>
                                  {matChan && (
                                    <span className="text-[8px] font-black tracking-wide px-1.5 py-0.5 bg-indigo-50 text-indigo-700 rounded border border-indigo-200/50 leading-none">
                                      {matChan.name}
                                    </span>
                                  )}
                                  <span className={`text-[8.5px] font-bold font-mono px-1.5 py-0.5 rounded-md tracking-wider uppercase leading-none ${getStatusBadgeClass(item.status)}`}>
                                    {item.status}
                                  </span>
                                </div>
                                <div className="text-[11px] text-zinc-500 font-sans truncate max-w-sm sm:max-w-md md:max-w-lg mb-1 leading-normal">
                                  {item.body ? (item.body.length > 95 ? `${item.body.substring(0, 95)}...` : item.body) : <span className="italic opacity-60">Idea borradora sin desarrollo principal</span>}
                                </div>
                                
                                <div className="flex items-center gap-2.5 mt-1.5 flex-wrap">
                                  {item.format && (
                                    <span className="text-[9px] font-bold text-zinc-450 uppercase tracking-wider font-mono bg-zinc-50 border border-zinc-150 px-1.5 py-0.5 rounded leading-none">
                                      {item.format}
                                    </span>
                                  )}
                                  {item.assignedTo && (
                                    <span className="text-[9px] font-bold text-indigo-650 bg-indigo-50 px-1.5 py-0.5 rounded cursor-help leading-none" title="Responsable asignado">
                                      👤 {item.assignedTo}
                                    </span>
                                  )}
                                  
                                  {/* Custom tags */}
                                  {item.tags && item.tags.length > 0 && item.tags.map((t) => (
                                    <span key={t} className="text-[9px] font-black font-mono text-indigo-700 bg-indigo-50 border border-indigo-150 px-1.5 py-0.5 rounded leading-none">
                                      #{t}
                                    </span>
                                  ))}
                                </div>
                              </div>
                            </div>

                            {/* Metrics forecasts & button */}
                            <div className="flex sm:flex-col items-center sm:items-end justify-between sm:justify-center gap-2 border-t sm:border-t-0 border-zinc-100 pt-2 sm:pt-0 shrink-0">
                              {(item.reachEstimate !== undefined || item.likesEstimate !== undefined) && (
                                <div className="flex items-center gap-2.5 text-[9.5px] font-bold font-mono animate-in fade-in">
                                  {item.reachEstimate !== undefined && (
                                    <span className="text-zinc-550 flex items-center gap-0.5" title="Alcance proyectado">
                                      👁️ <strong className="text-zinc-750">{Number(item.reachEstimate).toLocaleString("es-ES")}</strong>
                                    </span>
                                  )}
                                  {item.likesEstimate !== undefined && (
                                    <span className="text-indigo-600 flex items-center gap-0.5" title="Reacciones estimadas">
                                      ❤️ <strong className="text-indigo-750">{item.likesEstimate}</strong>
                                    </span>
                                  )}
                                </div>
                              )}
                              
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onEditItem(item);
                                }}
                                className="px-2 py-1 bg-white hover:bg-zinc-50 text-zinc-750 border border-zinc-200 font-bold text-[9px] rounded-lg shadow-3xs cursor-pointer flex items-center gap-1 leading-none hover:border-zinc-300 transition shrink-0"
                              >
                                <Pencil size={10} /> Editar
                              </button>
                            </div>

                          </div>
                        );
                      })}
                      
                      {/* Day summary action to quickly create standard elements */}
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          onQuickAddItem(formattedDateString);
                        }}
                        className="w-full py-2 bg-zinc-50 hover:bg-zinc-100 text-zinc-550 border border-dashed border-zinc-200 text-[10px] font-bold rounded-xl transition flex items-center justify-center gap-1 cursor-pointer"
                      >
                        <Plus size={11} className="stroke-[2.5]" /> Planificar artículo o publicación
                      </button>
                    </div>
                  )}
                </div>

              </div>
            );
          })}
        </div>
      ) : (
        /* VISTA MENSUAL ORIGINAL */
        <>
          {/* Grid of Days Header */}
          <div className="grid grid-cols-7 text-center gap-1 mb-2">
            {daysOfWeek.map((day) => (
              <div key={day} className="text-[11px] font-bold text-zinc-400 font-mono tracking-wider uppercase py-1">
                <span className="hidden sm:inline">{day}</span>
                <span className="inline sm:hidden">{day.substring(0, 1)}</span>
              </div>
            ))}
          </div>

          {/* Grid Weeks & Cells */}
          <div className="flex flex-col gap-1.5">
            {weeks.map((week, wIdx) => (
              <div key={wIdx} className="grid grid-cols-7 gap-1.5 min-h-[55px] sm:min-h-[110px] md:min-h-[145px] xl:min-h-[160px]">
                {week.map((cell) => {
                  const formattedDateString = cell.dateString;
                  const hasPostOnThisDay = items.filter(i => {
                    const matchedChannel = activeChannelId === "All" || i.channelId === activeChannelId;
                    return matchedChannel && i.date === formattedDateString;
                  });
                  const isSelected = selectedDate === formattedDateString;
                  const isToday = formattedDateString === todayStr;

                  return (
                    <div
                      key={formattedDateString}
                      onClick={() => onSelectDate(formattedDateString)}
                      className={`relative p-1.5 sm:p-2 rounded-xl sm:rounded-2xl border transition-all duration-250 flex flex-col justify-between group cursor-pointer ${
                        isSelected
                          ? "border-indigo-600 bg-indigo-50/30 ring-2 ring-indigo-600/50 shadow-md scale-[1.01] z-10"
                          : isToday
                          ? "border-emerald-400 bg-emerald-50/10 hover:bg-emerald-50/25 shadow-xs"
                          : cell.isCurrentMonth
                          ? "border-zinc-100 hover:border-zinc-300 bg-zinc-50/10 hover:bg-white hover:shadow-2xs"
                          : "border-zinc-50 bg-zinc-50/20 opacity-45 text-zinc-400"
                      }`}
                    >
                      {/* Cell Top Header */}
                      <div className="flex items-center justify-between">
                        <span 
                          className={`text-[9.5px] sm:text-[11px] font-mono px-1 py-0.2 sm:px-2 sm:py-0.5 rounded-md sm:rounded-lg select-none ${
                            isToday 
                              ? "bg-emerald-600 text-white font-black shadow-xs" 
                              : isSelected
                              ? "bg-indigo-600 text-white font-extrabold"
                              : cell.isCurrentMonth 
                              ? "text-zinc-800 font-bold" 
                              : "text-zinc-400 font-medium"
                          }`}
                        >
                          {cell.dayNumber}
                        </span>

                        {/* Quick creation plus sign on hover */}
                        <button
                          id={`quick-add-${formattedDateString}`}
                          onClick={(e) => {
                            e.stopPropagation();
                            onQuickAddItem(formattedDateString);
                          }}
                          className="opacity-0 group-hover:opacity-100 transition duration-155 p-1 text-indigo-600 hover:bg-indigo-50 rounded-lg cursor-pointer shrink-0 hidden sm:block"
                          title="Planificar nuevo post"
                        >
                          <Plus size={12} className="stroke-[3px]" />
                        </button>
                      </div>

                      {/* Cell Content Items (Desktop View - Full details) */}
                      <div className="hidden sm:flex flex-col gap-1 flex-1 overflow-hidden mt-2">
                        {hasPostOnThisDay.slice(0, 3).map((item) => {
                          const matChan = item.channelId ? channels?.find(c => c.id === item.channelId) : null;
                          return (
                            <div
                              key={item.id}
                              onClick={(e) => {
                                e.stopPropagation();
                                onEditItem(item);
                              }}
                              className={`text-[10px] font-sans px-2 py-1 rounded-lg border-l-2 shadow-[0_1px_2px_rgba(0,0,0,0.02)] transition hover:brightness-95 flex flex-col gap-0.5 leading-normal group/item truncate ${getPlatformColors(
                                item.platform
                              )}`}
                            >
                              <div className="flex flex-col truncate w-full">
                                <div className="flex items-center gap-1 justify-between">
                                  <div className="flex items-center gap-1 truncate w-full">
                                    {renderPlatformIcon(item.platform)}
                                    <span className="font-extrabold truncate text-[9.5px] text-zinc-900">{item.title}</span>
                                  </div>
                                </div>
                                
                                {matChan && (
                                  <span className="text-[7.5px] px-1 bg-white/80 text-zinc-800 font-extrabold rounded border border-zinc-200/40 mt-0.5 self-start max-w-full truncate select-none leading-none pt-0.5 pb-0.5">
                                    {matChan.name}
                                  </span>
                                )}

                                {item.tags && item.tags.length > 0 && (
                                  <div className="flex flex-wrap gap-0.5 mt-0.5">
                                    {item.tags.slice(0, 2).map((t) => (
                                      <span key={t} className="text-[7px] font-black uppercase text-indigo-700 bg-indigo-50 border border-indigo-150 rounded px-1 leading-none pt-0.5 pb-0.5">
                                        #{t}
                                      </span>
                                    ))}
                                  </div>
                                )}

                                {(item.reachEstimate !== undefined || item.likesEstimate !== undefined) && (
                                  <div className="flex items-center gap-1.5 mt-0.5 text-[8px] font-mono opacity-85 font-extrabold">
                                    {item.reachEstimate !== undefined && (
                                      <span className="text-zinc-500" title="Alcance proyectado">
                                        👁️ {Number(item.reachEstimate) >= 1000 ? `${(Number(item.reachEstimate)/1000).toFixed(1)}k` : item.reachEstimate}
                                      </span>
                                    )}
                                    {item.likesEstimate !== undefined && (
                                      <span className="text-indigo-650" title="Likes proyectados">
                                        ❤️ {item.likesEstimate}
                                      </span>
                                    )}
                                  </div>
                                )}
                              </div>
                            </div>
                          );
                        })}
                        {hasPostOnThisDay.length > 3 && (
                          <span className="text-[8.5px] font-sans text-indigo-600 font-extrabold px-1.5 select-none block mt-0.5">
                            +{hasPostOnThisDay.length - 3} más
                          </span>
                        )}
                      </div>

                      {/* Cell Content Items (Mobile View - Clean indicator dots) */}
                      <div className="flex sm:hidden flex-row flex-wrap gap-0.5 mt-1 justify-center items-center w-full max-h-[16px] overflow-hidden">
                        {hasPostOnThisDay.slice(0, 3).map((item) => {
                          let dotColor = "bg-zinc-450";
                          switch (item.platform) {
                            case "youtube": dotColor = "bg-rose-500"; break;
                            case "twitter": dotColor = "bg-zinc-800"; break;
                            case "linkedin": dotColor = "bg-blue-600"; break;
                            case "tiktok": dotColor = "bg-pink-500"; break;
                            case "blog": dotColor = "bg-amber-500"; break;
                          }
                          return (
                            <span 
                              key={item.id} 
                              className={`h-1.5 w-1.5 rounded-full ring-[0.5px] ring-white shrink-0 shadow-[0_0.5px_1px_rgba(0,0,0,0.15)] ${dotColor}`}
                              title={`${item.platform}: ${item.title}`} 
                            />
                          );
                        })}
                        {hasPostOnThisDay.length > 3 && (
                          <span className="text-[7px] font-black text-indigo-600 leading-none ml-0.5">
                            +{hasPostOnThisDay.length - 3}
                          </span>
                        )}
                      </div>

                      {/* Empty state visual on hover */}
                      {hasPostOnThisDay.length === 0 && cell.isCurrentMonth && (
                        <div className="opacity-0 group-hover:opacity-40 text-[8.5px] text-zinc-400 font-mono text-center py-1 select-none leading-none hidden sm:block">
                          (vacio)
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

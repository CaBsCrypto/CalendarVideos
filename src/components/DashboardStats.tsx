import React, { useState, useEffect } from "react";
import { ContentItem, ContentChannel } from "../types";
import { 
  Sparkles, 
  Calendar, 
  CheckCircle, 
  Clock, 
  Layers,
  Youtube,
  Twitter,
  Linkedin,
  Video,
  BookOpen,
  Search,
  X,
  Plus,
  ArrowRight,
  TrendingUp,
  AlertTriangle,
  Flame,
  MousePointerClick,
  ChevronRight,
  HelpCircle,
  Users,
  BarChart3,
  Heart,
  Share2,
  Eye,
  Trophy,
  ThumbsUp,
  Check,
  Edit2,
  Filter
} from "lucide-react";

interface DashboardStatsProps {
  items: ContentItem[];
  channels?: ContentChannel[];
  onSelectPlatformFilter: (platform: string | null) => void;
  selectedFilter: string | null;
  onEditItem?: (item: ContentItem) => void;
  onQuickAdd?: (date: string) => void;
  onSaveItem?: (item: ContentItem) => void;
}

export default function DashboardStats({ 
  items, 
  channels,
  onSelectPlatformFilter, 
  selectedFilter,
  onEditItem,
  onQuickAdd,
  onSaveItem
}: DashboardStatsProps) {
  
  // Real-time KPI dynamic filters, sorting and editing states
  const [activeTab, setActiveTab ] = useState<"operational" | "kpis" | "brands">("kpis");
  const [editingItemId, setEditingItemId] = useState<string | null>(null);
  const [editReach, setEditReach] = useState<number | string>("");
  const [editLikes, setEditLikes] = useState<number | string>("");
  const [editShares, setEditShares] = useState<number | string>("");
  const [kpiSearchQuery, setKpiSearchQuery] = useState("");
  const [kpiPlatformFilter, setKpiPlatformFilter] = useState<string | null>(null);
  const [kpiAssigneeFilter, setKpiAssigneeFilter] = useState<string | "Todos">("Todos");
  const [kpiSortKey, setKpiSortKey] = useState<"reach" | "likes" | "shares" | "engagement">("engagement");
  const [submitToast, setSubmitToast] = useState<string | null>(null);
  const [selectedBrandId, setSelectedBrandId] = useState<string | null>(null);

  // Clear toast after 3 seconds
  useEffect(() => {
    if (submitToast) {
      const timer = setTimeout(() => setSubmitToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [submitToast]);
  
  const total = items.length;
  const ideas = items.filter(i => i.status === "idea").length;
  const scheduled = items.filter(i => i.status === "scheduled" || i.status === "drafted").length;
  const published = items.filter(i => i.status === "published").length;

  // Unique list of creators who have assigned posts
  const uniqueAssignees = Array.from(
    new Set(items.map(i => i.assignedTo).filter(Boolean))
  ) as string[];

  // Global KPI Calculations
  const totalReach = items.reduce((acc, i) => acc + (Number(i.reachEstimate) || 0), 0);
  const totalLikes = items.reduce((acc, i) => acc + (Number(i.likesEstimate) || 0), 0);
  const totalShares = items.reduce((acc, i) => acc + (Number(i.sharesEstimate) || 0), 0);
  const totalInteractions = totalLikes + totalShares;
  const globalEngagement = totalReach > 0 ? (totalInteractions / totalReach) * 100 : 0;

  // Team Performance aggregations
  const teamKPIs = [
    ...uniqueAssignees.map(name => {
      const memberItems = items.filter(i => i.assignedTo === name);
      const reach = memberItems.reduce((acc, i) => acc + (Number(i.reachEstimate) || 0), 0);
      const likes = memberItems.reduce((acc, i) => acc + (Number(i.likesEstimate) || 0), 0);
      const shares = memberItems.reduce((acc, i) => acc + (Number(i.sharesEstimate) || 0), 0);
      const posts = memberItems.length;
      const interactions = likes + shares;
      const engagement = reach > 0 ? (interactions / reach) * 100 : 0;
      return { name, reach, likes, shares, posts, engagement };
    }),
    ...(items.some(i => !i.assignedTo) ? [{
      name: "General / Sin Asignar",
      reach: items.filter(i => !i.assignedTo).reduce((acc, i) => acc + (Number(i.reachEstimate) || 0), 0),
      likes: items.filter(i => !i.assignedTo).reduce((acc, i) => acc + (Number(i.likesEstimate) || 0), 0),
      shares: items.filter(i => !i.assignedTo).reduce((acc, i) => acc + (Number(i.sharesEstimate) || 0), 0),
      posts: items.filter(i => !i.assignedTo).length,
      engagement: items.filter(i => !i.assignedTo).reduce((acc, i) => acc + (Number(i.reachEstimate) || 0), 0) > 0
        ? ((items.filter(i => !i.assignedTo).reduce((acc, i) => acc + (Number(i.likesEstimate) || 0), 0) + items.filter(i => !i.assignedTo).reduce((acc, i) => acc + (Number(i.sharesEstimate) || 0), 0)) / items.filter(i => !i.assignedTo).reduce((acc, i) => acc + (Number(i.reachEstimate) || 0), 0)) * 100
        : 0
    }] : [])
  ].sort((a, b) => b.reach - a.reach);

  // Platform Performance aggregations
  const platformIds = ["youtube", "twitter", "linkedin", "tiktok", "blog"] as const;
  const platformKPIs = platformIds.map(p => {
    const pItems = items.filter(i => i.platform === p);
    const reach = pItems.reduce((acc, i) => acc + (Number(i.reachEstimate) || 0), 0);
    const likes = pItems.reduce((acc, i) => acc + (Number(i.likesEstimate) || 0), 0);
    const shares = pItems.reduce((acc, i) => acc + (Number(i.sharesEstimate) || 0), 0);
    const posts = pItems.length;
    const interactions = likes + shares;
    const engagement = reach > 0 ? (interactions / reach) * 100 : 0;
    return { platform: p, reach, likes, shares, posts, engagement };
  }).sort((a, b) => b.reach - a.reach);

  // Channel / Brand Performance aggregations for content channels/workspaces
  const fallbackChannels: ContentChannel[] = [
    { id: "canal-personal", name: "Canal Personal", color: "#6366f1", description: "Canal principal de marca personal" }
  ];

  const activeChannels = (channels && channels.length > 0) ? channels : fallbackChannels;

  // Group and calculate KPIs for each content channel/brand workspace
  const channelKPIs = (() => {
    const list = activeChannels.map(chan => {
      const chanItems = items.filter(i => i.channelId === chan.id);
      const reach = chanItems.reduce((acc, i) => acc + (Number(i.reachEstimate) || 0), 0);
      const likes = chanItems.reduce((acc, i) => acc + (Number(i.likesEstimate) || 0), 0);
      const shares = chanItems.reduce((acc, i) => acc + (Number(i.sharesEstimate) || 0), 0);
      const posts = chanItems.length;
      const interactions = likes + shares;
      const engagement = reach > 0 ? (interactions / reach) * 100 : 0;
      
      // Find top post for this channel
      const topPost = chanItems.length > 0 
        ? [...chanItems].sort((a, b) => {
            const reachA = Number(a.reachEstimate) || 0;
            const reachB = Number(b.reachEstimate) || 0;
            return reachB - reachA;
          })[0]
        : null;

      return {
        id: chan.id,
        name: chan.name,
        color: chan.color || "#6366f1",
        description: chan.description || "Canal de contenido activo",
        reach,
        likes,
        shares,
        posts,
        engagement,
        topPost
      };
    });

    // Also gather "Sin Canal / General" items
    const uncategorizedItems = items.filter(i => !i.channelId);
    if (uncategorizedItems.length > 0 || list.length === 0) {
      const reach = uncategorizedItems.reduce((acc, i) => acc + (Number(i.reachEstimate) || 0), 0);
      const likes = uncategorizedItems.reduce((acc, i) => acc + (Number(i.likesEstimate) || 0), 0);
      const shares = uncategorizedItems.reduce((acc, i) => acc + (Number(i.sharesEstimate) || 0), 0);
      const posts = uncategorizedItems.length;
      const interactions = likes + shares;
      const engagement = reach > 0 ? (interactions / reach) * 100 : 0;
      
      const topPost = uncategorizedItems.length > 0
        ? [...uncategorizedItems].sort((a, b) => {
            const reachA = Number(a.reachEstimate) || 0;
            const reachB = Number(b.reachEstimate) || 0;
            return reachB - reachA;
          })[0]
        : null;

      list.push({
        id: "uncategorized",
        name: "General / Sin Canal",
        color: "#9ca3af",
        description: "Contenidos no asociados a un canal o marca específica",
        reach,
        likes,
        shares,
        posts,
        engagement,
        topPost
      });
    }

    return list;
  })();

  // Sort channels by reach as default sort
  const sortedChannelKPIs = [...channelKPIs].sort((a, b) => b.reach - a.reach);

  // Identify key winner channels/brands to show champion profiles
  const channelByReach = [...channelKPIs].sort((a, b) => b.reach - a.reach)[0];
  const channelByEngagement = [...channelKPIs].filter(c => c.reach > 0).sort((a, b) => b.engagement - a.engagement)[0];
  const channelByPosts = [...channelKPIs].sort((a, b) => b.posts - a.posts)[0];

  // Filtered and sorted content list for the KPI workspace
  const kpiItems = items
    .filter(item => {
      const matchesSearch = (item.title || "").toLowerCase().includes(kpiSearchQuery.toLowerCase()) || 
                            (item.body || "").toLowerCase().includes(kpiSearchQuery.toLowerCase());
      const matchesPlatform = kpiPlatformFilter ? item.platform === kpiPlatformFilter : true;
      const matchesAssignee = kpiAssigneeFilter === "Todos"
        ? true
        : (item.assignedTo || "General / Sin Asignar") === kpiAssigneeFilter;
      return matchesSearch && matchesPlatform && matchesAssignee;
    })
    .map(item => {
      const reach = Number(item.reachEstimate) || 0;
      const likes = Number(item.likesEstimate) || 0;
      const shares = Number(item.sharesEstimate) || 0;
      const interactions = likes + shares;
      const engagement = reach > 0 ? (interactions / reach) * 100 : 0;
      return { ...item, calculatedEngagement: engagement, totalInteractions: interactions };
    })
    .sort((a, b) => {
      if (kpiSortKey === "reach") return (Number(b.reachEstimate) || 0) - (Number(a.reachEstimate) || 0);
      if (kpiSortKey === "likes") return (Number(b.likesEstimate) || 0) - (Number(a.likesEstimate) || 0);
      if (kpiSortKey === "shares") return (Number(b.sharesEstimate) || 0) - (Number(a.sharesEstimate) || 0);
      return b.calculatedEngagement - a.calculatedEngagement;
    });

  // Platform breakdown counts
  const platformCounts = {
    youtube: items.filter(i => i.platform === "youtube").length,
    twitter: items.filter(i => i.platform === "twitter").length,
    linkedin: items.filter(i => i.platform === "linkedin").length,
    tiktok: items.filter(i => i.platform === "tiktok").length,
    blog: items.filter(i => i.platform === "blog").length,
  };

  // State to handle which popup modal is active
  const [activeModal, setActiveModal] = useState<"total" | "idea" | "scheduled" | "consistency" | null>(null);
  const [modalSearchQuery, setModalSearchQuery] = useState("");
  const [modalPlatformFilter, setModalPlatformFilter] = useState<string | null>(null);

  // Close modal on ESC key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setActiveModal(null);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  // Reset modal filters on open/change
  useEffect(() => {
    setModalSearchQuery("");
    setModalPlatformFilter(null);
  }, [activeModal]);

  // Helper date utility
  const getTodayDateString = () => {
    const today = new Date();
    return `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
  };

  // Calculate consistency score: Days with at least 1 post in the next 7 days
  const next7DaysCoverageCheck = () => {
    const datesSet = new Set<string>();
    for (let i = 0; i < 7; i++) {
      const d = new Date();
      d.setDate(d.getDate() + i);
      const formatted = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
      if (items.some(item => item.date === formatted && item.status !== "idea")) {
        datesSet.add(formatted);
      }
    }
    return datesSet.size;
  };

  const consistencyRating = next7DaysCoverageCheck();

  // Helper to resolve platform icons
  const getPlatformIcon = (platformId: string, size = 16) => {
    switch (platformId) {
      case "youtube":
        return <Youtube size={size} className="text-rose-500" />;
      case "twitter":
        return <Twitter size={size} className="text-zinc-800" />;
      case "linkedin":
        return <Linkedin size={size} className="text-blue-600" />;
      case "tiktok":
        return <Video size={size} className="text-pink-600" />;
      case "blog":
        return <BookOpen size={size} className="text-amber-600" />;
      default:
        return <Layers size={size} className="text-indigo-500" />;
    }
  };

  const getPlatformLabel = (platformId: string) => {
    switch (platformId) {
      case "youtube": return "YouTube";
      case "twitter": return "X (Twitter)";
      case "linkedin": return "LinkedIn";
      case "tiktok": return "Video Corto/TikTok";
      case "blog": return "Artículo / Blog";
      default: return platformId;
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "idea":
        return (
          <span className="text-[10px] uppercase font-mono bg-amber-50 text-amber-700 border border-amber-200/60 px-2 py-0.5 rounded-md font-bold select-none">
            💡 Idea
          </span>
        );
      case "drafted":
        return (
          <span className="text-[10px] uppercase font-mono bg-violet-50 text-violet-700 border border-violet-200/60 px-2 py-0.5 rounded-md font-bold select-none">
            📝 Borrador
          </span>
        );
      case "scheduled":
        return (
          <span className="text-[10px] uppercase font-mono bg-sky-50 text-sky-700 border border-sky-300/60 px-2 py-0.5 rounded-md font-bold select-none">
            📅 Programado
          </span>
        );
      case "published":
        return (
          <span className="text-[10px] uppercase font-mono bg-emerald-50 text-emerald-700 border border-emerald-200/60 px-2 py-0.5 rounded-md font-bold select-none">
            ✓ Publicado
          </span>
        );
      case "needs_review":
        return (
          <span className="text-[10px] uppercase font-mono bg-rose-50 text-rose-700 border border-rose-200 px-2 py-0.5 rounded-md font-bold select-none">
            ⚠️ Needs Review
          </span>
        );
      default:
        return (
          <span className="text-[10px] uppercase font-mono bg-zinc-100 text-zinc-600 border border-zinc-200/60 px-2 py-0.5 rounded-md font-bold select-none">
            {status}
          </span>
        );
    }
  };

  // Filter systems inside modals
  const filteredAllItems = items.filter(item => {
    const titleVal = item.title || "";
    const ideaVal = item.idea || "";
    const bodyVal = item.body || "";
    const matchesSearch = titleVal.toLowerCase().includes(modalSearchQuery.toLowerCase()) || 
                          ideaVal.toLowerCase().includes(modalSearchQuery.toLowerCase()) ||
                          bodyVal.toLowerCase().includes(modalSearchQuery.toLowerCase());
    const matchesPlatform = modalPlatformFilter ? item.platform === modalPlatformFilter : true;
    return matchesSearch && matchesPlatform;
  });

  const ideaItems = items
    .filter(item => item.status === "idea")
    .filter(item => {
      const titleVal = item.title || "";
      const ideaVal = item.idea || "";
      const bodyVal = item.body || "";
      return titleVal.toLowerCase().includes(modalSearchQuery.toLowerCase()) || 
             ideaVal.toLowerCase().includes(modalSearchQuery.toLowerCase()) ||
             bodyVal.toLowerCase().includes(modalSearchQuery.toLowerCase());
    });

  const scheduledItemsList = items
    .filter(item => item.status === "scheduled" || item.status === "drafted")
    .filter(item => {
      const titleVal = item.title || "";
      const ideaVal = item.idea || "";
      const bodyVal = item.body || "";
      const matchesSearch = titleVal.toLowerCase().includes(modalSearchQuery.toLowerCase()) || 
                            ideaVal.toLowerCase().includes(modalSearchQuery.toLowerCase()) ||
                            bodyVal.toLowerCase().includes(modalSearchQuery.toLowerCase());
      const matchesPlatform = modalPlatformFilter ? item.platform === modalPlatformFilter : true;
      return matchesSearch && matchesPlatform;
    })
    .sort((a, b) => a.date.localeCompare(b.date));

  // Build consistency days data
  const getConsistencyDays = () => {
    const days = [];
    const today = new Date();
    for (let i = 0; i < 7; i++) {
      const d = new Date(today);
      d.setDate(today.getDate() + i);
      const dateStr = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
      
      const dayName = d.toLocaleDateString("es-ES", { weekday: "long" });
      const dayNumeric = d.getDate();
      const monthName = d.toLocaleDateString("es-ES", { month: "short" });
      
      // Exclude simple draft-ideas or raw ideas from checking scheduling
      const postsOnDay = items.filter(item => item.date === dateStr && item.status !== "idea");
      
      days.push({
        dateStr,
        dayName: dayName.charAt(0).toUpperCase() + dayName.slice(1),
        dayNumeric,
        monthName: monthName.replace(".", ""),
        posts: postsOnDay,
        hasPost: postsOnDay.length > 0,
      });
    }
    return days;
  };

  const consistencyDays = getConsistencyDays();

  // Helper action triggers
  const executeItemEdit = (item: ContentItem) => {
    setActiveModal(null);
    if (onEditItem) {
      onEditItem(item);
    }
  };

  const executeQuickAdd = (date: string) => {
    setActiveModal(null);
    if (onQuickAdd) {
      onQuickAdd(date);
    }
  };

  const executeAddNewIdea = () => {
    setActiveModal(null);
    if (onQuickAdd) {
      // Create empty container with "idea" status on today's date
      onQuickAdd(getTodayDateString());
    }
  };

  return (
    <div id="dashboard-statistics" className="mb-8 container mx-auto">
      
      {/* Dynamic Tab Switcher */}
      <div className="flex bg-zinc-100 p-1 rounded-2xl mb-6 max-w-xl mx-auto sm:mx-0 select-none overflow-x-auto scrollbar-none">
        <button
          type="button"
          onClick={() => setActiveTab("kpis")}
          className={`flex-1 flex items-center justify-center gap-1.5 py-2 px-3 text-xs font-bold rounded-xl transition-all cursor-pointer whitespace-nowrap min-w-[120px] ${
            activeTab === "kpis"
              ? "bg-white text-zinc-900 shadow-sm"
              : "text-zinc-500 hover:text-zinc-800"
          }`}
        >
          <BarChart3 size={14} className="text-indigo-650" />
          Métricas y KPIs del Equipo
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("brands")}
          className={`flex-1 flex items-center justify-center gap-1.5 py-2 px-3 text-xs font-bold rounded-xl transition-all cursor-pointer whitespace-nowrap min-w-[120px] ${
            activeTab === "brands"
              ? "bg-white text-zinc-900 shadow-sm"
              : "text-zinc-500 hover:text-zinc-800"
          }`}
        >
          <TrendingUp size={14} className="text-emerald-600" />
          Analítica por Canal y Marca
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("operational")}
          className={`flex-1 flex items-center justify-center gap-1.5 py-2 px-3 text-xs font-bold rounded-xl transition-all cursor-pointer whitespace-nowrap min-w-[120px] ${
            activeTab === "operational"
              ? "bg-white text-zinc-900 shadow-sm"
              : "text-zinc-500 hover:text-zinc-800"
          }`}
        >
          <Layers size={14} className="text-zinc-500" />
          Estrategia y Flujos
        </button>
      </div>

      {/* SUBMIT NOTIFICATION (REAL-TIME CONFIRMATION FEEDBACK) */}
      {submitToast && (
        <div className="bg-emerald-500 text-white rounded-2xl px-4 py-3 text-xs font-bold shadow-lg mb-6 flex items-center gap-2 animate-in slide-in-from-top-4 duration-300">
          <Check size={14} className="stroke-[3px]" />
          <span>{submitToast}</span>
        </div>
      )}

      {activeTab === "kpis" && (
        <div className="flex flex-col gap-6 animate-in fade-in duration-200">
          
          {/* Real-time KPI dynamic cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            
            {/* Card 1: Total Reach */}
            <div className="bg-white p-5 rounded-2xl border border-zinc-150 shadow-3xs">
              <div className="flex items-center justify-between mb-2">
                <span className="text-zinc-400 text-[10.5px] uppercase font-mono font-bold tracking-wider">Alcance Acumulado</span>
                <span className="p-1.5 bg-indigo-50 text-indigo-600 rounded-lg">
                  <Eye size={15} />
                </span>
              </div>
              <div className="flex flex-col">
                <span className="text-2xl font-black font-sans text-zinc-900 leading-tight">
                  {totalReach.toLocaleString("es-ES")}
                </span>
                <span className="text-[10px] text-zinc-450 mt-1 font-mono font-medium">visualizaciones totales</span>
              </div>
            </div>

            {/* Card 2: Total Likes */}
            <div className="bg-white p-5 rounded-2xl border border-zinc-150 shadow-3xs">
              <div className="flex items-center justify-between mb-2">
                <span className="text-zinc-400 text-[10.5px] uppercase font-mono font-bold tracking-wider">Me gusta Totales</span>
                <span className="p-1.5 bg-rose-50 text-rose-600 rounded-lg">
                  <Heart size={15} />
                </span>
              </div>
              <div className="flex flex-col">
                <span className="text-2xl font-black font-sans text-zinc-900 leading-tight">
                  {totalLikes.toLocaleString("es-ES")}
                </span>
                <span className="text-[10px] text-zinc-450 mt-1 font-mono font-medium">likes acumulados</span>
              </div>
            </div>

            {/* Card 3: Total Shares */}
            <div className="bg-white p-5 rounded-2xl border border-zinc-150 shadow-3xs">
              <div className="flex items-center justify-between mb-2">
                <span className="text-zinc-400 text-[10.5px] uppercase font-mono font-bold tracking-wider">Compartidos Totales</span>
                <span className="p-1.5 bg-blue-50 text-blue-600 rounded-lg">
                  <Share2 size={15} />
                </span>
              </div>
              <div className="flex flex-col">
                <span className="text-2xl font-black font-sans text-zinc-900 leading-tight">
                  {totalShares.toLocaleString("es-ES")}
                </span>
                <span className="text-[10px] text-zinc-450 mt-1 font-mono font-medium">veces compartido</span>
              </div>
            </div>

            {/* Card 4: Global Engagement */}
            <div className="bg-white p-5 rounded-2xl border border-zinc-150 shadow-3xs">
              <div className="flex items-center justify-between mb-2">
                <span className="text-zinc-400 text-[10.5px] uppercase font-mono font-bold tracking-wider">Tasa Engagement (Prom.)</span>
                <span className="p-1.5 bg-emerald-50 text-emerald-600 rounded-lg">
                  <TrendingUp size={15} />
                </span>
              </div>
              <div className="flex flex-col">
                <span className="text-2xl font-black font-sans text-zinc-900 leading-tight">
                  {globalEngagement.toFixed(2)}%
                </span>
                <div className="w-full bg-zinc-100 h-1.5 rounded-full mt-2 overflow-hidden">
                  <div className="bg-emerald-500 h-full rounded-full" style={{ width: `${Math.min(globalEngagement * 5, 100)}%` }} />
                </div>
              </div>
            </div>

          </div>

          {/* Bento dynamic leaderboard blocks */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

            {/* Team/Assignee Performance Leaderboard */}
            <div className="bg-white p-5 rounded-3xl border border-zinc-150 shadow-xs flex flex-col">
              <div className="flex items-center gap-2 mb-4 pb-2.5 border-b border-zinc-100 shrink-0">
                <div className="p-1.5 bg-indigo-50 text-indigo-700 rounded-lg">
                  <Trophy size={16} />
                </div>
                <div>
                  <h4 className="text-xs font-black text-zinc-900 uppercase">Growth Rank: Desempeño del Equipo</h4>
                  <p className="text-[9.5px] text-zinc-500">Ordenado por alcance acumulado en tiempo real</p>
                </div>
              </div>

              {teamKPIs.length === 0 ? (
                <div className="flex-1 flex flex-col items-center justify-center py-8 text-center bg-zinc-50/50 rounded-2xl border border-dashed border-zinc-200">
                  <Users size={24} className="text-zinc-300 mb-2" />
                  <p className="text-[11px] font-bold text-zinc-600">No hay creadores asignados aún</p>
                  <p className="text-[9.5px] text-zinc-400 px-4 mt-0.5 max-w-xs">Usa el campo "Responsable" en el creador para asignar tareas al equipo y ver estadísticas.</p>
                </div>
              ) : (
                <div className="flex flex-col gap-3.5 max-h-[300px] overflow-y-auto pr-1">
                  {teamKPIs.map((member, idx) => {
                    const maxReach = Math.max(...teamKPIs.map(t => t.reach), 1);
                    const percentWidth = (member.reach / maxReach) * 100;
                    return (
                      <div key={member.name} className="flex flex-col gap-1.5 bg-zinc-50/50 hover:bg-zinc-50 p-2.5 rounded-xl border border-zinc-100 transition">
                        <div className="flex items-center justify-between text-[11px] font-bold text-zinc-850">
                          <div className="flex items-center gap-2 min-w-0">
                            {idx === 0 ? (
                              <span className="text-[10px] bg-amber-100 text-amber-900 px-1.5 font-bold rounded-md uppercase font-mono">👑 1º</span>
                            ) : idx === 1 ? (
                              <span className="text-[10px] bg-zinc-150 text-zinc-800 px-1.5 font-bold rounded-md uppercase font-mono">🥈 2º</span>
                            ) : idx === 2 ? (
                              <span className="text-[10px] bg-amber-600/10 text-amber-900 px-1.5 font-bold rounded-md uppercase font-mono">🥉 3º</span>
                            ) : (
                              <span className="text-[10px] bg-zinc-100 text-zinc-500 px-1.5 font-bold rounded-md uppercase font-mono">{idx + 1}º</span>
                            )}
                            <span className="truncate font-sans font-black">{member.name}</span>
                          </div>
                          <span className="font-mono text-zinc-450 font-bold shrink-0 text-[10px]">
                            👥 {member.posts} {member.posts === 1 ? 'post' : 'posts'}
                          </span>
                        </div>

                        {/* Bar tracker */}
                        <div className="w-full bg-zinc-200/50 h-2 rounded-full overflow-hidden relative">
                          <div 
                            className="bg-indigo-650 h-full rounded-full transition-all duration-500 shadow-3xs"
                            style={{ width: `${Math.max(percentWidth, 3)}%` }}
                          />
                        </div>

                        {/* Metric descriptors */}
                        <div className="flex items-center justify-between text-[9px] font-mono font-bold text-zinc-500 px-0.5">
                          <span>👁️ {member.reach.toLocaleString("es-ES")} reach</span>
                          <span>❤️ {member.likes.toLocaleString("es-ES")} likes</span>
                          <span>🔗 {member.shares.toLocaleString("es-ES")} shares</span>
                          <span className="text-indigo-600 font-extrabold">🎯 {member.engagement.toFixed(1)}% eng</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Social Share / Platform KPI overview */}
            <div className="bg-white p-5 rounded-3xl border border-zinc-150 shadow-xs flex flex-col">
              <div className="flex items-center gap-2 mb-4 pb-2.5 border-b border-zinc-100 shrink-0">
                <div className="p-1.5 bg-emerald-50 text-emerald-700 rounded-lg">
                  <BarChart3 size={16} />
                </div>
                <div>
                  <h4 className="text-xs font-black text-zinc-900 uppercase">Socio-Share: Rendimiento por Red</h4>
                  <p className="text-[9.5px] text-zinc-500">Estadísticas por plataforma acumuladas</p>
                </div>
              </div>

              <div className="flex flex-col gap-3.5 max-h-[300px] overflow-y-auto pr-1">
                {platformKPIs.map((plat) => {
                  const maxPlatReach = Math.max(...platformKPIs.map(p => p.reach), 1);
                  const platPercent = (plat.reach / maxPlatReach) * 100;
                  
                  // Color assignment based on platform
                  let barColor = "bg-rose-500";
                  switch (plat.platform) {
                    case "youtube": barColor = "bg-rose-500"; break;
                    case "twitter": barColor = "bg-zinc-800"; break;
                    case "linkedin": barColor = "bg-blue-600"; break;
                    case "tiktok": barColor = "bg-pink-500"; break;
                    case "blog": barColor = "bg-amber-500"; break;
                  }

                  return (
                    <div key={plat.platform} className="flex flex-col gap-1.5 bg-zinc-50/50 p-2.5 rounded-xl border border-zinc-100">
                      <div className="flex items-center justify-between text-[11px] font-bold text-zinc-805">
                        <div className="flex items-center gap-1.5 capitalize font-sans font-black">
                          {getPlatformIcon(plat.platform, 13)}
                          <span>{getPlatformLabel(plat.platform)}</span>
                        </div>
                        <span className="text-[9.5px] font-mono text-zinc-450 font-bold">
                          {plat.posts} {plat.posts === 1 ? 'post' : 'posts'}
                        </span>
                      </div>

                      {/* Bar tracker */}
                      <div className="w-full bg-zinc-200/50 h-2 rounded-full overflow-hidden relative">
                        <div 
                          className={`h-full rounded-full transition-all duration-500 ${barColor}`}
                          style={{ width: `${Math.max(platPercent, 2)}%` }}
                        />
                      </div>

                      {/* Metric descriptors */}
                      <div className="flex items-center justify-between text-[9px] font-mono font-bold text-zinc-500 px-0.5">
                        <span>👁️ {plat.reach.toLocaleString("es-ES")} reach</span>
                        <span>❤️ {plat.likes.toLocaleString("es-ES")} likes</span>
                        <span>🔗 {plat.shares.toLocaleString("es-ES")} shares</span>
                        <span className="text-zinc-700 font-extrabold">🎯 {plat.engagement.toFixed(1)}% eng</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

          </div>

          {/* Interactive Content KPI Tuning Table Section */}
          <div className="bg-white p-5 rounded-3xl border border-zinc-150 shadow-xs flex flex-col gap-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-zinc-100 pb-3 shrink-0">
              <div>
                <h4 className="text-xs font-black text-zinc-900 uppercase flex items-center gap-1.5 select-none">
                  <Edit2 size={13} className="text-indigo-650" />
                  Consola de Ajuste de KPIs en Tiempo Real
                </h4>
                <p className="text-[10px] text-zinc-500">Modifica visualizaciones, me gusta y compartidos directos de los contenidos del equipo</p>
              </div>

              {/* Sorting filters */}
              <div className="flex items-center gap-1.5 bg-zinc-100 p-1 rounded-xl border border-zinc-150 flex-wrap shrink-0">
                <span className="text-[9px] font-bold text-zinc-500 px-1 font-mono uppercase">Ordenar por:</span>
                <button
                  type="button"
                  onClick={() => setKpiSortKey("engagement")}
                  className={`px-2 py-1 text-[9.5px] font-bold rounded-lg transition cursor-pointer ${
                    kpiSortKey === "engagement"
                      ? "bg-zinc-900 text-white"
                      : "text-zinc-500 hover:text-zinc-800"
                  }`}
                >
                  🎯 % Eng
                </button>
                <button
                  type="button"
                  onClick={() => setKpiSortKey("reach")}
                  className={`px-2 py-1 text-[9.5px] font-bold rounded-lg transition cursor-pointer ${
                    kpiSortKey === "reach"
                      ? "bg-zinc-900 text-white"
                      : "text-zinc-500 hover:text-zinc-800"
                  }`}
                >
                  👁️ Alcance
                </button>
                <button
                  type="button"
                  onClick={() => setKpiSortKey("likes")}
                  className={`px-2 py-1 text-[9.5px] font-bold rounded-lg transition cursor-pointer ${
                    kpiSortKey === "likes"
                      ? "bg-zinc-900 text-white"
                      : "text-zinc-500 hover:text-zinc-800"
                  }`}
                >
                  ❤️ Likes
                </button>
                <button
                  type="button"
                  onClick={() => setKpiSortKey("shares")}
                  className={`px-2 py-1 text-[9.5px] font-bold rounded-lg transition cursor-pointer ${
                    kpiSortKey === "shares"
                      ? "bg-zinc-900 text-white"
                      : "text-zinc-500 hover:text-zinc-800"
                  }`}
                >
                  🔗 Share
                </button>
              </div>
            </div>

            {/* Filter inputs box */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-zinc-50/50 p-3.5 rounded-2xl border border-zinc-150 text-xs shrink-0">
              
              {/* Search titles input */}
              <div className="flex flex-col gap-1">
                <span className="text-[9.5px] font-bold font-mono text-zinc-550 uppercase">Buscar título / copy:</span>
                <div className="relative">
                  <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-zinc-400" />
                  <input
                    type="text"
                    placeholder="Escribe para buscar..."
                    value={kpiSearchQuery}
                    onChange={(e) => setKpiSearchQuery(e.target.value)}
                    className="w-full bg-white pl-8 pr-6 py-1.5 text-[11px] rounded-lg border border-zinc-200 focus:outline-indigo-500 focus:ring-0"
                  />
                  {kpiSearchQuery && (
                    <button 
                      onClick={() => setKpiSearchQuery("")}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-650 cursor-pointer text-xs"
                    >
                      &times;
                    </button>
                  )}
                </div>
              </div>

              {/* Platform selector */}
              <div className="flex flex-col gap-1">
                <span className="text-[9.5px] font-bold font-mono text-zinc-550 uppercase">Filtrar por Red:</span>
                <select
                  value={kpiPlatformFilter || "all"}
                  onChange={(e) => setKpiPlatformFilter(e.target.value === "all" ? null : e.target.value)}
                  className="w-full bg-white px-2 py-1.5 text-[11px] font-bold text-zinc-700 rounded-lg border border-zinc-200 focus:outline-indigo-500 cursor-pointer"
                >
                  <option value="all">Todas las redes</option>
                  <option value="youtube">YouTube</option>
                  <option value="twitter">X (Twitter)</option>
                  <option value="linkedin">LinkedIn</option>
                  <option value="tiktok">Video Corto/TikTok</option>
                  <option value="blog">Artículos / Blogs</option>
                </select>
              </div>

              {/* Assignee filter selector */}
              <div className="flex flex-col gap-1">
                <span className="text-[9.5px] font-bold font-mono text-zinc-550 uppercase">Filtrar por Integrante:</span>
                <select
                  value={kpiAssigneeFilter}
                  onChange={(e) => setKpiAssigneeFilter(e.target.value)}
                  className="w-full bg-white px-2 py-1.5 text-[11px] font-bold text-zinc-700 rounded-lg border border-zinc-200 focus:outline-indigo-500 cursor-pointer"
                >
                  <option value="Todos">Todos los responsables</option>
                  {uniqueAssignees.map(name => (
                    <option key={name} value={name}>{name}</option>
                  ))}
                  {items.some(i => !i.assignedTo) && (
                    <option value="General / Sin Asignar">Sin Asignación (General)</option>
                  )}
                </select>
              </div>

            </div>

            {/* Configured Item List with in-place Editing Formats */}
            <div className="flex flex-col gap-2.5 max-h-[380px] overflow-y-auto pr-1">
              {kpiItems.length === 0 ? (
                <div className="text-center py-12 px-4 bg-zinc-50 border border-dashed border-zinc-200 rounded-2xl flex flex-col items-center justify-center">
                  <Filter size={28} className="text-zinc-300 mb-2" />
                  <p className="text-xs font-bold text-zinc-750">Ningún post coincide con los filtros</p>
                  <p className="text-[10.5px] text-zinc-450 mt-1 max-w-sm">Revisa los selectores de búsqueda o añade nuevos contenidos en el calendario.</p>
                </div>
              ) : (
                kpiItems.map((item, idx) => {
                  const isEditingThis = editingItemId === item.id;
                  
                  let rankBadge = null;
                  if (idx === 0) rankBadge = <span className="h-5 w-5 rounded-md flex items-center justify-center bg-amber-100 text-amber-900 border border-amber-300 text-[10px] font-black shrink-0">🥇</span>;
                  else if (idx === 1) rankBadge = <span className="h-5 w-5 rounded-md flex items-center justify-center bg-zinc-150 text-zinc-800 border border-zinc-300 text-[10px] font-black shrink-0">🥈</span>;
                  else if (idx === 2) rankBadge = <span className="h-5 w-5 rounded-md flex items-center justify-center bg-amber-600/10 text-amber-900 border border-amber-200 text-[10px] font-black shrink-0">🥉</span>;
                  else rankBadge = <span className="h-5 w-5 rounded-md flex items-center justify-center bg-zinc-50 text-zinc-400 border border-zinc-150 font-mono text-[9px] font-bold shrink-0">{idx + 1}</span>;

                  return (
                    <div 
                      key={item.id} 
                      className={`p-3 sm:p-4 rounded-2xl border transition flex flex-col md:flex-row md:items-center justify-between gap-3 ${
                        isEditingThis 
                          ? "border-indigo-500 bg-indigo-50/10 shadow-sm" 
                          : "border-zinc-150 bg-white hover:border-zinc-350"
                      }`}
                    >
                      {/* Name info left */}
                      <div className="flex items-start gap-2.5 min-w-0 pr-1 flex-1">
                        {rankBadge}
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            {getPlatformIcon(item.platform, 13)}
                            <h5 className="text-[11.5px] font-semibold text-zinc-900 truncate">
                              {item.title || "Publicación sin título"}
                            </h5>
                          </div>
                          
                          <div className="flex items-center gap-2 mt-1.5 flex-wrap font-mono text-[9.5px]">
                            <span className="text-zinc-500 font-bold bg-zinc-100 px-1.5 py-0.5 rounded border border-zinc-200">
                              🗓️ {item.date}
                            </span>
                            <span className="text-zinc-600 font-bold bg-indigo-50/50 px-1.5 py-0.5 rounded border border-indigo-100/50 flex items-center gap-1">
                              👤 {item.assignedTo || "Sin Asignar"}
                            </span>
                            <span className={`px-1.5 py-0.5 rounded font-black uppercase text-[8px] ${
                              item.status === 'published' ? 'bg-emerald-50 text-emerald-800 border border-emerald-200' : 'bg-zinc-100 text-zinc-605 border border-zinc-200'
                            }`}>
                              {item.status}
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Right KPI counters/inputs */}
                      <div className="shrink-0 flex items-center">
                        {isEditingThis ? (
                          /* Inline Editable Form fields */
                          <div className="w-full md:w-auto flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3 p-2.5 bg-indigo-50/20 rounded-xl border border-indigo-200 animate-in zoom-in-95 leading-none">
                            <div className="flex items-center gap-2">
                              <span className="text-[9px] font-bold font-mono text-zinc-500 uppercase">Alcance:</span>
                              <input
                                type="number"
                                placeholder="0"
                                value={editReach}
                                onChange={(e) => setEditReach(e.target.value)}
                                className="w-[85px] bg-white px-2 py-1 text-[11px] rounded border border-zinc-200 font-mono font-bold focus:outline-indigo-500"
                                autoFocus
                              />
                            </div>
                            <div className="flex items-center gap-2">
                              <span className="text-[9px] font-bold font-mono text-zinc-500 uppercase">Likes:</span>
                              <input
                                type="number"
                                placeholder="0"
                                value={editLikes}
                                onChange={(e) => setEditLikes(e.target.value)}
                                className="w-[75px] bg-white px-2 py-1 text-[11px] rounded border border-zinc-200 font-mono font-bold focus:outline-indigo-500"
                              />
                            </div>
                            <div className="flex items-center gap-2">
                              <span className="text-[9px] font-bold font-mono text-zinc-500 uppercase">Shares:</span>
                              <input
                                type="number"
                                placeholder="0"
                                value={editShares}
                                onChange={(e) => setEditShares(e.target.value)}
                                className="w-[75px] bg-white px-2 py-1 text-[11px] rounded border border-zinc-200 font-mono font-bold focus:outline-indigo-500"
                              />
                            </div>
                            <div className="flex gap-1.5 self-end sm:self-auto mt-2 sm:mt-0">
                              <button
                                type="button"
                                onClick={() => {
                                  if (onSaveItem) {
                                    onSaveItem({
                                      ...item,
                                      reachEstimate: editReach === "" ? undefined : Number(editReach),
                                      likesEstimate: editLikes === "" ? undefined : Number(editLikes),
                                      sharesEstimate: editShares === "" ? undefined : Number(editShares)
                                    });
                                    setEditingItemId(null);
                                    setSubmitToast(`¡Fijados KPIs reales para "${item.title || "Post"}" con éxito!`);
                                  }
                                }}
                                className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[10px] uppercase rounded-md cursor-pointer transition shadow-3xs flex items-center justify-center shrink-0"
                                title="Guardar cambios de métricas"
                              >
                                Guardar
                              </button>
                              <button
                                type="button"
                                onClick={() => setEditingItemId(null)}
                                className="px-2.5 py-1 bg-zinc-200 hover:bg-zinc-300 text-zinc-700 font-bold text-[10px] uppercase rounded-md cursor-pointer transition shrink-0"
                                title="Cancelar edición"
                              >
                                Cancelar
                              </button>
                            </div>
                          </div>
                        ) : (
                          /* Visual counters Display & edit icon trigger */
                          <div className="flex flex-row items-center gap-4 flex-wrap w-full md:w-auto justify-between md:justify-end">
                            <div className="flex items-center gap-3.5 text-[10.5px] font-mono text-zinc-650 leading-none">
                              <span className="flex items-center gap-1 font-bold bg-zinc-50 px-2 py-1 rounded border border-zinc-150" title="Alcance acumulado">
                                <Eye size={12} className="text-zinc-450" />
                                {Number(item.reachEstimate || 0).toLocaleString("es-ES")}
                              </span>
                              <span className="flex items-center gap-1 font-bold bg-zinc-50 px-2 py-1 rounded border border-zinc-150" title="Me gustas">
                                <Heart size={12} className="text-rose-500/80" />
                                {Number(item.likesEstimate || 0).toLocaleString("es-ES")}
                              </span>
                              <span className="flex items-center gap-1 font-bold bg-zinc-50 px-2 py-1 rounded border border-zinc-150" title="Compartido">
                                <Share2 size={12} className="text-blue-500/80" />
                                {Number(item.sharesEstimate || 0).toLocaleString("es-ES")}
                              </span>
                              <span className="bg-emerald-50 border border-emerald-100 text-emerald-800 px-2 py-1 rounded font-black font-mono text-[9.5px]" title="Engagement % calculado">
                                {item.calculatedEngagement.toFixed(1)}% eng
                              </span>
                            </div>

                            <button
                              type="button"
                              onClick={() => {
                                setEditingItemId(item.id);
                                setEditReach(item.reachEstimate !== undefined ? item.reachEstimate : "");
                                setEditLikes(item.likesEstimate !== undefined ? item.likesEstimate : "");
                                setEditShares(item.sharesEstimate !== undefined ? item.sharesEstimate : "");
                              }}
                              className="px-2.5 py-1.5 border border-zinc-200 hover:border-indigo-400 bg-zinc-50 hover:bg-indigo-50 text-zinc-700 hover:text-indigo-700 text-[10px] font-black rounded-lg cursor-pointer transition flex items-center gap-1 shadow-3xs"
                            >
                              <Edit2 size={10} />
                              Ajustar KPIs
                            </button>
                          </div>
                        )}
                      </div>

                    </div>
                  );
                })
              )}
            </div>

          </div>

        </div>
      )}

      {activeTab === "brands" && (
        <div id="brands-analytics-view" className="flex flex-col gap-6 animate-in fade-in duration-200">
          
          {/* Dynamic Insights & Champions Header Area */}
          <div className="bg-gradient-to-r from-indigo-900 via-zinc-900 to-indigo-950 p-6 rounded-3xl text-white shadow-md relative overflow-hidden flex flex-col md:flex-row items-center justify-between gap-6 border border-indigo-950">
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_top,_var(--tw-gradient-stops))] from-indigo-500/15 to-transparent pointer-events-none" />
            
            <div className="flex flex-col gap-2.5 max-w-xl relative select-none">
              <span className="text-[10px] w-fit font-black font-mono px-2.5 py-1 bg-indigo-500/20 text-indigo-300 rounded-full border border-indigo-500/30 uppercase tracking-widest flex items-center gap-1">
                <Sparkles size={10} className="animate-pulse" />
                Diagnóstico de Workspace y Impacto
              </span>
              <h3 className="text-xl font-sans font-black tracking-tight text-white leading-tight">
                Análisis de Rendimiento por Canal de Contenido / Marca
              </h3>
              <p className="text-xs text-indigo-150 leading-relaxed">
                Descubre qué workspace genera mayor tracción y tasa de engagement. Compara las métricas de alcance total, interacciones y compartidos para priorizar tus canales de distribución y maximizar tu presencia en el ecosistema.
              </p>
            </div>
            
            {/* Champions Side badging */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 w-full md:w-auto shrink-0 relative select-none">
              {channelByReach && (
                <div className="bg-white/5 backdrop-blur-xs border border-white/10 p-3.5 rounded-2xl flex flex-col gap-1 text-left">
                  <span className="text-[9px] uppercase font-mono font-bold text-indigo-300 tracking-wider flex items-center gap-1.5">
                    👑 Líder de Alcance
                  </span>
                  <span className="text-sm font-black text-white truncate max-w-[150px]" style={{ color: channelByReach.color }}>
                    {channelByReach.name}
                  </span>
                  <span className="text-[10px] font-mono text-zinc-300 font-semibold mt-0.5 block">
                    👁️ {channelByReach.reach.toLocaleString("es-ES")} reach
                  </span>
                </div>
              )}
              {channelByEngagement && (
                <div className="bg-white/5 backdrop-blur-xs border border-white/10 p-3.5 rounded-2xl flex flex-col gap-1 text-left">
                  <span className="text-[9px] uppercase font-mono font-bold text-amber-300 tracking-wider flex items-center gap-1.5">
                    ❤️ Líder de Engagement
                  </span>
                  <span className="text-sm font-black text-white truncate max-w-[150px]" style={{ color: channelByEngagement.color }}>
                    {channelByEngagement.name}
                  </span>
                  <span className="text-[10px] font-mono text-zinc-300 font-semibold mt-0.5 block">
                    🎯 {channelByEngagement.engagement.toFixed(1)}% eng rate
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Impact Share-of-Voice Visual Chart */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            
            {/* Contribution chart 1: Reach Share-of-Voice */}
            <div className="bg-white p-5 rounded-3xl border border-zinc-150 shadow-3xs flex flex-col">
              <div className="flex items-center gap-2 mb-4 pb-2 border-b border-zinc-100 shrink-0 select-none">
                <span className="p-1 text-indigo-650 bg-indigo-50 rounded-lg">
                  <Eye size={15} />
                </span>
                <div>
                  <h4 className="text-xs font-black text-zinc-900 uppercase">Share-of-Voice (Reach Acumulado)</h4>
                  <p className="text-[9.5px] text-zinc-455">Contribución porcentual al alcance total del ecosistema</p>
                </div>
              </div>

              <div className="flex flex-col gap-3">
                {channelKPIs.map((chan) => {
                  const percentShare = totalReach > 0 ? (chan.reach / totalReach) * 100 : 0;
                  return (
                    <div key={chan.id} className="flex flex-col gap-1">
                      <div className="flex items-center justify-between text-[11px] font-bold text-zinc-800">
                        <span className="truncate">{chan.name}</span>
                        <span className="font-mono text-zinc-500">{percentShare.toFixed(1)}%</span>
                      </div>
                      <div className="w-full bg-zinc-100 h-2.5 rounded-full overflow-hidden relative">
                        <div 
                          className="h-full rounded-full transition-all duration-500"
                          style={{ 
                            width: `${Math.max(percentShare, 2)}%`,
                            backgroundColor: chan.color 
                          }}
                        />
                      </div>
                      <div className="text-[9px] font-mono text-zinc-400 font-bold self-end select-none">
                        👁️ {chan.reach.toLocaleString("es-ES")} reach
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Contribution chart 2: Interactions Share (Likes + Shares) */}
            <div className="bg-white p-5 rounded-3xl border border-zinc-150 shadow-3xs flex flex-col">
              <div className="flex items-center gap-2 mb-4 pb-2 border-b border-zinc-100 shrink-0 select-none">
                <span className="p-1 text-emerald-650 bg-emerald-50 rounded-lg">
                  <Heart size={15} />
                </span>
                <div>
                  <h4 className="text-xs font-black text-zinc-900 uppercase">Distribución de Interacciones</h4>
                  <p className="text-[9.5px] text-zinc-455">Suma total de Me gusta y Compartidos logrados</p>
                </div>
              </div>

              <div className="flex flex-col gap-3">
                {channelKPIs.map((chan) => {
                  const totalChanInteractions = chan.likes + chan.shares;
                  const totalGlobalInteractions = totalLikes + totalShares;
                  const percentShare = totalGlobalInteractions > 0 ? (totalChanInteractions / totalGlobalInteractions) * 100 : 0;
                  return (
                    <div key={chan.id} className="flex flex-col gap-1">
                      <div className="flex items-center justify-between text-[11px] font-bold text-zinc-805">
                        <span className="truncate">{chan.name}</span>
                        <span className="font-mono text-zinc-500">{percentShare.toFixed(1)}%</span>
                      </div>
                      <div className="w-full bg-zinc-100 h-2.5 rounded-full overflow-hidden relative">
                        <div 
                          className="h-full rounded-full transition-all duration-500"
                          style={{ 
                            width: `${Math.max(percentShare, 2)}%`,
                            backgroundColor: chan.color
                          }}
                        />
                      </div>
                      <div className="text-[9px] font-mono text-zinc-400 font-bold flex justify-between select-none">
                        <span>❤️ {chan.likes.toLocaleString("es-ES")} likes</span>
                        <span>🔗 {chan.shares.toLocaleString("es-ES")} shares</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

          </div>

          {/* Channel Cards Detailed breakdown grid */}
          <div className="flex flex-col gap-3">
            <h4 className="text-[11.5px] font-black text-zinc-900 uppercase tracking-wide select-none">
              Desglose de KPIs por Canal de Contenido / Marca
            </h4>
            
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {sortedChannelKPIs.map((chan) => {
                const totalChanInteractions = chan.likes + chan.shares;
                const isSelected = selectedBrandId === chan.id;
                
                return (
                  <div 
                    id={`chan-card-${chan.id}`}
                    key={chan.id}
                    onClick={() => setSelectedBrandId(isSelected ? null : chan.id)}
                    className={`bg-white rounded-3xl border transition-all duration-300 flex flex-col overflow-hidden relative group/chan cursor-pointer ${
                      isSelected 
                        ? "border-2 ring-4 ring-indigo-50"
                        : "border-zinc-150 hover:border-zinc-300 hover:shadow-xs"
                    }`}
                    style={{ borderColor: isSelected ? chan.color : undefined }}
                  >
                    {/* Brand upper color band */}
                    <div className="h-2 w-full absolute top-0 left-0" style={{ backgroundColor: chan.color }} />
                    
                    <div className="p-5 flex flex-col gap-4 flex-1 mt-1">
                      
                      {/* Brand Header */}
                      <div className="flex items-start justify-between gap-1">
                        <div>
                          <div className="flex items-center gap-1.5">
                            <span className="h-2.5 w-2.5 rounded-full animate-pulse" style={{ backgroundColor: chan.color }} />
                            <h5 className="text-xs font-black font-sans text-zinc-900 truncate">
                              {chan.name}
                            </h5>
                          </div>
                          <p className="text-[10px] text-zinc-450 mt-1 line-clamp-1 italic">
                            {chan.description}
                          </p>
                        </div>
                        <span className="text-[10.5px] shrink-0 font-mono font-bold bg-zinc-50 border border-zinc-200/60 px-2 py-0.5 rounded-md text-zinc-650 select-none">
                          {chan.posts} {chan.posts === 1 ? 'post' : 'posts'}
                        </span>
                      </div>

                      {/* KPI Sub-grids */}
                      <div className="grid grid-cols-2 gap-2 pb-3.5 border-b border-zinc-100">
                        
                        <div className="bg-zinc-50/50 hover:bg-zinc-50 p-2 rounded-xl flex flex-col transition">
                          <span className="text-[8.5px] text-zinc-455 uppercase font-mono font-bold select-none">👁️ Alcance</span>
                          <span className="text-xs font-black font-sans text-zinc-805 tracking-tight mt-0.5">
                            {chan.reach.toLocaleString("es-ES")}
                          </span>
                        </div>

                        <div className="bg-zinc-50/50 hover:bg-zinc-50 p-2 rounded-xl flex flex-col transition">
                          <span className="text-[8.5px] text-zinc-455 uppercase font-mono font-bold select-none">🎯 Engagement</span>
                          <span className="text-xs font-black font-sans tracking-tight mt-0.5 text-indigo-650">
                            {chan.engagement.toFixed(1)}%
                          </span>
                        </div>

                        <div className="bg-zinc-50/50 hover:bg-zinc-50 p-2 rounded-xl flex flex-col transition">
                          <span className="text-[8.5px] text-zinc-455 uppercase font-mono font-bold select-none">❤️ Likes</span>
                          <span className="text-xs font-black font-sans text-zinc-850 tracking-tight mt-0.5">
                            {chan.likes.toLocaleString("es-ES")}
                          </span>
                        </div>

                        <div className="bg-zinc-50/50 hover:bg-zinc-50 p-2 rounded-xl flex flex-col transition">
                          <span className="text-[8.5px] text-zinc-455 uppercase font-mono font-bold select-none">🔗 Compartidos</span>
                          <span className="text-xs font-black font-sans text-zinc-850 tracking-tight mt-0.5">
                            {chan.shares.toLocaleString("es-ES")}
                          </span>
                        </div>

                      </div>

                      {/* Best publication highlight */}
                      <div className="flex flex-col gap-1.5 flex-1">
                        <span className="text-[8.5px] uppercase font-mono font-bold text-zinc-450 tracking-wide flex items-center justify-between select-none">
                          <span>🔥 Publicación Estrella</span>
                          {chan.topPost && (
                            <span className="text-[9.5px] font-extrabold" style={{ color: chan.color }}>
                              👁️ {Number(chan.topPost.reachEstimate || 0).toLocaleString("es-ES")}
                            </span>
                          )}
                        </span>
                        
                        {chan.topPost ? (
                          <div className="bg-zinc-50 p-2.5 rounded-xl border border-zinc-200/60 flex flex-col gap-1.5 transition-all">
                            <div className="flex items-center gap-1.5">
                              {getPlatformIcon(chan.topPost.platform, 11)}
                              <span className="text-[10px] font-black text-zinc-900 truncate">
                                {chan.topPost.title}
                              </span>
                            </div>
                            <p className="text-[9.5px] text-zinc-450 line-clamp-2 italic leading-relaxed">
                              "{chan.topPost.idea || chan.topPost.body || "Sin descripción de idea"}"
                            </p>
                            <div className="flex items-center gap-2 mt-1.5 text-[8.5px] font-mono font-bold text-zinc-450 select-none">
                              <span>❤️ {chan.topPost.likesEstimate || 0} likes</span>
                              <span>•</span>
                              <span>🔗 {chan.topPost.sharesEstimate || 0} shares</span>
                            </div>
                          </div>
                        ) : (
                          <div className="py-5 text-center bg-zinc-50/35 border border-dashed border-zinc-200 rounded-xl text-[9.5px] text-zinc-400 select-none">
                            Aún no hay publicaciones
                          </div>
                        )}
                      </div>

                    </div>
                    
                    {/* Interactivity prompt */}
                    <div className="bg-zinc-50/70 py-1.5 px-5 text-center border-t border-zinc-100 text-[9px] font-mono font-extrabold text-indigo-650 flex items-center justify-between select-none">
                      <span>{isSelected ? "Ocultar historial de marca ↑" : "Mostrar historial de marca ↓"}</span>
                      <ChevronRight size={10} className={`transform transition-transform ${isSelected ? "rotate-90 text-indigo-650" : "text-zinc-400"}`} />
                    </div>

                  </div>
                );
              })}
            </div>
          </div>

          {/* Interactive Drill Down Explorer of the selected Channel */}
          {selectedBrandId && (() => {
            const selectedChan = activeChannels.find(c => c.id === selectedBrandId) || 
                                 (selectedBrandId === "uncategorized" ? { id: "uncategorized", name: "General / Sin Canal", color: "#9ca3af" } : null);
            if (!selectedChan) return null;
            
            const selectedChanItems = items.filter(i => {
              if (selectedChan.id === "uncategorized") return !i.channelId;
              return i.channelId === selectedChan.id;
            });

            return (
              <div id="brand-drill-down" className="bg-zinc-50/40 border border-zinc-200 p-5 rounded-3xl animate-in fade-in slide-in-from-bottom-2 duration-300 flex flex-col gap-4 mt-2">
                
                {/* Header info */}
                <div className="flex items-center justify-between flex-wrap gap-2 pb-3 border-b border-zinc-200">
                  <div className="flex items-center gap-2">
                    <span className="h-3 w-3 rounded-full animate-pulse" style={{ backgroundColor: selectedChan.color }} />
                    <h5 className="text-xs font-black text-zinc-900 uppercase font-sans tracking-tight">
                      Historial & Auditoría de KPIs: "{selectedChan.name}"
                    </h5>
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-white border border-zinc-200 font-extrabold text-zinc-550 select-none">
                      {selectedChanItems.length} publicaciones
                    </span>
                  </div>
                  <button
                    onClick={() => setSelectedBrandId(null)}
                    type="button"
                    className="text-[10px] uppercase font-mono px-3 py-1 bg-white hover:bg-zinc-100 rounded-xl font-bold cursor-pointer text-zinc-500 hover:text-zinc-800 transition active:scale-95 border border-zinc-250 shadow-3xs"
                  >
                    Cerrar panel &times;
                  </button>
                </div>

                {/* Sub-item Content List */}
                {selectedChanItems.length === 0 ? (
                  <div className="py-8 text-center bg-white rounded-2xl border border-zinc-150 flex flex-col items-center justify-center select-none">
                    <span className="text-2xl mb-1">📭</span>
                    <p className="text-[11.5px] font-bold text-zinc-650">No hay publicaciones registradas para esta marca</p>
                    <p className="text-[10px] text-zinc-450 mt-0.5 font-mono">Crea o reasigna un post a este canal para verlo reflejado en las métricas.</p>
                  </div>
                ) : (
                  <div className="max-h-[350px] overflow-y-auto pr-1 flex flex-col gap-2">
                    {selectedChanItems.map((item) => {
                      const reach = Number(item.reachEstimate) || 0;
                      const likes = Number(item.likesEstimate) || 0;
                      const shares = Number(item.sharesEstimate) || 0;
                      const interactions = likes + shares;

                      return (
                        <div key={item.id} className="bg-white p-3 rounded-2xl border border-zinc-150 flex flex-col sm:flex-row items-center justify-between gap-3 hover:border-zinc-350 hover:shadow-3xs transition">
                          
                          <div className="flex items-center gap-2.5 min-w-0 w-full sm:w-auto">
                            <span className="shrink-0">{getPlatformIcon(item.platform, 13)}</span>
                            <div className="min-w-0 flex flex-col text-left">
                              <span className="text-[11.5px] font-black text-zinc-900 truncate">
                                {item.title || "Post sin título"}
                              </span>
                              <div className="flex items-center gap-1.5 mt-0.5">
                                <span className="text-[9px] font-mono font-medium text-zinc-455">{item.date}</span>
                                <span className="text-zinc-300">•</span>
                                <span className="text-[9.5px] font-mono text-zinc-455 italic truncate max-w-[200px] sm:max-w-[400px]">
                                  {item.idea || "Sin idea secundaria registrada"}
                                </span>
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center gap-4 shrink-0 justify-between sm:justify-end w-full sm:w-auto pt-2 sm:pt-0 border-t sm:border-t-0 border-zinc-105 font-mono font-bold text-[10px]">
                            
                            <div className="flex flex-col text-right min-w-[65px]">
                              <span className="text-[8px] text-zinc-400 uppercase select-none">👁️ Alcance</span>
                              <span className="text-zinc-800 font-bold">{reach.toLocaleString("es-ES")}</span>
                            </div>

                            <div className="flex flex-col text-right min-w-[55px]">
                              <span className="text-[8px] text-zinc-400 uppercase select-none">❤️ Likes</span>
                              <span className="text-zinc-800 font-bold">{likes.toLocaleString("es-ES")}</span>
                            </div>

                            <div className="flex flex-col text-right min-w-[55px]">
                              <span className="text-[8px] text-zinc-400 uppercase select-none">🔗 Shares</span>
                              <span className="text-zinc-800 font-bold">{shares.toLocaleString("es-ES")}</span>
                            </div>

                            <div className="flex flex-col text-right min-w-[55px]">
                              <span className="text-[8px] text-zinc-400 uppercase select-none">🎯 Eng.</span>
                              <span className="text-indigo-650 font-extrabold">{(reach > 0 ? (interactions / reach) * 100 : 0).toFixed(1)}%</span>
                            </div>

                            <div className="flex gap-1 pl-1 font-sans">
                              <button
                                onClick={() => executeItemEdit(item)}
                                type="button"
                                className="bg-zinc-50 hover:bg-zinc-100 p-1.5 rounded-lg border border-zinc-200 text-zinc-650 cursor-pointer active:scale-90 transition shadow-3xs flex items-center justify-center"
                                title="Editar publicación"
                              >
                                <Edit2 size={11} />
                              </button>
                            </div>

                          </div>

                        </div>
                      );
                    })}
                  </div>
                )}

              </div>
            );
          })()}

        </div>
      )}

      {activeTab === "operational" && (
        <div className="flex flex-col animate-in fade-in duration-200">
          
          {/* Overview Cards Grid */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
            
            {/* CARD 1: TOTAL */}
            <button
              onClick={() => setActiveModal("total")}
              type="button"
              className="bg-white p-5 rounded-2xl border border-zinc-150 shadow-xs transition-all hover:border-indigo-400 hover:shadow-md cursor-pointer text-left focus:outline-none focus:ring-2 focus:ring-indigo-500/20 group/card relative overflow-hidden"
            >
              <div className="flex items-center justify-between mb-3">
                <span className="text-zinc-500 text-xs font-mono font-bold uppercase tracking-wider">Total Contenido</span>
                <div className="p-2 bg-indigo-50 text-indigo-600 rounded-xl group-hover/card:bg-indigo-600 group-hover/card:text-white transition-all duration-300">
                  <Layers size={18} />
                </div>
              </div>
              <div className="flex items-baseline gap-2">
                <span className="text-3xl font-extrabold font-sans tracking-tight text-zinc-900">{total}</span>
                <span className="text-xs text-zinc-400">ítems</span>
              </div>
              <div className="mt-3.5 pt-2.5 border-t border-zinc-100 flex items-center justify-between text-[10px] font-bold text-indigo-600 font-mono uppercase tracking-wide group-hover/card:text-indigo-800">
                <span>Ver listado</span>
                <ChevronRight size={12} className="transform group-hover/card:translate-x-1 transition-transform" />
              </div>
            </button>

            {/* CARD 2: IDEAS */}
            <button
              onClick={() => setActiveModal("idea")}
              type="button"
              className="bg-white p-5 rounded-2xl border border-zinc-150 shadow-xs transition-all hover:border-amber-400 hover:shadow-md cursor-pointer text-left focus:outline-none focus:ring-2 focus:ring-amber-500/20 group/card relative overflow-hidden"
            >
              <div className="flex items-center justify-between mb-3">
                <span className="text-zinc-500 text-xs font-mono font-bold uppercase tracking-wider">Banco de Ideas</span>
                <div className="p-2 bg-amber-50 text-amber-600 rounded-xl group-hover/card:bg-amber-600 group-hover/card:text-white transition-all duration-300">
                  <Sparkles size={18} />
                </div>
              </div>
              <div className="flex items-baseline gap-2">
                <span className="text-3xl font-extrabold font-sans tracking-tight text-zinc-900">{ideas}</span>
                <span className="text-xs text-zinc-500">para pulir</span>
              </div>
              <div className="mt-3.5 pt-2.5 border-t border-zinc-100 flex items-center justify-between text-[10px] font-bold text-amber-600 font-mono uppercase tracking-wide group-hover/card:text-amber-800">
                <span>Explorar ideas</span>
                <ChevronRight size={12} className="transform group-hover/card:translate-x-1 transition-transform" />
              </div>
            </button>

            {/* CARD 3: SCHEDULED */}
            <button
              onClick={() => setActiveModal("scheduled")}
              type="button"
              className="bg-white p-5 rounded-2xl border border-zinc-150 shadow-xs transition-all hover:border-sky-400 hover:shadow-md cursor-pointer text-left focus:outline-none focus:ring-2 focus:ring-sky-500/20 group/card relative overflow-hidden"
            >
              <div className="flex items-center justify-between mb-3">
                <span className="text-zinc-500 text-xs font-mono font-bold uppercase tracking-wider">Planificados</span>
                <div className="p-2 bg-sky-50 text-sky-600 rounded-xl group-hover/card:bg-sky-600 group-hover/card:text-white transition-all duration-300">
                  <Clock size={18} />
                </div>
              </div>
              <div className="flex items-baseline gap-2">
                <span className="text-3xl font-extrabold font-sans tracking-tight text-zinc-900">{scheduled}</span>
                <span className="text-xs text-zinc-400">programados</span>
              </div>
              <div className="mt-3.5 pt-2.5 border-t border-zinc-100 flex items-center justify-between text-[10px] font-bold text-sky-600 font-mono uppercase tracking-wide group-hover/card:text-sky-800">
                <span>Ver planificación</span>
                <ChevronRight size={12} className="transform group-hover/card:translate-x-1 transition-transform" />
              </div>
            </button>

            {/* CARD 4: CONSISTENCY */}
            <button
              onClick={() => setActiveModal("consistency")}
              type="button"
              className="bg-white p-5 rounded-2xl border border-zinc-150 shadow-xs transition-all hover:border-emerald-400 hover:shadow-md cursor-pointer text-left focus:outline-none focus:ring-2 focus:ring-emerald-500/20 group/card relative overflow-hidden"
            >
              <div className="flex items-center justify-between mb-3">
                <span className="text-zinc-500 text-xs font-mono font-bold uppercase tracking-wider">Consistencia (7d)</span>
                <div className="p-2 bg-emerald-50 text-emerald-600 rounded-xl group-hover/card:bg-emerald-600 group-hover/card:text-white transition-all duration-300">
                  <CheckCircle size={18} />
                </div>
              </div>
              <div className="flex items-baseline gap-2">
                <span className="text-3xl font-extrabold font-sans tracking-tight text-zinc-900">{consistencyRating}/7</span>
                <span className="text-xs text-zinc-500">días activos</span>
              </div>
              <div className="mt-3.5 pt-2.5 border-t border-zinc-100 flex items-center justify-between text-[10px] font-bold text-emerald-600 font-mono uppercase tracking-wide group-hover/card:text-emerald-800">
                <span>Rendimiento</span>
                <ChevronRight size={12} className="transform group-hover/card:translate-x-1 transition-transform" />
              </div>
            </button>

          </div>

          {/* Interactive Platform Filter Pills */}
          <div className="bg-zinc-50/50 p-3 rounded-2xl border border-zinc-150 inline-flex flex-wrap items-center gap-2 max-w-full">
            <span className="text-xs font-bold text-zinc-500 uppercase font-mono px-3">Filtrar Canal:</span>
            <button
              id="filter-all"
              onClick={() => onSelectPlatformFilter(null)}
              className={`px-4 py-2 rounded-xl text-xs font-medium cursor-pointer transition-all ${
                selectedFilter === null 
                  ? "bg-zinc-900 text-white shadow" 
                  : "bg-white text-zinc-650 hover:bg-zinc-100 border border-zinc-200"
              }`}
            >
              Todos ({total})
            </button>

            <button
              id="filter-youtube"
              onClick={() => onSelectPlatformFilter("youtube")}
              className={`px-3 py-2 rounded-xl text-xs font-medium cursor-pointer flex items-center gap-1.5 transition-all ${
                selectedFilter === "youtube" 
                  ? "bg-rose-600 text-white shadow" 
                  : "bg-white text-zinc-655 hover:bg-rose-50 border border-zinc-200"
              }`}
            >
              <Youtube size={14} className={selectedFilter === "youtube" ? "text-white" : "text-rose-500"} />
              YouTube ({platformCounts.youtube})
            </button>

            <button
              id="filter-twitter"
              onClick={() => onSelectPlatformFilter("twitter")}
              className={`px-3 py-2 rounded-xl text-xs font-medium cursor-pointer flex items-center gap-1.5 transition-all ${
                selectedFilter === "twitter" 
                  ? "bg-zinc-900 text-white shadow" 
                  : "bg-white text-zinc-655 hover:bg-zinc-100 border border-zinc-200"
              }`}
            >
              <Twitter size={14} className={selectedFilter === "twitter" ? "text-white" : "text-zinc-650"} />
              X (Twitter) ({platformCounts.twitter})
            </button>

            <button
              id="filter-linkedin"
              onClick={() => onSelectPlatformFilter("linkedin")}
              className={`px-3 py-2 rounded-xl text-xs font-medium cursor-pointer flex items-center gap-1.5 transition-all ${
                selectedFilter === "linkedin" 
                  ? "bg-blue-600 text-white shadow" 
                  : "bg-white text-zinc-655 hover:bg-blue-50 border border-zinc-200"
              }`}
            >
              <Linkedin size={14} className={selectedFilter === "linkedin" ? "text-white" : "text-blue-650"} />
              LinkedIn ({platformCounts.linkedin})
            </button>

            <button
              id="filter-tiktok"
              onClick={() => onSelectPlatformFilter("tiktok")}
              className={`px-3 py-2 rounded-xl text-xs font-medium cursor-pointer flex items-center gap-1.5 transition-all ${
                selectedFilter === "tiktok" 
                  ? "bg-zinc-950 text-white shadow" 
                  : "bg-white text-zinc-655 hover:bg-zinc-100 border border-zinc-200"
              }`}
            >
              <Video size={14} className={selectedFilter === "tiktok" ? "text-white" : "text-pink-500"} />
              Video Corto ({platformCounts.tiktok})
            </button>

            <button
              id="filter-blog"
              onClick={() => onSelectPlatformFilter("blog")}
              className={`px-3 py-2 rounded-xl text-xs font-medium cursor-pointer flex items-center gap-1.5 transition-all ${
                selectedFilter === "blog" 
                  ? "bg-amber-600 text-white shadow" 
                  : "bg-white text-zinc-655 hover:bg-amber-50 border border-zinc-200"
              }`}
            >
              <BookOpen size={14} className={selectedFilter === "blog" ? "text-white" : "text-amber-500"} />
              Articles / Blog ({platformCounts.blog})
            </button>
          </div>
        </div>
      )}

      {/************************************************************************
       * MODAL DIALOG PORTALS
       ************************************************************************/}

      {activeModal && (
        <div className="fixed inset-0 z-50 overflow-y-auto flex items-center justify-center p-4 sm:p-6 md:p-8 animate-in fade-in duration-200">
          
          {/* Framed Backdrop with frosted glass effect */}
          <div 
            className="fixed inset-0 bg-zinc-950/60 backdrop-blur-sm transition-opacity"
            onClick={() => setActiveModal(null)}
          />

          {/* Modal Container */}
          <div className="bg-white rounded-3xl border border-zinc-200 shadow-2xl relative w-full max-w-2xl max-h-[85vh] overflow-hidden flex flex-col z-10 duration-200 animate-in zoom-in-95 ease-out">
            
            {/* Header */}
            <div className="px-6 py-5 border-b border-zinc-100 flex items-center justify-between bg-zinc-50/50">
              <div className="flex items-center gap-3">
                {activeModal === "total" && (
                  <>
                    <div className="p-2 bg-indigo-50 text-indigo-700 rounded-xl">
                      <Layers size={18} />
                    </div>
                    <div>
                      <h3 className="text-sm font-extrabold text-zinc-900">Repositorio de Contenidos</h3>
                      <p className="text-[10.5px] text-zinc-500 font-medium">Búsqueda y gestión de todo tu ecosistema de publicaciones ({items.length} totales)</p>
                    </div>
                  </>
                )}
                {activeModal === "idea" && (
                  <>
                    <div className="p-2 bg-amber-50 text-amber-700 rounded-xl animate-pulse">
                      <Sparkles size={18} />
                    </div>
                    <div>
                      <h3 className="text-sm font-extrabold text-zinc-900">Banco de Ideas AI</h3>
                      <p className="text-[10.5px] text-zinc-500 font-medium">Conceptos crudos pendientes de borrador y estructuración ({ideas} ideas)</p>
                    </div>
                  </>
                )}
                {activeModal === "scheduled" && (
                  <>
                    <div className="p-2 bg-sky-50 text-sky-700 rounded-xl">
                      <Clock size={18} />
                    </div>
                    <div>
                      <h3 className="text-sm font-extrabold text-zinc-900">Cronograma de Planificación</h3>
                      <p className="text-[10.5px] text-zinc-500 font-medium">Material listo o programado listo para distribución ({scheduled} programados)</p>
                    </div>
                  </>
                )}
                {activeModal === "consistency" && (
                  <>
                    <div className="p-2 bg-emerald-50 text-emerald-700 rounded-xl">
                      <Flame size={18} className="text-emerald-600 animate-bounce" />
                    </div>
                    <div>
                      <h3 className="text-sm font-extrabold text-zinc-900">Métricas de Consistencia (7 días)</h3>
                      <p className="text-[10.5px] text-zinc-500 font-medium">Tu frecuencia de publicación proyectada para la semana próxima</p>
                    </div>
                  </>
                )}
              </div>
              
              <button
                onClick={() => setActiveModal(null)}
                className="h-8 w-8 rounded-full bg-zinc-100 hover:bg-zinc-200 text-zinc-500 hover:text-zinc-800 transition flex items-center justify-center cursor-pointer text-sm font-bold font-mono focus:outline-none"
                title="Cerrar modal"
              >
                &times;
              </button>
            </div>

            {/* Inner Content depending on activeModal type */}
            <div className="flex-1 overflow-y-auto p-6 flex flex-col gap-4">

              {/* SECTION TYPE: TOTAL CONTENT OR SCHEDULED LISTING (NEEDS SEARCH & PLATFORM FILTERS) */}
              {(activeModal === "total" || activeModal === "scheduled") && (
                <>
                  {/* Internal Controls */}
                  <div className="flex flex-col sm:flex-row gap-3 items-center">
                    <div className="relative w-full flex-grow">
                      <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-400" />
                      <input
                        type="text"
                        placeholder="Buscar por título, ideas o contenido..."
                        value={modalSearchQuery}
                        onChange={(e) => setModalSearchQuery(e.target.value)}
                        className="w-full pl-10 pr-4 py-2.5 bg-zinc-50 rounded-xl border border-zinc-200 text-xs focus:ring-1 focus:ring-indigo-500 focus:outline-none focus:bg-white transition"
                      />
                      {modalSearchQuery && (
                        <button 
                          onClick={() => setModalSearchQuery("")}
                          className="absolute right-3.5 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-600"
                        >
                          <X size={14} />
                        </button>
                      )}
                    </div>

                    {/* Platform filters inside modal */}
                    <div className="flex items-center gap-1 flex-wrap self-start sm:self-auto shrink-0 bg-zinc-50 p-1 rounded-xl border border-zinc-150">
                      <button
                        onClick={() => setModalPlatformFilter(null)}
                        className={`px-2.5 py-1.5 text-[10px] font-bold rounded-lg transition-all ${
                          modalPlatformFilter === null 
                            ? "bg-zinc-900 text-white shadow-xs" 
                            : "text-zinc-500 hover:text-zinc-800"
                        }`}
                      >
                        Todos
                      </button>
                      {Object.keys(platformCounts).map((plat) => {
                        const count = items.filter(i => i.platform === plat && (activeModal === "total" || i.status === "scheduled" || i.status === "drafted")).length;
                        return (
                          <button
                            key={plat}
                            onClick={() => setModalPlatformFilter(plat)}
                            className={`px-2 py-1.5 text-[10px] font-bold rounded-lg transition-all flex items-center gap-1 ${
                              modalPlatformFilter === plat 
                                ? "bg-zinc-900 text-white shadow-xs" 
                                : "text-zinc-500 hover:text-zinc-800"
                            }`}
                          >
                            <span className="capitalize">{plat}</span>
                            <span className="opacity-60 text-[9px]">({count})</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* List Element */}
                  <div className="flex flex-col gap-2.5">
                    {activeModal === "total" ? (
                      filteredAllItems.length === 0 ? (
                        <div className="text-center py-10 px-4 bg-zinc-50 border border-dashed border-zinc-200 rounded-2xl">
                          <HelpCircle size={32} className="mx-auto text-zinc-300 mb-2.5" />
                          <p className="text-xs font-bold text-zinc-700">No se encontraron ítems de contenido</p>
                          <p className="text-[10.5px] text-zinc-450 mt-1 max-w-sm mx-auto leading-relaxed">Crea un nuevo contenido haciendo clic en cualquier día libre del calendario principal.</p>
                        </div>
                      ) : (
                        filteredAllItems.map((item) => (
                          <button
                            key={item.id}
                            onClick={() => executeItemEdit(item)}
                            className="w-full p-4 bg-white border border-zinc-150 hover:border-indigo-400 hover:bg-indigo-50/10 rounded-2xl flex items-center justify-between text-left transition duration-150 group cursor-pointer"
                          >
                            <div className="flex items-center gap-3.5 min-w-0 pr-2">
                              <div className="p-2 rounded-xl bg-zinc-100 group-hover:bg-indigo-50 shrink-0 transition">
                                {getPlatformIcon(item.platform, 18)}
                              </div>
                              <div className="min-w-0">
                                <h4 className="text-xs font-bold font-sans text-zinc-900 group-hover:text-indigo-900 truncate">
                                  {item.title || "Sin título definido"}
                                </h4>
                                <div className="flex items-center gap-2 mt-1 mt-1.5">
                                  <span className="text-[10px] font-mono text-zinc-450 font-bold bg-zinc-50 px-1.5 py-0.5 rounded border border-zinc-100">
                                    🗓️ {item.date}
                                  </span>
                                  <span className="text-[10px] text-zinc-400 capitalize font-medium hidden sm:inline">
                                    • {getPlatformLabel(item.platform)}
                                  </span>
                                </div>
                              </div>
                            </div>
                            <div className="flex items-center gap-2.5 shrink-0">
                              {getStatusBadge(item.status)}
                              <ChevronRight size={14} className="text-zinc-400 group-hover:text-indigo-600 transition group-hover:translate-x-0.5" />
                            </div>
                          </button>
                        ))
                      )
                    ) : (
                      scheduledItemsList.length === 0 ? (
                        <div className="text-center py-10 px-4 bg-zinc-50 border border-dashed border-zinc-200 rounded-2xl">
                          <Clock size={32} className="mx-auto text-zinc-300 mb-2.5" />
                          <p className="text-xs font-bold text-zinc-700">No hay contenido programado</p>
                          <p className="text-[10.5px] text-zinc-450 mt-1 max-w-sm mx-auto leading-relaxed">Arrastra borradores al calendario o pulsa sobre un slot libre para programar publicaciones.</p>
                        </div>
                      ) : (
                        scheduledItemsList.map((item) => (
                          <button
                            key={item.id}
                            onClick={() => executeItemEdit(item)}
                            className="w-full p-4 bg-white border border-zinc-150 hover:border-sky-400 hover:bg-sky-50/10 rounded-2xl flex items-center justify-between text-left transition duration-150 group cursor-pointer"
                          >
                            <div className="flex items-center gap-3.5 min-w-0 pr-2">
                              <div className="p-2 rounded-xl bg-zinc-100 group-hover:bg-sky-50 shrink-0 transition">
                                {getPlatformIcon(item.platform, 18)}
                              </div>
                              <div className="min-w-0">
                                <h4 className="text-xs font-bold font-sans text-zinc-900 group-hover:text-sky-900 truncate">
                                  {item.title || "Sin título definido"}
                                </h4>
                                <div className="flex items-center gap-2 mt-1.5">
                                  <span className="text-[10px] font-mono text-zinc-450 font-bold bg-zinc-50 px-1.5 py-0.5 rounded border border-zinc-100">
                                    🗓️ {item.date}
                                  </span>
                                  <span className="text-[10px] text-zinc-402 uppercase font-mono font-bold text-sky-600 bg-sky-50 px-1.5 py-0.5 rounded border border-sky-100">
                                    {item.status}
                                  </span>
                                </div>
                              </div>
                            </div>
                            <div className="flex items-center gap-2.5 shrink-0">
                              <span className="text-[10px] font-semibold text-zinc-400">Ver Detalles</span>
                              <ChevronRight size={14} className="text-zinc-400 group-hover:text-sky-600 transition group-hover:translate-x-0.5" />
                            </div>
                          </button>
                        ))
                      )
                    )}
                  </div>
                </>
              )}

              {/* SECTION TYPE: IDEAS BANCO (LIST IDEAS EXCLUSIVELY + QUICK CREATION TOOL) */}
              {activeModal === "idea" && (
                <>
                  {/* Search and action bar for Ideas */}
                  <div className="flex flex-col sm:flex-row gap-3 items-center">
                    <div className="relative w-full flex-grow">
                      <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-400" />
                      <input
                        type="text"
                        placeholder="Buscar ideas en el banco..."
                        value={modalSearchQuery}
                        onChange={(e) => setModalSearchQuery(e.target.value)}
                        className="w-full pl-10 pr-4 py-2.5 bg-zinc-50 rounded-xl border border-zinc-200 text-xs focus:ring-1 focus:ring-indigo-500 focus:outline-none focus:bg-white transition"
                      />
                    </div>

                    <button
                      onClick={executeAddNewIdea}
                      className="px-4.5 py-2.5 bg-indigo-650 hover:bg-indigo-700 text-white font-bold text-xs rounded-xl flex items-center gap-1.5 transition cursor-pointer shrink-0 shadow-xs"
                    >
                      <Plus size={14} />
                      Nueva Idea
                    </button>
                  </div>

                  {/* Idea list container */}
                  <div className="flex flex-col gap-2.5">
                    {ideaItems.length === 0 ? (
                      <div className="text-center py-10 px-4 bg-zinc-50 border border-dashed border-zinc-200 rounded-2xl">
                        <Sparkles size={32} className="mx-auto text-zinc-300 mb-2.5" />
                        <p className="text-xs font-bold text-zinc-700">El banco de ideas está vacío</p>
                        <p className="text-[10.5px] text-zinc-450 mt-1 max-w-sm mx-auto leading-relaxed">
                          ¡Comienza a vaciar ideas! Agrega títulos preliminares o conceptos rápidos y deja que la Inteligencia Artificial redacte copias profesionales.
                        </p>
                        <button
                          onClick={executeAddNewIdea}
                          className="mt-4 px-3.5 py-1.5 bg-white border border-zinc-205 text-zinc-700 hover:bg-zinc-50 text-[11px] font-bold rounded-lg transition inline-flex items-center gap-1 justify-center shadow-xs cursor-pointer"
                        >
                          <Plus size={12} />
                          Nueva Idea
                        </button>
                      </div>
                    ) : (
                      ideaItems.map((item) => (
                        <button
                          key={item.id}
                          onClick={() => executeItemEdit(item)}
                          className="w-full p-4 bg-white border border-zinc-150 hover:border-amber-400 hover:bg-amber-50/10 rounded-2xl flex items-center justify-between text-left transition duration-150 group cursor-pointer"
                        >
                          <div className="flex items-start gap-3 min-w-0 pr-2">
                            <div className="p-2 rounded-xl bg-amber-50 shrink-0 mt-0.5">
                              {getPlatformIcon(item.platform, 16)}
                            </div>
                            <div className="min-w-0">
                              <h4 className="text-xs font-bold font-sans text-zinc-900 group-hover:text-amber-900 truncate">
                                {item.title || "Idea preliminar"}
                              </h4>
                              {item.idea && (
                                <p className="text-[11px] text-zinc-450 line-clamp-1 mt-0.5 leading-normal">
                                  {item.idea}
                                </p>
                              )}
                              <div className="flex items-center gap-2 mt-2">
                                <span className="text-[9.5px] font-mono text-amber-700 font-bold bg-amber-50 px-1 py-0.2 rounded border border-amber-250">
                                  💡 Idea
                                </span>
                                <span className="text-[10px] text-zinc-400 uppercase font-mono font-bold">
                                  {getPlatformLabel(item.platform)}
                                </span>
                              </div>
                            </div>
                          </div>
                          <div className="flex items-center gap-1 shrink-0 font-bold text-amber-700 text-[10px] font-mono">
                            <span>Escribir</span>
                            <ArrowRight size={12} className="transform group-hover:translate-x-1 transition-transform" />
                          </div>
                        </button>
                      ))
                    )}
                  </div>
                </>
              )}

              {/* SECTION TYPE: CONSISTENCIA (DAY BY DAY MATRIX OF NEXT 7 DAYS) */}
              {activeModal === "consistency" && (
                <div className="flex flex-col gap-4">
                  
                  {/* Explanatory summary card */}
                  <div className="bg-zinc-50 p-4.5 rounded-2xl border border-zinc-150 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="max-w-md">
                      <p className="font-bold text-zinc-800 flex items-center gap-1.5">
                        <TrendingUp size={14} className="text-indigo-600" />
                        Escala de Frecuencia Proyectada: {consistencyRating}/7 días
                      </p>
                      <p className="text-[11px] text-zinc-550 mt-1 leading-normal font-med">
                        {consistencyRating <= 2 && "🔴 Eres en gran medida intermitente. Añade posts en los slots vacíos para crear un fuerte impacto SEO y engagement."}
                        {(consistencyRating >= 3 && consistencyRating <= 5) && "🟡 ¡Frecuencia saludable! Estás a sólo unos posts de alcanzar cobertura total."}
                        {consistencyRating >= 6 && "🟢 ¡Ritmo espectacular! Tu marca está asegurando una presencia óptima en redes sociales."}
                      </p>
                    </div>

                    <div className="shrink-0 flex items-center gap-1 bg-white px-3 py-1.5 rounded-xl border border-zinc-200">
                      <Flame size={14} className="text-amber-500" />
                      <span className="text-[11px] font-mono font-extrabold text-zinc-800">
                        {Math.round((consistencyRating / 7) * 100)}% Consistente
                      </span>
                    </div>
                  </div>

                  {/* Day by Day schedule visual matrix */}
                  <div className="flex flex-col gap-2.5">
                    {consistencyDays.map((day) => (
                      <div
                        key={day.dateStr}
                        className={`p-4 rounded-2xl border transition flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                          day.hasPost 
                            ? "border-emerald-200 bg-emerald-50/20" 
                            : "border-dashed border-zinc-200 bg-zinc-50/40 hover:bg-zinc-50"
                        }`}
                      >
                        {/* Day indicator left */}
                        <div className="flex items-center gap-3">
                          <div className={`h-11 w-11 rounded-xl flex flex-col items-center justify-center border font-sans select-none shrink-0 ${
                            day.hasPost 
                              ? "bg-emerald-600 text-white border-transparent" 
                              : "bg-white text-zinc-700 border-zinc-200 shadow-3xs"
                          }`}>
                            <span className="text-[10px] font-bold block uppercase leading-none mt-0.5">{day.monthName}</span>
                            <span className="text-sm font-extrabold leading-none mt-0.5">{day.dayNumeric}</span>
                          </div>
                          <div>
                            <span className="text-[10px] block font-mono font-bold text-zinc-450 uppercase tracking-widest">{day.dayName}</span>
                            
                            {day.hasPost ? (
                              <div className="flex flex-col gap-1 mt-1">
                                {day.posts.map((post) => (
                                  <button
                                    key={post.id}
                                    onClick={() => executeItemEdit(post)}
                                    className="text-left text-xs font-bold text-[#14532d] hover:underline flex items-center gap-1.5 focus:outline-none"
                                  >
                                    {getPlatformIcon(post.platform, 13)}
                                    <span className="truncate max-w-[280px]">{post.title || "Publicación sin título"}</span>
                                  </button>
                                ))}
                              </div>
                            ) : (
                              <span className="text-[11px] font-medium text-zinc-500 block mt-0.5">⚠️ Vacío - Sin contenido programado</span>
                            )}
                          </div>
                        </div>

                        {/* Actions right */}
                        <div className="shrink-0 flex items-center self-end sm:self-auto">
                          {day.hasPost ? (
                            <span className="text-[10px] font-extrabold uppercase font-mono px-2.5 py-1 bg-emerald-100 text-emerald-800 rounded-lg">
                              ⚡ ¡Activo!
                            </span>
                          ) : (
                            <button
                              onClick={() => executeQuickAdd(day.dateStr)}
                              className="px-3 py-1 bg-zinc-900 hover:bg-zinc-800 text-white font-extrabold text-[10px] font-mono uppercase tracking-wide rounded-lg flex items-center gap-1 cursor-pointer transition shadow-3xs"
                            >
                              <Plus size={11} />
                              Programar
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>

                </div>
              )}

            </div>

            {/* Footer with branding */}
            <div className="px-6 py-4.5 border-t border-zinc-100 bg-zinc-50/50 flex items-center justify-between text-[11px] font-bold font-mono text-zinc-400">
              <span className="flex items-center gap-1 tracking-wider uppercase">
                <MousePointerClick size={12} className="text-zinc-400" />
                Haz clic en cualquier item para editarlo
              </span>
              <span>CreadorPro AI</span>
            </div>

          </div>
        </div>
      )}

    </div>
  );
}

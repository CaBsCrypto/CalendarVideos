import React, { useState, useEffect } from "react";
import { ContentItem, Platform, MediaAsset, Status, ContentChannel, AppNotification } from "./types";
import { defaultContentItems } from "./data";
import DashboardStats from "./components/DashboardStats";
import ContentCalendar from "./components/ContentCalendar";
import ContentCreator from "./components/ContentCreator";
import MediaGallery from "./components/MediaGallery";
import ContentKanban from "./components/ContentKanban";
import ContentTodoList from "./components/ContentTodoList";
import FormulasGuideModal from "./components/FormulasGuideModal";
import AIMultimediaStudio from "./components/AIMultimediaStudio";
import SocialConnections from "./components/SocialConnections";
import { 
  Sparkles, 
  Layers, 
  Plus, 
  HelpCircle,
  CalendarDays,
  FileCode,
  CheckCircle,
  Github,
  BookOpen,
  Image as ImageIcon,
  Users as UsersIcon,
  LogOut,
  LogIn,
  Trash2,
  UserCheck,
  ListTodo,
  Bell,
  BellOff,
  Share2
} from "lucide-react";

import { db, auth, OperationType, handleFirestoreError } from "./firebase";
import { onAuthStateChanged, signInWithPopup, GoogleAuthProvider, signOut, User } from "firebase/auth";
import { collection, doc, setDoc, query, where, onSnapshot, deleteDoc } from "firebase/firestore";

const defaultTeamMembers = [
  "Sofi (Copywriter)",
  "Alex (Designer)",
  "Martín (Video Editor)",
  "Lucía (Social Lead)",
  "Edu (Growth Marketing)"
];

export default function App() {
  // Load initially planned content from localStorage or fallback to defaults
  const [items, setItems] = useState<ContentItem[]>(() => {
    const saved = localStorage.getItem("planner_content_items");
    if (saved) {
      try {
        const parsed = JSON.parse(saved) as ContentItem[];
        return parsed.sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
      } catch (e) {
        console.error("Error reading saved content items, resorting to defaults:", e);
      }
    }
    return defaultContentItems;
  });

  // Dynamic state for team members
  const [teamMembers, setTeamMembers] = useState<string[]>(() => {
    const saved = localStorage.getItem("planner_team_members");
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {}
    }
    return defaultTeamMembers;
  });

  // Save teammate list to local state
  useEffect(() => {
    localStorage.setItem("planner_team_members", JSON.stringify(teamMembers));
  }, [teamMembers]);

  // Authenticated user state
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);

  // Clean objects to prevent Firestore crash from undefined values
  const cleanDoc = (obj: any): any => {
    const newObj = { ...obj };
    Object.keys(newObj).forEach((key) => {
      if (newObj[key] === undefined) {
        delete newObj[key];
      } else if (newObj[key] !== null && typeof newObj[key] === "object") {
        newObj[key] = cleanDoc(newObj[key]);
      }
    });
    return newObj;
  };

  // Connect & Auth Listeners
  useEffect(() => {
    // Connection test as required by SKILL.md
    const testConnection = async () => {
      try {
        const { getDocFromServer, doc } = await import("firebase/firestore");
        await getDocFromServer(doc(db, "test", "connection"));
      } catch (error) {
        if (error instanceof Error && error.message.includes("offline")) {
          console.warn("Client currently offline");
        }
      }
    };
    testConnection();

    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setCurrentUser(user);
      setAuthLoading(false);
    });

    return () => unsubscribe();
  }, []);

  // Firebase Real-time Firestore synchronizer
  useEffect(() => {
    if (!currentUser) return;

    // Sincronizar items de contenido
    const qItems = query(collection(db, "contentItems"), where("userId", "==", currentUser.uid));
    const unsubscribeItems = onSnapshot(qItems, (snapshot) => {
      const fbItems: ContentItem[] = [];
      snapshot.forEach((doc) => {
        fbItems.push(doc.data() as ContentItem);
      });
      
      // If user logs in and Firestore has NO items, we sync local items to cloud
      if (fbItems.length === 0 && items.length > 0) {
        setToast({
          message: "☁️ Sincronizando tus publicaciones locales en la base de datos de tu cuenta...",
          type: "info"
        });
        items.forEach((item) => {
          const itemDoc = doc(db, "contentItems", item.id);
          const clonedItem = { ...item, userId: currentUser.uid };
          setDoc(itemDoc, cleanDoc(clonedItem)).catch(console.error);
        });
      } else if (fbItems.length > 0) {
        setItems(fbItems.sort((a, b) => (a.order ?? 0) - (b.order ?? 0)));
      }
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, "contentItems");
    });

    // Sincronizar imágenes generadas (Media Assets)
    const qAssets = query(collection(db, "mediaAssets"), where("userId", "==", currentUser.uid));
    const unsubscribeAssets = onSnapshot(qAssets, (snapshot) => {
      const fbAssets: MediaAsset[] = [];
      snapshot.forEach((doc) => {
        fbAssets.push(doc.data() as MediaAsset);
      });

      if (fbAssets.length === 0 && mediaAssets.length > 0) {
        mediaAssets.forEach((asset) => {
          const assetDoc = doc(db, "mediaAssets", asset.id);
          const clonedAsset = { ...asset, userId: currentUser.uid };
          setDoc(assetDoc, cleanDoc(clonedAsset)).catch(console.error);
        });
      } else if (fbAssets.length > 0) {
        setMediaAssets(fbAssets);
      }
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, "mediaAssets");
    });

    // Sincronizar colaboradores del equipo de trabajo
    const qTeams = query(collection(db, "teamMembers"), where("userId", "==", currentUser.uid));
    const unsubscribeTeams = onSnapshot(qTeams, (snapshot) => {
      const fbTeams: string[] = [];
      snapshot.forEach((doc) => {
        const data = doc.data();
        if (data && data.name) {
          fbTeams.push(data.name);
        }
      });
      if (fbTeams.length > 0) {
        setTeamMembers(fbTeams);
      } else if (teamMembers.length > 0) {
        teamMembers.forEach((member) => {
          const mId = `member-${member.replace(/[^a-zA-Z0-9]/g, "-")}`;
          setDoc(doc(db, "teamMembers", mId), { name: member, userId: currentUser.uid }).catch(console.error);
        });
      }
    });

    // Sincronizar canales de contenido personalizados (Content Channels)
    const qChannels = query(collection(db, "contentChannels"), where("userId", "==", currentUser.uid));
    const unsubscribeChannels = onSnapshot(qChannels, (snapshot) => {
      const fbChannels: ContentChannel[] = [];
      snapshot.forEach((doc) => {
        fbChannels.push(doc.data() as ContentChannel);
      });
      if (fbChannels.length > 0) {
        setChannels(fbChannels);
      } else if (channels.length > 0) {
        channels.forEach((chan) => {
          const chanDoc = doc(db, "contentChannels", chan.id);
          const clonedChan = { ...chan, userId: currentUser.uid };
          setDoc(chanDoc, clonedChan).catch(console.error);
        });
      }
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, "contentChannels");
    });

    return () => {
      unsubscribeItems();
      unsubscribeAssets();
      unsubscribeTeams();
      unsubscribeChannels();
    };
  }, [currentUser]);

  // Today is calculated dynamically based on local user / system date
  const getTodayDateString = () => {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
  };

  const [selectedDate, setSelectedDate] = useState<string>(getTodayDateString());
  const [activeItem, setActiveItem] = useState<ContentItem | null>(null);
  const [platformFilter, setPlatformFilter] = useState<string | null>(null);
  const [selectedFilterTags, setSelectedFilterTags] = useState<string[]>([]);
  const [isTagsDropdownOpen, setIsTagsDropdownOpen] = useState(false);
  const [isCreatorModalOpen, setIsCreatorModalOpen] = useState(false);
  const [isDayDetailsModalOpen, setIsDayDetailsModalOpen] = useState(false);
  const [isFormulasGuideOpen, setIsFormulasGuideOpen] = useState(false);
  const [isStatsPopupOpen, setIsStatsPopupOpen] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: "info" | "success" } | null>(null);

  // Global Notification state
  const [notifications, setNotifications] = useState<AppNotification[]>(() => {
    const saved = localStorage.getItem("planner_notifications");
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        console.error("Error reading saved planner notifications:", e);
      }
    }
    return [];
  });
  
  const [isNotifDropdownOpen, setIsNotifDropdownOpen] = useState(false);

  // Sync to localStorage
  useEffect(() => {
    localStorage.setItem("planner_notifications", JSON.stringify(notifications));
  }, [notifications]);

  const addNotification = (title: string, message: string, type: "warning" | "info" | "success" | "danger", itemId?: string) => {
    const timestamp = new Date().toLocaleString("es-ES", {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit"
    });
    
    // Check if duplicate notification already exists to prevent duplication
    const saved = localStorage.getItem("planner_notifications");
    const currentNotifs: AppNotification[] = saved ? JSON.parse(saved) : [];
    const exists = currentNotifs.some(n => n.title === title && n.message === message && n.itemId === itemId);
    if (exists) return; // Already exists
    
    const newNotif: AppNotification = {
      id: `notif-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      title,
      message,
      type,
      createdAt: timestamp,
      read: false,
      itemId
    };
    
    setNotifications(prev => {
      const updated = [newNotif, ...prev].slice(0, 50);
      return updated;
    });

    setToast({
      message: `🔔 NOTIFICACIÓN: ${title} - ${message}`,
      type: "info"
    });
  };

  const markAsRead = (id: string) => {
    setNotifications(prev => prev.map(n => n.id === id ? { ...n, read: true } : n));
  };

  const markAllAsRead = () => {
    setNotifications(prev => prev.map(n => ({ ...n, read: true })));
  };

  const clearNotification = (id: string) => {
    setNotifications(prev => prev.filter(n => n.id !== id));
  };

  const clearAllNotifications = () => {
    setNotifications([]);
  };

  // Check for upcoming close scheduled items and items in 'needs_review' status
  useEffect(() => {
    if (items.length === 0) return;
    const todayStr = getTodayDateString();
    
    items.forEach(item => {
      // 1. Scheduled near publication checks
      if (item.status === "scheduled" && item.date) {
        const itemDateStr = item.date;
        const itemDate = new Date(itemDateStr);
        const todayDate = new Date(todayStr);
        const diffTime = itemDate.getTime() - todayDate.getTime();
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
        
        if (diffDays === 0) {
          addNotification(
            "📅 Publicación Hoy", 
            `"${item.title || 'Sin Título'}" está agendado para publicar hoy.`, 
            "warning", 
            item.id
          );
        } else if (diffDays === 1) {
          addNotification(
            "📅 Publicación Mañana", 
            `"${item.title || 'Sin Título'}" se publica mañana. ¡Revisa que esté listo!`, 
            "info", 
            item.id
          );
        } else if (diffDays < 0 && diffDays >= -2) {
          addNotification(
            "⚠️ Publicación Atrasada", 
            `"${item.title || 'Sin Título'}" pasó su fecha programada (${item.date}).`, 
            "danger", 
            item.id
          );
        }
      }
      
      // 2. Needs Review checks
      if (item.status === "needs_review") {
        addNotification(
          "⚠️ Necesita Revisión", 
          `El contenido titulado "${item.title || 'Sin Título'}" requiere revisión inmediata.`, 
          "danger", 
          item.id
        );
      }
    });
  }, [items]);

  // Auto-hide toast after 4 seconds
  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => {
        setToast(null);
      }, 4000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  // List of content channels/workspaces/brands
  const [channels, setChannels] = useState<ContentChannel[]>(() => {
    const saved = localStorage.getItem("planner_content_channels");
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        console.error("Error reading saved channels:", e);
      }
    }
    return [
      { id: "canal-personal", name: "✨ Marca Personal", color: "indigo", description: "Contenido para mi perfil profesional" },
      { id: "canal-tech", name: "💻 Canal de Tecnología", color: "sky", description: "Tutoriales y novedades de ingeniería" },
      { id: "canal-cocina", name: "🍳 Recetas & Cocina", color: "amber", description: "Platos fáciles e ideas gastronómicas" }
    ];
  });

  const [activeChannelId, setActiveChannelId] = useState<string>("All"); // "All" means show everything!

  useEffect(() => {
    localStorage.setItem("planner_content_channels", JSON.stringify(channels));
  }, [channels]);

  // Active Main Panel View (Calendar vs Kanban vs Media Gallery vs Todo List)
  const [activeMainView, setActiveMainView] = useState<"calendar" | "gallery" | "kanban" | "todo" | "studio" | "connections">("calendar");

  // Local media library state
  const [mediaAssets, setMediaAssets] = useState<MediaAsset[]>(() => {
    const saved = localStorage.getItem("planner_media_assets");
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        console.error("Error reading saved media assets, resorting to defaults:", e);
      }
    }
    return [
      {
        id: "asset-1",
        url: "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=600&q=80",
        prompt: "A sleek workspace background with code editor on a monitor compiling glowing node structures, futuristic warm lighting, 1K resolution",
        createdAt: "2026-05-21",
        associatedPostId: "default-1",
        associatedPostTitle: "10 Cursos Gratuitos para Programadores en 2026"
      },
      {
        id: "asset-2",
        url: "https://images.unsplash.com/photo-1544383835-bda2bc66a55d?auto=format&fit=crop&w=600&q=80",
        prompt: "Conceptual art showing high speed golden clock hands transforming into code lines, professional minimalist aesthetic, light theme 1K",
        createdAt: "2026-05-19",
        associatedPostId: "default-2",
        associatedPostTitle: "Mi camino hacia una productividad 10x"
      },
      {
        id: "asset-3",
        url: "https://images.unsplash.com/photo-1555066931-4365d14bab8c?auto=format&fit=crop&w=600&q=80",
        prompt: "Neon glowing keyboard with high energy light particle trails, VS Code futuristic holographic elements, 9:16 vertical ratio",
        createdAt: "2026-05-22",
        associatedPostId: "default-3",
        associatedPostTitle: "Idea: 10 Trucos ocultos de Visual Studio Code"
      },
      {
        id: "asset-4",
        url: "https://images.unsplash.com/photo-1451187580459-43490279c0fa?auto=format&fit=crop&w=600&q=80",
        prompt: "Digital diagram of decoupled software architecture connecting neon boxes through high speed data fiber optics stream, clean server rendering 1K",
        createdAt: "2026-05-25",
        associatedPostId: "default-4",
        associatedPostTitle: "Arquitectura de Software Decoplada con Mensajería"
      }
    ];
  });

  // Sync state to localStorage on any state modification
  useEffect(() => {
    localStorage.setItem("planner_content_items", JSON.stringify(items));
  }, [items]);

  useEffect(() => {
    localStorage.setItem("planner_media_assets", JSON.stringify(mediaAssets));
  }, [mediaAssets]);

  const [newChannelName, setNewChannelName] = useState("");
  const [newChannelColor, setNewChannelColor] = useState("indigo");
  const [newChannelDesc, setNewChannelDesc] = useState("");
  const [isChannelManagerOpen, setIsChannelManagerOpen] = useState(false);

  // AI Recommendations Hub States
  const [isRecommendationsOpen, setIsRecommendationsOpen] = useState(false);
  const [recommendationsItems, setRecommendationsItems] = useState<any[]>([]);
  const [recCategory, setRecCategory] = useState<string>("Tecnología e IA");
  const [brandContext, setBrandContext] = useState<string>(() => {
    return localStorage.getItem("planner_brand_context") || "";
  });
  const [isRecsLoading, setIsRecsLoading] = useState<boolean>(false);
  const [trendingSourceContext, setTrendingSourceContext] = useState<string>("");

  useEffect(() => {
    localStorage.setItem("planner_brand_context", brandContext);
  }, [brandContext]);

  const handleFetchRecommendations = async () => {
    setIsRecsLoading(true);
    setRecommendationsItems([]);
    setTrendingSourceContext("");
    try {
      const response = await fetch("/api/recommendations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          category: recCategory,
          brandContext: brandContext,
          currentItems: items
        })
      });
      const data = await response.json();
      setRecommendationsItems(data.recommendations || []);
      setTrendingSourceContext(data.trendingSourceContext || "");
      setToast({
        message: "🔮 ¡Recomendaciones estratégicas generadas con éxito basadas en tendencias reales y tu marca!",
        type: "success"
      });
    } catch (err) {
      console.error(err);
      setToast({
        message: "⚠️ Error al conectar con el servicio de ideas de IA. Cargando sugerencias locales resilientes.",
        type: "info"
      });
    } finally {
      setIsRecsLoading(false);
    }
  };

  const handleCreateChannel = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newChannelName.trim()) return;

    const newChanId = `canal-${Date.now()}`;
    const newChan: ContentChannel = {
      id: newChanId,
      name: newChannelName.trim(),
      color: newChannelColor,
      description: newChannelDesc.trim() || undefined
    };

    if (currentUser) {
      newChan.userId = currentUser.uid;
      setDoc(doc(db, "contentChannels", newChanId), cleanDoc(newChan)).catch(console.error);
    }

    setChannels([...channels, newChan]);
    setNewChannelName("");
    setNewChannelDesc("");
    setToast({
      message: `🎉 ¡Canal "${newChan.name}" registrado correctamente!`,
      type: "success"
    });
  };

  const handleCreateChannelQuick = (newChan: ContentChannel) => {
    if (currentUser) {
      newChan.userId = currentUser.uid;
      setDoc(doc(db, "contentChannels", newChan.id), cleanDoc(newChan)).catch(console.error);
    }

    setChannels([...channels, newChan]);
    setToast({
      message: `🎉 ¡Canal "${newChan.name}" registrado correctamente!`,
      type: "success"
    });
  };

  const handleUpdateChannel = (updatedChan: ContentChannel) => {
    if (currentUser) {
      setDoc(doc(db, "contentChannels", updatedChan.id), cleanDoc({ ...updatedChan, userId: currentUser.uid })).catch(console.error);
    }
    setChannels(prev => prev.map(c => c.id === updatedChan.id ? updatedChan : c));
    setToast({
      message: `✏️ Canal "${updatedChan.name}" actualizado con éxito.`,
      type: "success"
    });
  };

  const handleDeleteChannel = (chanId: string, name: string) => {
    if (channels.length <= 1) {
      alert("Debes mantener al menos 1 canal disponible para clasificar tus contenidos.");
      return;
    }

    if (currentUser) {
      deleteDoc(doc(db, "contentChannels", chanId)).catch(console.error);
    }

    // Un-assign posts from this channel
    const updatedItems = items.map(item => {
      if (item.channelId === chanId) {
        const itemDoc = currentUser ? doc(db, "contentItems", item.id) : null;
        const updated = { ...item, channelId: undefined };
        if (itemDoc && currentUser) {
          setDoc(itemDoc, cleanDoc({ ...updated, userId: currentUser.uid })).catch(console.error);
        }
        return updated;
      }
      return item;
    });
    setItems(updatedItems);

    setChannels(channels.filter(c => c.id !== chanId));
    if (activeChannelId === chanId) {
      setActiveChannelId("All");
    }

    setToast({
      message: `🗑️ Canal "${name}" eliminado. Los contenidos asociados han pasado a la categoría General.`,
      type: "info"
    });
  };

  // Handle Save (either create a replacement or edit an existing scheduled item)
  const handleSaveItem = (updatedItem: ContentItem) => {
    if (currentUser) {
      const docRef = doc(db, "contentItems", updatedItem.id);
      const itemToSave = {
        ...updatedItem,
        userId: currentUser.uid,
        createdAt: updatedItem.date // fallback
      };
      setDoc(docRef, cleanDoc(itemToSave))
        .then(() => {
          // Sync backup version automatically
          try {
            const versionId = `ver-${Date.now()}`;
            const versionDocRef = doc(db, "contentItems", updatedItem.id, "versions", versionId);
            const savedAtStr = new Date().toISOString().replace("T", " ").substring(0, 16);
            const autoVersion = {
              id: versionId,
              itemId: updatedItem.id,
              userId: currentUser.uid,
              title: updatedItem.title || "",
              idea: updatedItem.idea || "",
              body: updatedItem.body || "",
              platform: updatedItem.platform,
              format: updatedItem.format,
              tone: updatedItem.tone || "",
              tips: updatedItem.tips || [],
              titleOptions: updatedItem.titleOptions || [],
              savedAt: savedAtStr,
              versionLabel: `Autoguardado: ${new Date().toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })}`
            };
            setDoc(versionDocRef, cleanDoc(autoVersion)).catch(console.error);
          } catch (verErr) {
            console.error("Error creating auto backup version:", verErr);
          }
          setToast({ message: "💾 Cambios guardados con éxito en la nube.", type: "success" });
        })
        .catch(err => handleFirestoreError(err, OperationType.WRITE, `contentItems/${updatedItem.id}`));
    } else {
      setItems((prev) => {
        const exists = prev.some((i) => i.id === updatedItem.id);
        if (exists) {
          return prev.map((i) => (i.id === updatedItem.id ? updatedItem : i));
        } else {
          return [...prev, updatedItem];
        }
      });
      setToast({ message: "💾 Cambios guardados localmente.", type: "success" });
    }
    // Update currently loaded item in creator so fields don't reset
    setActiveItem(updatedItem);
  };

  // Handle manual list reordering for priority / status changes
  const handleReorderItems = (reorderedItems: ContentItem[]) => {
    setItems(reorderedItems);

    if (currentUser) {
      // Sync only the items whose order or status has changed to Firestore to prevent high DB traffic
      reorderedItems.forEach((item) => {
        const originalItem = items.find(i => i.id === item.id);
        if (!originalItem || originalItem.order !== item.order || originalItem.status !== item.status) {
          const docRef = doc(db, "contentItems", item.id);
          setDoc(docRef, cleanDoc({ ...item, userId: currentUser.uid })).catch(console.error);
        }
      });
    }
  };

  // Handle status transitions (for kanban board clicks & status shifts)
  const handleStatusChange = (itemId: string, newStatus: Status) => {
    if (currentUser) {
      const docRef = doc(db, "contentItems", itemId);
      const item = items.find(i => i.id === itemId);
      if (item) {
        const updatedItem = { ...item, status: newStatus };
        setDoc(docRef, cleanDoc(updatedItem))
          .catch(err => handleFirestoreError(err, OperationType.UPDATE, `contentItems/${itemId}`));
      }
    } else {
      setItems((prev) =>
        prev.map((item) => {
          if (item.id === itemId) {
            return { ...item, status: newStatus };
          }
          return item;
        })
      );
    }
    
    // Maintain active creator selection focus synched
    setActiveItem((current) => {
      if (current && current.id === itemId) {
        return { ...current, status: newStatus };
      }
      return current;
    });
  };

  const handleAddMultipleItems = (newItems: ContentItem[]) => {
    if (currentUser) {
      newItems.forEach((item) => {
        const docRef = doc(db, "contentItems", item.id);
        const itemToSave = {
          ...item,
          userId: currentUser.uid,
          createdAt: item.date
        };
        setDoc(docRef, cleanDoc(itemToSave)).catch((err) =>
          handleFirestoreError(err, OperationType.WRITE, `contentItems/${item.id}`)
        );
      });
      setToast({ message: `☁️ Campaña de ${newItems.length} publicaciones sincronizada en la nube con éxito.`, type: "success" });
    } else {
      setItems((prev) => [...prev, ...newItems]);
      setToast({ message: `💾 Campaña de ${newItems.length} publicaciones guardada localmente con éxito.`, type: "success" });
    }
  };

  // Handle deletion of scheduled items
  const handleDeleteItem = (id: string) => {
    if (window.confirm("¿Estás seguro de que quieres eliminar esta planificación?")) {
      if (currentUser) {
        deleteDoc(doc(db, "contentItems", id))
          .then(() => {
            setActiveItem(null);
            setToast({
              message: "🗑️ Publicación eliminada de la agenda en la nube.",
              type: "info"
            });
          })
          .catch(err => handleFirestoreError(err, OperationType.DELETE, `contentItems/${id}`));
      } else {
        setItems((prev) => prev.filter((i) => i.id !== id));
        setActiveItem(null);
        setToast({
          message: "🗑️ Publicación eliminada de la agenda.",
          type: "info"
        });
      }
    }
  };

  // Quick creating action from blank calendar cell clicked
  const handleQuickAdd = (date: string) => {
    setSelectedDate(date);
    setActiveItem(null); // Triggers empty form in creator for selected date
    setIsCreatorModalOpen(true);
    
    setToast({
      message: `✨ Ventana de planificación abierta para el ${date}.`,
      type: "success"
    });
  };

  const handleEditItem = (item: ContentItem) => {
    setSelectedDate(item.date);
    setActiveItem(item);
    setIsCreatorModalOpen(true);
    
    setToast({
      message: `📝 Cargando detalles de "${item.title || "Sin Título"}" para edición inmediata.`,
      type: "info"
    });
  };

  // Media Gallery operations
  const handleAddAsset = (prompt: string, url: string) => {
    if (currentUser) {
      const assetId = `asset-${Date.now()}`;
      const newAsset = {
        id: assetId,
        url,
        prompt,
        createdAt: new Date().toISOString().split("T")[0],
        userId: currentUser.uid
      };
      setDoc(doc(db, "mediaAssets", assetId), cleanDoc(newAsset))
        .catch(err => handleFirestoreError(err, OperationType.WRITE, `mediaAssets/${assetId}`));
    } else {
      setMediaAssets((prev) => {
        if (prev.some((a) => a.url === url)) return prev;
        const newAsset: MediaAsset = {
          id: `asset-${Date.now()}`,
          url,
          prompt,
          createdAt: new Date().toISOString().split("T")[0]
        };
        return [newAsset, ...prev];
      });
    }
  };

  const handleDeleteAsset = (id: string) => {
    if (window.confirm("¿Seguro de que quieres eliminar esta imagen de tu galería?")) {
      if (currentUser) {
        deleteDoc(doc(db, "mediaAssets", id))
          .catch(err => handleFirestoreError(err, OperationType.DELETE, `mediaAssets/${id}`));
      } else {
        setMediaAssets((prev) => prev.filter((a) => a.id !== id));
      }
    }
  };

  const handleUseAssetInDraft = (asset: MediaAsset) => {
    let updatedOrNewItem: ContentItem;
    if (activeItem) {
      updatedOrNewItem = {
        ...activeItem,
        imageBytes: asset.url,
        imagePrompt: asset.prompt
      };
      handleSaveItem(updatedOrNewItem);
    } else {
      updatedOrNewItem = {
        id: `post-${Date.now()}`,
        title: `Nuevo Post inspirado en la Galería`,
        idea: `Idea creada desde imagen reutilizada`,
        platform: "linkedin",
        format: "post",
        tone: "Profesional / Analítico",
        framework: "Estructura AIDA",
        date: selectedDate,
        status: "drafted",
        body: `Post inspirado en la imagen: "${asset.prompt}"`,
        imagePrompt: asset.prompt,
        imageBytes: asset.url,
        tips: [
          "Modifica el contenido del borrador para adaptarlo a tu audiencia.",
          "Este post se ha creado usando una imagen reutilizada desde tu Galería de Medios."
        ],
        titleOptions: [
          "Nuevo contenido con imagen reutilizada",
          "Estrategia de marca con imágenes AI"
        ]
      };
      handleSaveItem(updatedOrNewItem);
    }
    
    // Select this item in focus and open the creator workspace popup
    setActiveItem(updatedOrNewItem);
    setIsCreatorModalOpen(true);
    setToast({
      message: "📸 ¡Imagen asignada! Hemos abierto el borrador para que verifiques los detalles.",
      type: "success"
    });
  };

  const handleAssignAssetToPost = (asset: MediaAsset, postId: string) => {
    const matchedPost = items.find((i) => i.id === postId);
    if (!matchedPost) return;

    if (currentUser) {
      const updatedPost = {
        ...matchedPost,
        imageBytes: asset.url,
        imagePrompt: asset.prompt
      };
      const updatedAsset = {
        ...asset,
        associatedPostId: postId,
        associatedPostTitle: matchedPost.title
      };
      Promise.all([
        setDoc(doc(db, "contentItems", postId), cleanDoc(updatedPost)),
        setDoc(doc(db, "mediaAssets", asset.id), cleanDoc(updatedAsset))
      ]).catch(err => handleFirestoreError(err, OperationType.WRITE, "contentItems/mediaAssets/assign"));
    } else {
      setItems((prev) => 
        prev.map((item) => {
          if (item.id === postId) {
            return {
              ...item,
              imageBytes: asset.url,
              imagePrompt: asset.prompt
            };
          }
          return item;
        })
      );

      setMediaAssets((prev) =>
        prev.map((a) => {
          if (a.id === asset.id) {
            return {
              ...a,
              associatedPostId: postId,
              associatedPostTitle: matchedPost.title
            };
          }
          return a;
        })
      );
    }
  };

  // Filter content items depending on platform pills, active channels, and tags
  const filteredItems = items.filter((i) => {
    const matchesPlatform = platformFilter ? i.platform === platformFilter : true;
    const matchesChannel = activeChannelId === "All" ? true : i.channelId === activeChannelId;
    const matchesTags = selectedFilterTags.length === 0
      ? true
      : (i.tags && selectedFilterTags.every(tag => i.tags?.includes(tag)));
    return matchesPlatform && matchesChannel && matchesTags;
  });

  // Find posts scheduled for currently selected date to view them below the calendar
  const selectedDatePosts = filteredItems.filter((i) => i.date === selectedDate);

  const getPlatformColors = (plat: string) => {
    switch (plat) {
      case "youtube": return "border-rose-500 bg-rose-50 text-rose-950";
      case "twitter": return "border-zinc-800 bg-zinc-50 text-zinc-950";
      case "linkedin": return "border-blue-600 bg-blue-50 text-blue-950";
      case "tiktok": return "border-pink-500 bg-pink-50 text-pink-950";
      case "blog": return "border-amber-500 bg-amber-50 text-amber-950";
      default: return "border-zinc-300 bg-zinc-50 text-zinc-950";
    }
  };

  return (
    <div id="root-container" className="min-h-screen bg-zinc-50 text-zinc-900 font-sans flex flex-col antialiased">
      
      {/* Visual Ambient Blur Accent Background */}
      <div className="absolute top-0 left-0 right-0 h-[400px] bg-gradient-to-b from-indigo-50/70 to-zinc-50/10 -z-10 pointer-events-none" />

      {/* Main Header Bar */}
      <header id="app-header" className="bg-white/80 backdrop-blur-md border-b border-zinc-150 sticky top-0 z-40 px-6 py-4">
        <div className="container mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 bg-indigo-600 rounded-2xl flex items-center justify-center text-white shadow-md shadow-indigo-600/20">
              <Sparkles size={20} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-lg font-black font-sans tracking-tight text-zinc-900">
                  CreadorPro <span className="text-indigo-600 font-medium">AI</span>
                </h1>
                <span className="text-[9px] bg-indigo-100 text-indigo-700 font-bold font-mono px-2 py-0.5 rounded-full uppercase tracking-wider">
                  Frameworks Activos
                </span>
              </div>
              <p className="text-[11px] text-zinc-500 leading-none mt-1">
                Estrategia, Calendario y Planificación de Contenidos Elite
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {/* Firebase Auth Account Information Panel */}
            {authLoading ? (
              <div className="text-zinc-400 text-[10px] animate-pulse flex items-center gap-1.5 font-mono font-bold bg-zinc-50 border border-zinc-200 py-1.5 px-3 rounded-xl select-none">
                <span className="h-2 w-2 rounded-full bg-zinc-300 animate-ping" />
                Cargando Nube...
              </div>
            ) : currentUser ? (
              <div className="flex items-center gap-2 bg-gradient-to-r from-indigo-50/40 to-indigo-100/20 border border-indigo-200 py-1 px-2.5 rounded-2xl shadow-xs shrink-0">
                {currentUser.photoURL ? (
                  <img
                    src={currentUser.photoURL}
                    alt={currentUser.displayName || "Usuario"}
                    referrerPolicy="no-referrer"
                    className="h-6 w-6 rounded-full border border-indigo-300 pointer-events-none shrink-0"
                  />
                ) : (
                  <div className="h-6 w-6 rounded-full bg-indigo-600 text-white flex items-center justify-center text-[9px] font-extrabold shadow-sm shrink-0 uppercase select-none font-mono">
                    {(currentUser.displayName || currentUser.email || "U").substring(0, 2)}
                  </div>
                )}
                <div className="hidden md:flex flex-col text-left">
                  <span className="text-[9.5px] font-extrabold text-indigo-950 leading-none">
                    {currentUser.displayName || currentUser.email?.split("@")[0] || "Miembro"}
                  </span>
                  <span className="text-[8px] font-bold text-emerald-600 font-mono leading-none mt-0.5 flex items-center gap-0.5">
                    <span className="h-1.5 w-1.5 bg-emerald-500 rounded-full animate-pulse" />
                    SINCRONIZADO
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    signOut(auth).then(() => {
                      setToast({
                        message: "🔒 Sesión cerrada. Se ha vuelto al modo de almacenamiento local.",
                        type: "info"
                      });
                    });
                  }}
                  className="ml-1 p-1 hover:bg-zinc-100 hover:text-red-600 rounded-lg text-zinc-500 transition cursor-pointer"
                  title="Cerrar Sesión"
                >
                  <LogOut size={12} />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => {
                  const provider = new GoogleAuthProvider();
                  signInWithPopup(auth, provider).catch((error) => {
                    console.error("Popup Login Error:", error);
                    // Standard fallback simulation login if browser iframe/popup blocks Google Popup
                    const fallbackEmail = window.prompt("Introduce un Nombre o Correo para simular sesión en la nube (Ideal para marcos con restricciones iframe):");
                    if (fallbackEmail && fallbackEmail.trim()) {
                      import("firebase/auth").then(({ signInAnonymously, updateProfile }) => {
                        signInAnonymously(auth).then((cred) => {
                          updateProfile(cred.user, { displayName: fallbackEmail.trim() }).then(() => {
                            setToast({
                              message: `✨ Sincronización en la nube simulada para: ${fallbackEmail}.`,
                              type: "success"
                            });
                          });
                        });
                      });
                    }
                  });
                }}
                className="bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold text-[11px] px-3.5 py-2 rounded-2xl flex items-center gap-1.5 cursor-pointer transition shadow-md shadow-indigo-600/10 hover:shadow-indigo-600/25 shrink-0"
                title="Iniciar sesión para acceder a la nube en tiempo real"
              >
                <LogIn size={12} />
                <span>Nube / Compartir PC-Móvil</span>
              </button>
            )}

            {/* NOTIFICATION BELL DROPDOWN */}
            <div className="relative">
              <button
                id="notif-bell-btn"
                type="button"
                onClick={() => setIsNotifDropdownOpen(!isNotifDropdownOpen)}
                className={`relative p-2.5 rounded-2xl border transition cursor-pointer flex items-center justify-center ${
                  isNotifDropdownOpen
                    ? "bg-indigo-50 border-indigo-200 text-indigo-600"
                    : "bg-white border-zinc-200 text-zinc-600 hover:bg-zinc-50 hover:border-zinc-300"
                }`}
                title="Centro de Alertas y Notificaciones"
              >
                <Bell size={16} />
                {notifications.some(n => !n.read) && (
                  <span className="absolute -top-1 -right-1 h-4 w-4 bg-rose-500 rounded-full text-[9px] text-white flex items-center justify-center font-black animate-pulse border border-white">
                    {notifications.filter(n => !n.read).length}
                  </span>
                )}
              </button>

              {isNotifDropdownOpen && (
                <div 
                  id="notif-dropdown-menu"
                  className="absolute right-0 mt-3.5 w-80 sm:w-96 bg-white border border-zinc-150 rounded-2xl shadow-xl z-55 flex flex-col overflow-hidden animate-in fade-in slide-in-from-top-2 duration-150"
                >
                  {/* Header */}
                  <div className="bg-zinc-50/80 px-4 py-3 border-b border-zinc-150 flex items-center justify-between">
                    <span className="font-sans font-bold text-xs text-zinc-800 flex items-center gap-1.5">
                      🔔 Alertas del Workspace
                      {notifications.some(n => !n.read) && (
                        <span className="bg-indigo-100 text-indigo-700 text-[10px] font-black px-1.5 py-0.5 rounded-full">
                          {notifications.filter(n => !n.read).length} nuevas
                        </span>
                      )}
                    </span>
                    <div className="flex items-center gap-1.5">
                      {notifications.length > 0 && (
                        <button
                          type="button"
                          onClick={() => {
                            markAllAsRead();
                            setToast({ message: "✓ Marcadas todas como leídas", type: "success" });
                          }}
                          className="text-[10px] text-indigo-600 hover:text-indigo-800 font-extrabold cursor-pointer"
                        >
                          Leer Todas
                        </button>
                      )}
                      {notifications.length > 0 && (
                        <span className="text-zinc-300 text-[10px] select-none">|</span>
                      )}
                      <button
                        type="button"
                        onClick={() => setIsNotifDropdownOpen(false)}
                        className="text-zinc-400 hover:text-zinc-650 font-bold text-xs cursor-pointer"
                      >
                        Cerrar
                      </button>
                    </div>
                  </div>

                  {/* Notification List Panel */}
                  <div className="max-h-80 overflow-y-auto divide-y divide-zinc-100 divide-dashed list-none p-0 m-0">
                    {notifications.length === 0 ? (
                      <div className="flex flex-col items-center justify-center py-8 px-4 text-center">
                        <div className="p-3 bg-zinc-50 rounded-full text-zinc-400 mb-2.5">
                          <BellOff size={18} />
                        </div>
                        <p className="font-semibold text-zinc-700 text-xs">Sin alertas por ahora</p>
                        <p className="text-[11px] text-zinc-400 mt-0.5 leading-normal">Te avisaremos sobre publicaciones programadas próximas o solicitudes de revisión.</p>
                      </div>
                    ) : (
                      notifications.map((notif) => (
                        <div
                          key={notif.id}
                          className={`p-3.5 flex flex-col gap-1 transition-colors relative border-l-2 text-left ${
                            notif.read 
                              ? "bg-white opacity-70 border-l-transparent" 
                              : notif.type === "danger" 
                                ? "bg-rose-50/20 border-rose-500" 
                                : notif.type === "warning" 
                                  ? "bg-amber-50/20 border-amber-500" 
                                  : "bg-indigo-50/20 border-indigo-500"
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <span className={`text-[9px] uppercase font-black tracking-wider font-mono rounded px-1.5 py-0.5 ${
                              notif.type === "danger" ? "bg-rose-100 text-rose-800" :
                              notif.type === "warning" ? "bg-amber-100 text-amber-800" :
                              notif.type === "success" ? "bg-emerald-100 text-emerald-800" :
                              "bg-indigo-55 bg-indigo-100 text-indigo-800"
                            }`}>
                              {notif.title}
                            </span>
                            <span className="text-[9px] font-mono text-zinc-400 select-none">
                              {notif.createdAt}
                            </span>
                          </div>
                          
                          <p className="text-zinc-700 text-[11px] leading-relaxed font-semibold">
                            {notif.message}
                          </p>

                          <div className="flex justify-between items-center mt-2 pt-1.5 border-t border-zinc-100/50">
                            {notif.itemId && (
                              <button
                                type="button"
                                onClick={() => {
                                  // Navigate or open Creator for this post
                                  const linkedPost = items.find(i => i.id === notif.itemId);
                                  if (linkedPost) {
                                    setActiveItem(linkedPost);
                                    setIsCreatorModalOpen(true);
                                    setIsNotifDropdownOpen(false);
                                  }
                                }}
                                className="text-[10px] text-indigo-600 hover:text-indigo-800 font-extrabold cursor-pointer hover:underline flex items-center gap-1"
                              >
                                🎯 Ver publicación
                              </button>
                            )}
                            <div className="flex gap-2.5 ml-auto">
                              {!notif.read && (
                                <button
                                  type="button"
                                  onClick={() => markAsRead(notif.id)}
                                  className="text-[10px] text-emerald-600 hover:text-emerald-800 font-bold cursor-pointer"
                                >
                                  Leída
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => clearNotification(notif.id)}
                                className="text-[10px] text-zinc-400 hover:text-rose-600 font-bold cursor-pointer"
                                title="Eliminar alerta"
                              >
                                Eliminar
                              </button>
                            </div>
                          </div>
                        </div>
                      ))
                    )}
                  </div>

                  {/* Footer option */}
                  {notifications.length > 0 && (
                    <div className="bg-zinc-50 border-t border-zinc-150 p-2.5 flex items-center justify-center">
                      <button
                        type="button"
                        onClick={() => {
                          clearAllNotifications();
                          setToast({ message: "✓ Alertas limpiadas por completo", type: "success" });
                        }}
                        className="text-[10.5px] text-rose-600 hover:text-rose-800 font-extrabold uppercase tracking-wider flex items-center gap-1 cursor-pointer"
                      >
                        Limpiar Historial de Alertas ({notifications.length})
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className="hidden sm:flex items-center gap-1 bg-zinc-100 px-3 py-1.5 rounded-xl border border-zinc-200 select-none">
              <span className="h-2 w-2 bg-emerald-500 rounded-full animate-pulse" />
              <span className="text-[10px] font-bold font-mono text-zinc-600">Model: Gemini 3.5 Flash</span>
            </div>
          </div>
        </div>
      </header>

      {/* Primary Container Layout */}
      <main id="app-main-content" className="flex-1 container mx-auto px-4 py-8 max-w-7xl">
        
        {/* Compact Strategy Workspace Ribbon (Flat Horizontal Row) */}
        <div id="strategy-ribbon" className="bg-white rounded-3xl p-3.5 border border-zinc-200 shadow-sm leading-normal flex flex-row items-center justify-between gap-4 mb-5 overflow-x-auto scrollbar-none whitespace-nowrap">
          <div className="flex items-center gap-2 text-xs font-bold text-zinc-600 shrink-0">
            <span className="text-[10px] font-mono text-zinc-400 uppercase tracking-widest mr-1">Estrategia Activa:</span>
            
            <button
              onClick={() => setIsStatsPopupOpen(true)}
              className="flex items-center gap-1.5 bg-zinc-50 hover:bg-zinc-100 border border-zinc-200/80 px-2.5 py-1.5 rounded-xl font-mono text-zinc-800 transition cursor-pointer select-none leading-none shrink-0"
              title="Ver todo el repositorio de contenidos"
            >
              <span className="text-zinc-400">Total:</span>
              <span className="font-extrabold text-indigo-700">{items.length}</span>
            </button>

            <button
              onClick={() => {
                setPlatformFilter(null);
                setIsStatsPopupOpen(true);
              }}
              className="flex items-center gap-1.5 bg-zinc-50 hover:bg-zinc-100 border border-zinc-200/80 px-2.5 py-1.5 rounded-xl font-mono text-zinc-800 transition cursor-pointer select-none leading-none shrink-0"
              title="Abrir Banco de Ideas AI"
            >
              <span className="text-amber-500">💡</span>
              <span className="text-zinc-400">Ideas:</span>
              <span className="font-extrabold text-amber-700">{items.filter(i => i.status === "idea").length}</span>
            </button>

            <button
              onClick={() => {
                setPlatformFilter(null);
                setIsStatsPopupOpen(true);
              }}
              className="flex items-center gap-1.5 bg-zinc-50 hover:bg-zinc-100 border border-zinc-200/80 px-2.5 py-1.5 rounded-xl font-mono text-zinc-800 transition cursor-pointer select-none leading-none shrink-0"
              title="Ver cronograma programado"
            >
              <span className="text-sky-500">📅</span>
              <span className="text-zinc-400">Listos:</span>
              <span className="font-extrabold text-sky-700">{items.filter(i => i.status === "scheduled" || i.status === "drafted").length}</span>
            </button>

            <button
              onClick={() => {
                setPlatformFilter(null);
                setIsStatsPopupOpen(true);
              }}
              className="flex items-center gap-1.5 bg-emerald-50 hover:bg-emerald-100/50 border border-emerald-150 px-2.5 py-1.5 rounded-xl font-mono text-emerald-950 transition cursor-pointer select-none leading-none shrink-0"
              title="Análisis de consistencia semanal"
            >
              <span className="text-emerald-500">🔥</span>
              <span className="text-zinc-500">Frecuencia:</span>
              <span className="font-extrabold text-emerald-700">
                {(() => {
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
                })()}/7</span>
            </button>

            {platformFilter && (
              <span className="flex items-center gap-1 bg-indigo-50 border border-indigo-150 text-indigo-950 px-2 py-1 rounded-xl font-mono text-[9px] shadow-sm animate-in zoom-in-95 leading-none shrink-0">
                <span>Canal: <strong className="uppercase">{platformFilter}</strong></span>
                <button 
                  onClick={() => setPlatformFilter(null)} 
                  className="hover:bg-indigo-100 rounded-lg p-0.5 text-indigo-700 transition cursor-pointer text-xs font-bold font-mono"
                  title="Limpiar filtro de canal"
                >
                  &times;
                </button>
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={() => setIsStatsPopupOpen(true)}
            className="px-3.5 py-1.5 bg-indigo-600 hover:bg-indigo-750 text-white font-extrabold text-xs tracking-wide rounded-2xl flex items-center justify-center gap-1.5 transition shadow shadow-indigo-600/10 cursor-pointer text-center shrink-0"
          >
            <span>📊 Métricas y Canales &rarr;</span>
          </button>
        </div>

        {/* FILTRO AVANZADO DE ETIQUETAS (TAGS) MULTI-SELECCIÓN */}
        <div id="tags-filter-bar" className="bg-white rounded-3xl p-4 border border-zinc-200 shadow-3xs mb-5 flex flex-col md:flex-row md:items-center justify-between gap-4 animate-in fade-in duration-200">
          <div className="flex flex-wrap items-center gap-3">
            <span className="text-[10.5px] font-black font-sans text-zinc-500 uppercase tracking-widest flex items-center gap-1.5">
              🏷️ Filtrar por Etiquetas:
            </span>
            
            {/* Multi-select Dropdown wrapper */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setIsTagsDropdownOpen(!isTagsDropdownOpen)}
                className={`px-3.5 py-2 rounded-xl border text-xs font-bold transition flex items-center gap-2.5 cursor-pointer select-none ${
                  isTagsDropdownOpen 
                    ? "bg-indigo-50 border-indigo-200 text-indigo-700" 
                    : "bg-zinc-50 border-zinc-200 text-zinc-700 hover:bg-zinc-100"
                }`}
                title="Haga clic para expandir selector de etiquetas"
              >
                <span>Seleccionar etiquetas ({selectedFilterTags.length})</span>
                <span className="text-[9px] opacity-60">▼</span>
              </button>
              
              {isTagsDropdownOpen && (
                <div 
                  className="absolute left-0 mt-2 w-64 bg-white border border-zinc-150 rounded-2xl shadow-xl z-30 p-2.5 flex flex-col gap-1.5 animate-in fade-in slide-in-from-top-1 duration-150"
                  onMouseLeave={() => setIsTagsDropdownOpen(false)}
                >
                  <div className="px-2 py-1.5 border-b border-zinc-100 flex items-center justify-between">
                    <span className="text-[9.5px] font-black uppercase tracking-wider text-zinc-400">Etiquetas Disponibles</span>
                    {selectedFilterTags.length > 0 && (
                      <button 
                        type="button"
                        onClick={() => setSelectedFilterTags([])}
                        className="text-[9.5px] text-rose-600 hover:underline font-extrabold cursor-pointer"
                      >
                        Limpiar Todos
                      </button>
                    )}
                  </div>
                  
                  <div className="max-h-52 overflow-y-auto flex flex-col gap-1 pt-1.5">
                    {(() => {
                      const allAvailableTags = Array.from(
                        new Set([
                          "Campañas", "Tutorial", "Anuncio", "Noticias", "Inspirar", "Personal", "Negocios",
                          ...items.flatMap((i) => i.tags || [])
                        ])
                      ).filter(Boolean);

                      return allAvailableTags.map((tag) => {
                        const isChecked = selectedFilterTags.includes(tag);
                        return (
                          <label 
                            key={tag}
                            className="flex items-center gap-2.5 px-2.5 py-2 hover:bg-zinc-50 rounded-lg text-xs font-semibold text-zinc-750 cursor-pointer select-none transition"
                          >
                            <input 
                              type="checkbox"
                              checked={isChecked}
                              onChange={() => {
                                if (isChecked) {
                                  setSelectedFilterTags(prev => prev.filter(t => t !== tag));
                                } else {
                                  setSelectedFilterTags(prev => [...prev, tag]);
                                }
                              }}
                              className="rounded border-zinc-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer h-3.5 w-3.5"
                            />
                            <span>{tag}</span>
                            {items.filter(i => i.tags?.includes(tag)).length > 0 && (
                              <span className="ml-auto text-[9px] font-bold font-mono bg-zinc-100 text-zinc-500 px-1.5 py-0.5 rounded-md">
                                {items.filter(i => i.tags?.includes(tag)).length}
                              </span>
                            )}
                          </label>
                        );
                      });
                    })()}
                  </div>
                </div>
              )}
            </div>

            {/* Currently Active Tag Badges with Close buttons */}
            <div className="flex flex-wrap items-center gap-1.5">
              {selectedFilterTags.map((tag) => (
                <span 
                  key={tag}
                  className="inline-flex items-center gap-1 bg-indigo-50 border border-indigo-150 text-indigo-700 text-[10.5px] font-extrabold px-2.5 py-1 rounded-xl shadow-3xs"
                >
                  #{tag}
                  <button 
                    type="button"
                    onClick={() => setSelectedFilterTags(prev => prev.filter(t => t !== tag))}
                    className="hover:bg-indigo-150 rounded px-1 transition cursor-pointer text-[10px] font-black font-mono leading-none"
                    title="Remover filtro"
                  >
                    &times;
                  </button>
                </span>
              ))}
            </div>
          </div>
          
          {/* Tag filtering Quick Stats */}
          {selectedFilterTags.length > 0 && (
            <div className="text-[11px] text-zinc-500 font-semibold md:text-right">
              Mostrando <strong className="text-zinc-850 font-black">{filteredItems.length}</strong> de <strong className="text-zinc-800">{items.length}</strong> contenidos filtrados por tags
            </div>
          )}
        </div>

        {/* Toggleable Navigation for Left Column content & AI Generator (Flat Horizontal Row) */}
        <div className="flex flex-row items-center justify-between gap-4 mb-5 overflow-x-auto scrollbar-none whitespace-nowrap pb-1">
          <div id="view-selector-tabs" className="flex items-center bg-white rounded-2xl p-1 border border-zinc-200 shadow-sm gap-1 shrink-0">
            <button
              onClick={() => setActiveMainView("calendar")}
              className={`px-3.5 py-1.5 text-xs font-bold font-sans rounded-xl flex items-center gap-1.5 transition cursor-pointer select-none whitespace-nowrap leading-none ${
                activeMainView === "calendar"
                  ? "bg-indigo-600 text-white shadow-xs"
                  : "text-zinc-650 hover:bg-zinc-100 hover:text-zinc-950"
              }`}
            >
              <CalendarDays size={13} />
              <span>Calendario y Estrategia</span>
            </button>
            <button
              onClick={() => setActiveMainView("kanban")}
              className={`px-3.5 py-1.5 text-xs font-bold font-sans rounded-xl flex items-center gap-1.5 transition cursor-pointer select-none whitespace-nowrap leading-none ${
                activeMainView === "kanban"
                  ? "bg-indigo-600 text-white shadow-xs"
                  : "text-zinc-650 hover:bg-zinc-100 hover:text-zinc-950"
              }`}
            >
              <Layers size={13} />
              <span>Tablero Kanban Equipos</span>
            </button>
            <button
              onClick={() => setActiveMainView("gallery")}
              className={`px-3.5 py-1.5 text-xs font-bold font-sans rounded-xl flex items-center gap-1.5 transition cursor-pointer select-none whitespace-nowrap leading-none ${
                activeMainView === "gallery"
                  ? "bg-indigo-600 text-white shadow-xs"
                  : "text-zinc-650 hover:bg-zinc-100 hover:text-zinc-950"
              }`}
            >
              <ImageIcon size={13} />
              <span>Galería de Medios ({mediaAssets.length})</span>
            </button>
            <button
              onClick={() => setActiveMainView("todo")}
              className={`px-3.5 py-1.5 text-xs font-bold font-sans rounded-xl flex items-center gap-1.5 transition cursor-pointer select-none whitespace-nowrap leading-none ${
                activeMainView === "todo"
                  ? "bg-indigo-600 text-white shadow-xs"
                  : "text-zinc-650 hover:bg-zinc-100 hover:text-zinc-950"
              }`}
            >
              <ListTodo size={13} />
              <span>Planificación To-Do</span>
            </button>
            <button
              onClick={() => setActiveMainView("studio")}
              className={`px-3.5 py-1.5 text-xs font-bold font-sans rounded-xl flex items-center gap-1.5 transition cursor-pointer select-none whitespace-nowrap leading-none ${
                activeMainView === "studio"
                  ? "bg-indigo-600 text-white shadow-xs border border-indigo-500"
                  : "text-zinc-650 hover:bg-zinc-100 hover:text-zinc-950 border border-transparent"
              }`}
            >
              <Sparkles size={13} className="text-zinc-800 animate-pulse" />
              <span>Estudio Multimedia IA 🎙️🎨</span>
            </button>
            <button
              onClick={() => setActiveMainView("connections")}
              className={`px-3.5 py-1.5 text-xs font-bold font-sans rounded-xl flex items-center gap-1.5 transition cursor-pointer select-none whitespace-nowrap leading-none ${
                activeMainView === "connections"
                  ? "bg-indigo-600 text-white shadow-xs border border-indigo-500"
                  : "text-zinc-650 hover:bg-zinc-100 hover:text-zinc-950 border border-transparent"
              }`}
            >
              <Share2 size={13} className="text-indigo-650" />
              <span>Cuentas y Auto-Subida 🔌</span>
            </button>
          </div>

          <button
            onClick={() => setIsRecommendationsOpen(true)}
            className="px-3.5 py-1.5 bg-gradient-to-r from-amber-500 via-rose-500 to-indigo-600 hover:opacity-95 text-white font-black text-xs tracking-wider rounded-2xl flex items-center justify-center gap-1.5 shadow shadow-indigo-600/15 active:scale-95 transition cursor-pointer shrink-0 whitespace-nowrap"
          >
            <Sparkles size={13} className="animate-pulse text-amber-300" />
            <span>💡 IDEAS POR IA</span>
          </button>
        </div>

        {/* Split Grid Layout */}
        {/* Full-width Strategy Desk Workspace */}
        <div className="w-full">
          
          {/* MAIN STRATEGY DECK */}
          <div className="w-full flex flex-col gap-6">
            {activeMainView === "calendar" ? (
              <div id="calendar-workspace-grid" className="w-full flex flex-col gap-6">
                
                {/* Full-width Magnificent Desktop Calendar */}
                <div className="w-full">
                  <ContentCalendar 
                    items={filteredItems}
                    selectedDate={selectedDate}
                    onSelectDate={(date) => {
                      setSelectedDate(date);
                      setIsDayDetailsModalOpen(true);
                    }}
                    onEditItem={handleEditItem}
                    onQuickAddItem={(date) => {
                      setSelectedDate(date);
                      handleQuickAdd(date);
                    }}
                    channels={channels}
                    activeChannelId={activeChannelId}
                    setActiveChannelId={setActiveChannelId}
                    onAddChannel={handleCreateChannelQuick}
                    onDeleteChannel={handleDeleteChannel}
                    onUpdateChannel={handleUpdateChannel}
                  />
                </div>

                {/* Micro educational guide under the calendar */}
                <div 
                  onClick={() => setIsFormulasGuideOpen(true)}
                  className="bg-gradient-to-r from-indigo-50/70 to-white hover:from-indigo-50 hover:to-white p-4.5 rounded-3xl border border-indigo-100 hover:border-indigo-200 shadow-[0_4px_12px_rgba(99,102,241,0.02)] cursor-pointer hover:shadow-[0_4px_16px_rgba(99,102,241,0.05)] transition-all duration-350 group flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 select-none"
                >
                  <div className="flex items-center gap-3">
                    <div className="h-9 w-9 bg-indigo-110 bg-indigo-50 text-indigo-700 border border-indigo-200/40 rounded-xl flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                      <BookOpen size={16} />
                    </div>
                    <div>
                      <h3 className="text-xs font-black text-indigo-950 flex items-center gap-2 flex-wrap leading-tight">
                        Fórmulas Avanzadas de Copywriting Creativo
                        <span className="text-[9px] bg-indigo-100 text-indigo-700 px-1.5 py-0.2 rounded font-mono font-bold">Fórmulas (AIDA, PAS...)</span>
                      </h3>
                      <p className="text-[10px] text-zinc-500 mt-1 leading-snug">
                        Domina las estructuras de escritura persuasiva para disparar la tracción digital en tus canales.
                      </p>
                    </div>
                  </div>
                  <span className="text-[10.5px] font-black text-indigo-600 group-hover:translate-x-1.5 transition-transform shrink-0 flex items-center gap-1">
                    Ver Biblioteca &rarr;
                  </span>
                </div>

              </div>
            ) : activeMainView === "kanban" ? (
              <ContentKanban
                items={filteredItems}
                onEditItem={handleEditItem}
                onStatusChange={handleStatusChange}
                onQuickAddItem={handleQuickAdd}
                teamMembers={teamMembers}
                channels={channels}
                onReorderItems={handleReorderItems}
              />
            ) : activeMainView === "gallery" ? (
              <MediaGallery
                assets={mediaAssets}
                onAddAsset={handleAddAsset}
                onDeleteAsset={handleDeleteAsset}
                onUseAssetInDraft={handleUseAssetInDraft}
                itemsForAssignment={items}
                onAssignToPost={handleAssignAssetToPost}
              />
            ) : activeMainView === "studio" ? (
              <AIMultimediaStudio
                onAddMultipleItems={handleAddMultipleItems}
                onAddAsset={handleAddAsset}
                channels={channels}
                activeChannelId={activeChannelId}
                teamMembers={teamMembers}
                mediaAssets={mediaAssets}
                setToast={setToast}
              />
            ) : activeMainView === "connections" ? (
              <SocialConnections
                items={items}
                currentUser={currentUser}
                setToast={setToast}
                onSaveItem={handleSaveItem}
              />
            ) : (
              <ContentTodoList
                items={filteredItems}
                onEditItem={handleEditItem}
                onDeleteItem={handleDeleteItem}
                onSaveItem={handleSaveItem}
                onStatusChange={handleStatusChange}
                teamMembers={teamMembers}
              />
            )}
          </div>

        </div>

      </main>

      {/* Humble Footer */}
      <footer id="app-footer" className="bg-white border-t border-zinc-200 py-6 px-8 mt-12 text-center text-zinc-400 select-none text-[11px] font-mono">
        <div className="container mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <span>&copy; 2026 CreadorPro AI Inc. Diseñado para creadores digitales de alto potencial.</span>
          <div className="flex items-center gap-4">
            <span>Server Side powered by Gemini API</span>
            <span>Local Database Synced</span>
          </div>
        </div>
      </footer>

      {/* LUXURIOUS OVERLAY MODAL FOR POST DETAILS & CREATION */}
      {isCreatorModalOpen && (
        <div className="fixed inset-0 z-50 overflow-y-auto flex items-center justify-center p-2 sm:p-6 md:p-8">
          {/* Animated frosted glass dark backdrop */}
          <div 
            className="fixed inset-0 bg-zinc-950/60 backdrop-blur-md transition-opacity duration-300 animate-in fade-in"
            onClick={() => {
              setIsCreatorModalOpen(false);
              setActiveItem(null);
            }}
          />

          {/* Modal content element */}
          <div className="bg-white rounded-[24px] sm:rounded-[32px] border border-zinc-200 shadow-2xl relative w-full max-w-4xl h-[95vh] sm:h-auto max-h-[95vh] sm:max-h-[90vh] overflow-hidden flex flex-col z-10 duration-300 animate-in fade-in zoom-in-95 ease-out">
            <button
              onClick={() => {
                setIsCreatorModalOpen(false);
                setActiveItem(null);
              }}
              className="absolute top-4 right-4 h-8 w-8 rounded-full bg-zinc-100 hover:bg-zinc-200 text-zinc-500 hover:text-zinc-800 transition flex items-center justify-center cursor-pointer z-50 text-xl font-bold font-mono focus:outline-none"
              title="Cerrar Detalles"
            >
              &times;
            </button>

            {/* Seamless Content Creator wrapper inside dialog portal */}
            <div className="flex-1 flex flex-col min-h-0 overflow-hidden">
              <ContentCreator
                selectedDate={selectedDate}
                activeItem={activeItem}
                onSaveItem={handleSaveItem}
                onDeleteItem={(id) => {
                  handleDeleteItem(id);
                  setIsCreatorModalOpen(false);
                }}
                onClose={() => {
                  setIsCreatorModalOpen(false);
                  setActiveItem(null);
                }}
                mediaAssets={mediaAssets}
                onAddAsset={handleAddAsset}
                teamMembers={teamMembers}
                channels={channels}
                defaultChannelId={activeChannelId !== "All" ? activeChannelId : undefined}
                onAddChannel={handleCreateChannelQuick}
              />
            </div>
          </div>
        </div>
      )}

      {/* LUXURIOUS POPUP MODAL FOR DAY DETAILS (DAY VIEW DETAIL) */}
      {isDayDetailsModalOpen && (
        <div className="fixed inset-0 z-50 overflow-y-auto flex items-center justify-center p-4 sm:p-6 md:p-8">
          {/* Animated frosted glass dark backdrop */}
          <div 
            className="fixed inset-0 bg-zinc-950/60 backdrop-blur-md transition-opacity duration-300 animate-in fade-in animate-out fade-out"
            onClick={() => setIsDayDetailsModalOpen(false)}
          />

          {/* Modal Container */}
          <div className="bg-white rounded-[32px] border border-zinc-200/90 shadow-2xl relative w-full max-w-xl overflow-hidden flex flex-col z-10 duration-300 animate-in fade-in zoom-in-95 ease-out">
            
            {/* Modal Header */}
            <div className="bg-zinc-50 border-b border-zinc-150 px-6 py-5 flex items-center justify-between">
              <div>
                <span className="text-[10px] uppercase font-bold text-indigo-650 font-mono tracking-widest block mb-0.5">Planificación Diaria</span>
                <h3 className="text-sm font-black text-zinc-950 flex items-center gap-1.5 leading-none">
                  📅 {selectedDate}
                </h3>
              </div>
              
              <button
                onClick={() => setIsDayDetailsModalOpen(false)}
                className="h-8 w-8 rounded-full bg-zinc-150 hover:bg-zinc-200 text-zinc-500 hover:text-zinc-805 text-zinc-800 transition flex items-center justify-center cursor-pointer font-mono font-bold text-lg select-none focus:outline-none"
                title="Cerrar Detalles"
              >
                &times;
              </button>
            </div>

            {/* Modal Scrollable Body */}
            <div className="p-6 flex-1 overflow-y-auto max-h-[50vh] flex flex-col gap-4">
              <span className="text-[10px] uppercase font-bold text-zinc-400 tracking-wider">
                Contenidos Agendados ({selectedDatePosts.length})
              </span>

              {selectedDatePosts.length > 0 ? (
                <div className="flex flex-col gap-3">
                  {selectedDatePosts.map((item) => {
                    const postChan = item.channelId ? channels.find(c => c.id === item.channelId) : null;
                    return (
                      <div
                        key={item.id}
                        className={`p-4 rounded-2xl border transition hover:shadow-sm flex flex-col gap-3 relative group/card ${getPlatformColors(
                          item.platform
                        )}`}
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="truncate">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="text-[8.5px] uppercase font-mono font-black bg-white/95 px-2 py-0.5 rounded shadow-3xs border border-zinc-200/30 leading-none">
                                {item.platform} • {item.format}
                              </span>
                              <span className={`text-[8.5px] font-extrabold px-2 py-0.5 rounded-full leading-none shadow-3xs ${
                                item.status === "published" ? "bg-emerald-100 text-emerald-850" :
                                item.status === "scheduled" ? "bg-indigo-100 text-indigo-900" :
                                item.status === "drafted" ? "bg-blue-100 text-blue-800" : "bg-amber-100 text-amber-800"
                              }`}>
                                {item.status.toUpperCase()}
                              </span>
                            </div>
                            <h4 className="text-xs font-black text-zinc-950 mt-2.5 leading-snug break-words">
                              {item.title}
                            </h4>
                            {item.idea && (
                              <p className="text-[11px] text-zinc-550 mt-1.5 italic font-medium leading-relaxed">
                                "{item.idea}"
                              </p>
                            )}
                          </div>

                          {/* Quick delete action button */}
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              if (window.confirm(`¿Estás seguro de que quieres eliminar "${item.title}"?`)) {
                                handleDeleteItem(item.id);
                                setToast({
                                  message: "🗑️ Contenido eliminado correctamente.",
                                  type: "success"
                                });
                              }
                            }}
                            className="text-zinc-400 hover:text-red-650 hover:bg-red-50 p-1.5 rounded-lg transition shrink-0 cursor-pointer self-start animate-pulse"
                            title="Eliminar Post"
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>

                        {/* Extra post info & brand pill/estimates */}
                        <div className="flex items-center justify-between gap-2 pt-2 border-t border-zinc-900/5 mt-1">
                          <div className="flex items-center gap-1.5">
                            {postChan && (
                              <span className="text-[8px] font-semibold bg-white/80 text-zinc-800 px-1.5 py-0.5 rounded-md border border-zinc-200/60 font-sans tracking-wide">
                                {postChan.name}
                              </span>
                            )}
                            
                            {/* Analytics estimate metrics if loaded */}
                            {(item.reachEstimate !== undefined || item.likesEstimate !== undefined) && (
                              <div className="flex items-center gap-2 text-[8.5px] font-mono text-zinc-650 font-bold ml-1">
                                {item.reachEstimate !== undefined && (
                                  <span title="Alcance proyectado">👁️ {item.reachEstimate}</span>
                                )}
                                {item.likesEstimate !== undefined && (
                                  <span title="Likes estimados">❤️ {item.likesEstimate}</span>
                                )}
                              </div>
                            )}
                          </div>

                          <button
                            onClick={() => {
                              setIsDayDetailsModalOpen(false);
                              handleEditItem(item);
                            }}
                            className="text-[10px] font-black text-indigo-655 text-indigo-700 hover:text-indigo-850 bg-white hover:bg-zinc-50 px-2.5 py-1.5 rounded-xl border border-zinc-200/60 shadow-xs transition cursor-pointer flex items-center gap-1 self-end leading-none"
                          >
                            Editar Borrador &rarr;
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="text-center py-10 text-zinc-400 rounded-3xl bg-zinc-50/70 border border-dashed border-zinc-200/80 p-6 select-none">
                  <span className="text-xs block font-bold text-zinc-500 mb-1">Día Despejado</span>
                  <p className="text-[10.5px] text-zinc-400 max-w-[280px] mx-auto leading-relaxed">
                    No hay ninguna publicación programada para el {selectedDate}. ¡Usa el botón de abajo para empezar a planificar el éxito de hoy!
                  </p>
                </div>
              )}
            </div>

            {/* Modal Footer actions */}
            <div className="bg-zinc-50 border-t border-zinc-150 p-6 flex items-center justify-end gap-3 rounded-b-[32px]">
              <button
                onClick={() => setIsDayDetailsModalOpen(false)}
                className="px-4 py-2.5 border border-zinc-200 hover:bg-zinc-200/40 text-zinc-700 font-extrabold text-xs rounded-2xl transition cursor-pointer"
              >
                Cerrar Ventana
              </button>
              
              <button
                onClick={() => {
                  setIsDayDetailsModalOpen(false);
                  handleQuickAdd(selectedDate);
                }}
                className="px-4 py-2.5 bg-indigo-650 hover:bg-indigo-750 text-white font-black text-xs rounded-2xl transition cursor-pointer flex items-center gap-1.5 shadow-md shadow-indigo-600/10"
              >
                <Plus size={14} className="stroke-[3px]" /> Planificar Nuevo Contenido
              </button>
            </div>

          </div>
        </div>
      )}

      {/* OVERLAY MODAL FOR MANAGING CHANNELS / WORKSPACES */}
      {isChannelManagerOpen && (
        <div className="fixed inset-0 z-50 overflow-y-auto flex items-center justify-center p-4 sm:p-6">
          {/* Backdrop */}
          <div 
            className="fixed inset-0 bg-zinc-950/60 backdrop-blur-md transition-opacity duration-300 animate-in fade-in"
            onClick={() => setIsChannelManagerOpen(false)}
          />

          {/* Modal Card */}
          <div className="bg-white rounded-[28px] border border-zinc-200 shadow-2xl relative w-full max-w-lg overflow-hidden flex flex-col z-10 duration-300 animate-in fade-in zoom-in-95 ease-out p-6 max-h-[85vh]">
            <button
              onClick={() => setIsChannelManagerOpen(false)}
              className="absolute top-4 right-4 h-8 w-8 rounded-full bg-zinc-150 hover:bg-zinc-200 text-zinc-500 hover:text-zinc-800 transition flex items-center justify-center cursor-pointer z-50 border border-white font-mono text-lg font-black focus:outline-none"
              title="Cerrar"
            >
              &times;
            </button>

            <h3 className="text-zinc-900 font-black text-base font-sans tracking-tight mb-2 flex items-center gap-2">
              📂 Configurar tus Canales & Marcas
            </h3>
            <p className="text-[11px] text-zinc-500 mb-5 leading-relaxed">
              Define los canales en los que divides tu contenido. Cada canal tiene su propio flujo de publicaciones, métricas calculadas y presencia en el calendario.
            </p>

            {/* List of current channels */}
            <div className="flex-1 overflow-y-auto pr-1 mb-5 flex flex-col gap-2.5 max-h-[220px]">
              <span className="text-[10px] uppercase font-bold text-zinc-400 tracking-wider">Canales Activos ({channels.length})</span>
              {channels.map((chan) => {
                const dotColorClass = (() => {
                  switch (chan.color) {
                    case "sky": return "bg-sky-500 border-sky-600";
                    case "amber": return "bg-amber-500 border-amber-600";
                    case "emerald": return "bg-emerald-500 border-emerald-600";
                    case "rose": return "bg-rose-500 border-rose-600";
                    case "purple": return "bg-purple-500 border-purple-600";
                    case "red": return "bg-red-500 border-red-600";
                    default: return "bg-indigo-500 border-indigo-600";
                  }
                })();
                return (
                  <div key={chan.id} className="bg-zinc-50 p-3 rounded-2xl border border-zinc-150 flex items-center justify-between gap-3">
                    <div className="flex flex-col gap-0.5 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className={`h-2.5 w-2.5 rounded-full shrink-0 border ${dotColorClass}`} />
                        <span className="font-extrabold text-[12px] text-zinc-805 text-zinc-800 truncate">{chan.name}</span>
                      </div>
                      {chan.description && (
                        <p className="text-[10px] text-zinc-500 truncate">{chan.description}</p>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => handleDeleteChannel(chan.id, chan.name)}
                      className="p-1 px-2.5 py-1.5 hover:bg-red-50 hover:text-red-600 hover:border-red-200 border border-transparent rounded-lg text-[9px] font-black tracking-tight uppercase flex items-center gap-1 transition shrink-0 cursor-pointer"
                      title="Eliminar este canal"
                    >
                      Eliminar
                    </button>
                  </div>
                );
              })}
            </div>

            {/* Form to create a new channel */}
            <form onSubmit={handleCreateChannel} className="border-t border-zinc-100 pt-4 mt-auto flex flex-col gap-3">
              <span className="text-[10px] uppercase font-bold text-zinc-400 tracking-wider">Crear Nuevo Canal</span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="flex flex-col gap-1">
                  <label className="text-[9.5px] font-bold text-zinc-500">Nombre del Canal / Proyecto *</label>
                  <input
                    type="text"
                    value={newChannelName}
                    onChange={(e) => setNewChannelName(e.target.value)}
                    required
                    placeholder="Ej: YouTube Coding"
                    className="bg-zinc-50 border border-zinc-200 rounded-xl px-3 py-2 text-[11px] text-zinc-850 placeholder-zinc-400 focus:outline-none focus:ring-1 focus:ring-indigo-600 transition"
                  />
                </div>

                <div className="flex flex-col gap-1">
                  <label className="text-[9.5px] font-bold text-zinc-500">Color Distintivo *</label>
                  <select
                    value={newChannelColor}
                    onChange={(e) => setNewChannelColor(e.target.value)}
                    className="bg-zinc-50 border border-zinc-200 rounded-xl px-3 py-2 text-[11px] text-zinc-850 focus:outline-none focus:ring-1 focus:ring-indigo-600 transition cursor-pointer"
                  >
                    <option value="indigo">Indigo / Azul Real</option>
                    <option value="sky">Celeste / Sky Blue</option>
                    <option value="amber">Ámbar / Naranja</option>
                    <option value="emerald">Costa / Esmeralda</option>
                    <option value="rose">Rosa / Coral</option>
                    <option value="purple">Violeta / Púrpura</option>
                    <option value="red">Carmesí / Rojo</option>
                  </select>
                </div>
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-[9.5px] font-bold text-zinc-500">Descripción o Propósito (Opcional)</label>
                <input
                  type="text"
                  value={newChannelDesc}
                  onChange={(e) => setNewChannelDesc(e.target.value)}
                  placeholder="Ej: Posts de desarrollo, consejos..."
                  className="bg-zinc-50 border border-zinc-200 rounded-xl px-3 py-2 text-[11px] text-zinc-850 placeholder-zinc-400 focus:outline-none focus:ring-1 focus:ring-indigo-600 transition"
                />
              </div>

              <button
                type="submit"
                className="w-full py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold text-xs rounded-xl shadow transition shrink-0 mt-1 text-center cursor-pointer"
              >
                Crear Canal Activo
              </button>
            </form>
          </div>
        </div>
      )}

      {/* FLOATING NOTIFICATION TOAST */}
      {toast && (
        <div className="fixed bottom-6 right-6 z-50 flex items-center gap-3 bg-zinc-900/95 backdrop-blur-sm border border-zinc-700 text-white rounded-2xl px-5 py-4 shadow-2xl font-sans max-w-sm w-auto text-xs font-bold leading-normal animate-in fade-in slide-in-from-bottom duration-300">
          <div className="p-1.5 flex items-center justify-center bg-indigo-600 rounded-lg text-white">
            <Sparkles size={14} className="animate-pulse" />
          </div>
          <div className="flex-1">
            <p className="text-white text-[11.5px] font-bold leading-snug">{toast.message}</p>
          </div>
          <button 
            onClick={() => setToast(null)}
            className="text-zinc-400 hover:text-white text-xs font-mono ml-1.5 cursor-pointer flex shrink-0"
            title="Cerrar"
          >
            &times;
          </button>
        </div>
      )}

      {/* POPUP: PANEL DE CONTROL DE CANALES Y MÉTRICAS */}
      {isStatsPopupOpen && (
        <div className="fixed inset-0 z-40 overflow-y-auto flex items-center justify-center p-4 sm:p-6 md:p-8 animate-in fade-in duration-200">
          <div 
            className="fixed inset-0 bg-zinc-950/60 backdrop-blur-xs transition-opacity"
            onClick={() => setIsStatsPopupOpen(false)}
          />

          <div className="bg-white rounded-3xl border border-zinc-200 shadow-2xl relative w-full main-popup max-w-5xl max-h-[90vh] overflow-y-auto flex flex-col p-6 z-10 duration-200 animate-in zoom-in-95 ease-out">
            <div className="flex items-center justify-between mb-4 pb-3 border-b border-zinc-200">
              <div>
                <h3 className="text-sm font-black text-zinc-900 flex items-center gap-1.5 uppercase font-sans">
                  📊 Canales, Métricas y Rendimiento AI
                </h3>
                <p className="text-[11px] text-zinc-500 mt-0.5 leading-none">Inspecciona y segmenta tu estrategia de contenidos multicanal</p>
              </div>
              <button
                onClick={() => setIsStatsPopupOpen(false)}
                className="h-8 w-8 rounded-full bg-zinc-100 hover:bg-zinc-200 text-zinc-700 font-extrabold flex items-center justify-center cursor-pointer text-sm font-mono focus:outline-none"
              >
                &times;
              </button>
            </div>

            <DashboardStats 
              items={items} 
              channels={channels}
              selectedFilter={platformFilter} 
              onSelectPlatformFilter={(p) => {
                setPlatformFilter(p);
              }} 
              onEditItem={(item) => {
                setIsStatsPopupOpen(false);
                handleEditItem(item);
              }}
              onQuickAdd={(date) => {
                setIsStatsPopupOpen(false);
                handleQuickAdd(date);
              }}
              onSaveItem={handleSaveItem}
            />

            <div className="mt-4 flex justify-end">
              <button
                onClick={() => setIsStatsPopupOpen(false)}
                className="px-4 py-2 bg-zinc-900 hover:bg-zinc-800 text-white font-extrabold text-xs rounded-xl cursor-pointer"
              >
                Cerrar Panel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* LUXURIOUS AI RECOMMENDATIONS MODAL */}
      {isRecommendationsOpen && (
        <div className="fixed inset-0 z-50 overflow-y-auto flex items-center justify-center p-4 sm:p-6 md:p-8 animate-in fade-in duration-200">
          {/* Animated glass dark backdrop */}
          <div 
            className="fixed inset-0 bg-zinc-950/70 backdrop-blur-md transition-opacity duration-300"
            onClick={() => setIsRecommendationsOpen(false)}
          />

          {/* Modal Container */}
          <div className="bg-white rounded-[32px] border border-zinc-200/95 shadow-2xl relative w-full max-w-2xl overflow-hidden flex flex-col z-10 duration-300 animate-in fade-in zoom-in-95 ease-out max-h-[88vh]">
            
            {/* Modal Header */}
            <div className="bg-gradient-to-r from-indigo-50 to-zinc-50 border-b border-zinc-150 px-6 py-5 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="p-2 bg-gradient-to-r from-amber-500 to-rose-500 rounded-xl text-white">
                  <Sparkles size={18} className="animate-pulse" />
                </div>
                <div>
                  <h3 className="text-sm font-black text-zinc-950 flex items-center gap-1.5 leading-none">
                    Centro de Inspiración y Recomendaciones IA
                  </h3>
                  <p className="text-[10px] text-zinc-400 mt-1 leading-none">Genera sugerencias adaptadas a tu marca y capturadas por Google Search</p>
                </div>
              </div>
              
              <button
                onClick={() => setIsRecommendationsOpen(false)}
                className="h-8 w-8 rounded-full bg-zinc-150 hover:bg-zinc-200 text-zinc-500 hover:text-zinc-850 text-zinc-800 transition flex items-center justify-center cursor-pointer font-mono font-bold text-lg select-none focus:outline-none"
                title="Cerrar Ventana"
              >
                &times;
              </button>
            </div>

            {/* Modal Scrollable Body */}
            <div className="p-6 overflow-y-auto flex-1 flex flex-col gap-5">
              
              {/* Brand Training & Context Box */}
              <div className="bg-zinc-50 border border-zinc-200/80 p-4 rounded-2xl flex flex-col gap-3">
                <div className="flex items-center justify-between">
                  <span className="text-[9.5px] uppercase font-bold text-indigo-700 font-mono tracking-widest block leading-none">
                    ⚙️ CONFIGURACIÓN DE TU PERFIL / ENTRENAMIENTO
                  </span>
                  <span className="text-[8px] bg-emerald-100 text-emerald-800 font-extrabold px-2 py-0.5 rounded-full font-mono">
                    PERSISTENCIA LOCAL ACTIVA
                  </span>
                </div>
                
                <div>
                  <label className="text-[10.5px] font-bold text-zinc-700 block mb-1">
                    Contexto Continuo de tu Marca (Entrena al Agente aquí):
                  </label>
                  <textarea
                    value={brandContext}
                    onChange={(e) => setBrandContext(e.target.value)}
                    placeholder="Ej: Soy consultor independiente de software. Ayudo a pequeños negocios a automatizar flujos operacionales sin tecnologías complejas."
                    className="w-full text-xs p-3 rounded-xl border border-zinc-200 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500/30 font-sans outline-none min-h-[60px] bg-white transition resize-none"
                  />
                  <p className="text-[9.5px] text-zinc-400 mt-1 leading-normal">
                    💡 Guarda este perfil para que las ideas recomendadas estén perfectamente calibradas para tus objetivos profesionales específicos.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  <div>
                    <label className="text-[10.5px] font-bold text-zinc-700 block mb-1">Sector Temático actual:</label>
                    <select
                      value={recCategory}
                      onChange={(e) => setRecCategory(e.target.value)}
                      className="w-full text-xs p-2 rounded-xl border border-zinc-200 bg-white focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500/30 font-sans outline-none font-bold"
                    >
                      <option value="Tecnología e IA">💻 Tecnología e IA</option>
                      <option value="Productividad y Trabajo">💼 Productividad y Trabajo</option>
                      <option value="Marketing y Negocios">📈 Marketing y Negocios</option>
                      <option value="Desarrollo y Arquitectura">🛠️ Desarrollo y Arquitectura</option>
                      <option value="Educación y Tendencias">🎓 Educación y Tendencias</option>
                    </select>
                  </div>
                  
                  <div className="flex items-end">
                    <button
                      onClick={handleFetchRecommendations}
                      disabled={isRecsLoading}
                      className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-750 text-white font-black text-xs rounded-lg flex items-center justify-center gap-1.5 transition disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer shadow shadow-indigo-650/10"
                    >
                      {isRecsLoading ? (
                        <>
                          <span className="h-3.5 w-3.5 rounded-full border-2 border-white/30 border-t-white animate-spin shrink-0" />
                          <span>Escaneando tendencias...</span>
                        </>
                      ) : (
                        <>
                          <Sparkles size={12} className="text-amber-300" />
                          <span>Recomendar Ideas con IA &rarr;</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>

              </div>

              {/* Recommendations Content Output */}
              {isRecsLoading ? (
                <div className="py-16 text-center flex flex-col items-center justify-center gap-3 animate-pulse">
                  <div className="h-10 w-10 border-4 border-indigo-100 border-t-indigo-600 rounded-full animate-spin shrink-0" />
                  <p className="text-xs font-bold text-zinc-750">
                    Buscando en Google Search las tendencias del momento para {recCategory}...
                  </p>
                  <p className="text-[10.2px] text-zinc-400 max-w-sm mx-auto leading-relaxed">
                    El agente está recopilando las conversaciones y noticias populares de internet en mayo de 2026 para diseñar sugerencias que eviten duplicados en tu agenda actual.
                  </p>
                </div>
              ) : recommendationsItems.length > 0 ? (
                <div className="flex flex-col gap-4 animate-in fade-in duration-300">
                  
                  {trendingSourceContext && (
                    <div className="p-3.5 bg-indigo-50/70 border border-indigo-100 text-indigo-950 font-medium text-[11px] rounded-2xl flex items-start gap-2 max-w-full leading-relaxed">
                      <span className="text-sm">🌐</span>
                      <div>
                        <strong className="block text-xs text-indigo-900 font-black mb-0.5">Analíticas de Google Search Grounding:</strong>
                        {trendingSourceContext}
                      </div>
                    </div>
                  )}

                  <span className="text-[10px] uppercase font-bold text-zinc-400 tracking-wider">
                    Sugerencias sugeridas por la IA ({recommendationsItems.length})
                  </span>

                  <div className="flex flex-col gap-4">
                    {recommendationsItems.map((rec, idx) => {
                      return (
                        <div 
                          key={idx}
                          className={`p-4 rounded-2xl border flex flex-col gap-3 transition hover:shadow-md ${getPlatformColors(
                            rec.platform === "twitter" ? "twitter" : "linkedin"
                          )}`}
                        >
                          <div className="flex items-start justify-between gap-3 flex-wrap sm:flex-nowrap">
                            <div>
                              <span className="text-[8px] uppercase font-mono font-black bg-white/95 px-2 py-0.5 rounded shadow-3xs border border-zinc-200/30 leading-none">
                                {rec.platform.toUpperCase()} • {rec.format}
                              </span>
                              <h4 className="text-xs font-black text-zinc-950 mt-2 font-sans tracking-tight leading-snug">
                                {rec.title}
                              </h4>
                            </div>

                            <button
                              onClick={() => {
                                const newItem: ContentItem = {
                                  id: `post-${Date.now()}-${idx}`,
                                  title: rec.title,
                                  idea: rec.idea,
                                  platform: rec.platform === "twitter" ? "twitter" : "linkedin",
                                  format: rec.platform === "twitter" ? "thread" : "post",
                                  tone: "Profesional / Analítico",
                                  framework: "Estructura AIDA",
                                  date: selectedDate,
                                  status: "idea",
                                  body: "",
                                  titleOptions: [rec.title],
                                  tips: ["Usa el botón de optimización con IA para redactar este borrador sugerido."]
                                };
                                setIsRecommendationsOpen(false);
                                handleEditItem(newItem);
                              }}
                              className="px-3 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold text-[10px] rounded-xl transition cursor-pointer flex items-center gap-1 shrink-0 shadow-sm shadow-indigo-650/10 leading-none"
                              title="Planificar Idea"
                            >
                              <Plus size={11} className="stroke-[3.5px]" /> Planificar
                            </button>
                          </div>

                          <p className="text-[11px] text-zinc-600 leading-relaxed font-sans bg-white/70 p-3 rounded-xl border border-zinc-200/30">
                            {rec.idea}
                          </p>

                          <div className="flex items-start gap-1.5 text-[10px] text-zinc-550 border-t border-zinc-900/5 pt-2">
                            <span className="text-xs shrink-0 select-none">🎯</span>
                            <span className="leading-snug">
                              <strong className="text-zinc-700 font-bold">Ángulo Estratégico:</strong> {rec.rationale}
                            </span>
                          </div>

                        </div>
                      );
                    })}
                  </div>

                </div>
              ) : (
                <div className="text-center py-12 text-zinc-400 rounded-2xl bg-zinc-50 border border-dashed border-zinc-200/80 p-6 select-none flex flex-col items-center">
                  <span className="text-2xl mb-1">💡</span>
                  <span className="text-xs block font-bold text-zinc-500 mb-1">Sin recomendaciones cargadas</span>
                  <p className="text-[10.5px] text-zinc-400 max-w-[340px] leading-relaxed">
                    Personaliza tu contexto de consultor/marca arriba, selecciona una categoría y presiona el botón para descubrir ideas frescas y de alto CTR en segundos.
                  </p>
                </div>
              )}

            </div>

            {/* Modal Footer actions */}
            <div className="bg-zinc-50 border-t border-zinc-150 p-6 flex items-center justify-between gap-3 rounded-b-[32px] flex-wrap sm:flex-nowrap">
              <span className="text-[9.5px] text-zinc-400 font-medium leading-tight max-w-sm">
                *Revisa y guarda las ideas directamente en el calendario. El agente las complementa analíticamente con tus publicaciones vigentes.
              </span>
              
              <button
                onClick={() => setIsRecommendationsOpen(false)}
                className="px-4 py-2 border border-zinc-200 text-zinc-700 hover:bg-zinc-100 font-bold text-xs rounded-xl transition cursor-pointer"
              >
                Cerrar Ventana
              </button>
            </div>

          </div>
        </div>
      )}

      {/* DYNAMIC FORMULAS GUIDE QUICK POPUP */}
      <FormulasGuideModal 
        isOpen={isFormulasGuideOpen} 
        onClose={() => setIsFormulasGuideOpen(false)} 
      />
    </div>
  );
}

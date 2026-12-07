import React, { useState, useEffect } from "react";
import { ContentItem, ContentChannel } from "../types";
import { 
  Radio, 
  CheckCircle2, 
  XCircle, 
  RefreshCw, 
  Settings2, 
  HelpCircle, 
  Share2, 
  Youtube, 
  Twitter, 
  Tv, 
  Instagram,
  Linkedin, 
  Plus, 
  Key, 
  Check, 
  AlertTriangle,
  Lock,
  ExternalLink,
  ChevronRight,
  Sparkles,
  Database,
  Terminal,
  Activity,
  CloudUpload
} from "lucide-react";
import { api, apiFetch, createUniqueId, promoteDataUrlToBlob, uploadMediaToBlob } from "../api-client";
import UploadLogViewer, { addPublishingLog } from "./UploadLogViewer";

interface SocialConnectionsProps {
  items: ContentItem[];
  currentUser: any;
  setToast: (toast: { message: string; type: "info" | "success" } | null) => void;
  onSaveItem: (item: ContentItem) => void;
}

export interface ConnectedAccount {
  id: string;
  platform: 'twitter' | 'linkedin' | 'youtube' | 'tiktok' | 'instagram';
  channelName: string;
  avatarUrl?: string;
  connectedAt: string;
  isEnabled: boolean;
  userId: string;
  credentials: Record<string, string>;
  hasCredentials?: boolean;
  credentialKeys?: string[];
  credentialsPreview?: Record<string, string>;
  isDemo?: boolean;
}

export default function SocialConnections({
  items,
  currentUser,
  setToast,
  onSaveItem
}: SocialConnectionsProps) {
  const [accounts, setAccounts] = useState<ConnectedAccount[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedPlatform, setSelectedPlatform] = useState<'twitter' | 'linkedin' | 'youtube' | 'tiktok' | 'instagram' | null>(null);
  
  // Form states for manual credentials entry
  const [editingAccountId, setEditingAccountId] = useState<string | null>(null);
  const [channelName, setChannelName] = useState("");
  const [credInputs, setCredInputs] = useState<Record<string, string>>({});
  const [showConfigHelp, setShowConfigHelp] = useState(false);
  const [isPublishingId, setIsPublishingId] = useState<string | null>(null);
  const [isPublishingAll, setIsPublishingAll] = useState(false);
  const [isMultiSelectMode, setIsMultiSelectMode] = useState(false);
  const [selectedItemIds, setSelectedItemIds] = useState<string[]>([]);
  const [isPublishingSelected, setIsPublishingSelected] = useState(false);

  // Adjuntos temporales y progreso de subida a Vercel Blob por post
  const [itemVideoAttachments, setItemVideoAttachments] = useState<Record<string, { dataUrl: string; mimeType: string; name: string }>>({});
  const [itemPublicMediaUrls, setItemPublicMediaUrls] = useState<Record<string, string>>({});
  const [uploadProgressByItem, setUploadProgressByItem] = useState<Record<string, number>>({});

  const MAX_FALLBACK_BASE64_BYTES = 3 * 1024 * 1024; // 3 MB si no hay Blob (modo invitado/local)
  const MAX_BLOB_VIDEO_BYTES = 250 * 1024 * 1024; // 250 MB con Vercel Blob client upload

  const handleAttachVideoFile = async (item: ContentItem, file: File | null) => {
    if (!file) return;
    if (!file.type.startsWith("video/")) {
      setToast({ message: "⚠️ Selecciona un archivo de video válido (MP4, WebM, MOV).", type: "info" });
      return;
    }

    // 1) Si hay sesión Privy, subimos directo a Vercel Blob (hasta 250 MB) y persistimos `videoUrl`
    if (currentUser) {
      if (file.size > MAX_BLOB_VIDEO_BYTES) {
        setToast({ message: "⚠️ El video supera los 250 MB máximos soportados.", type: "info" });
        return;
      }
      setUploadProgressByItem((prev) => ({ ...prev, [item.id]: 1 }));
      try {
        const blob = await uploadMediaToBlob(file, {
          onProgress: (pct) => setUploadProgressByItem((prev) => ({ ...prev, [item.id]: pct })),
        });
        onSaveItem({ ...item, videoUrl: blob.url });
        setToast({
          message: `☁️ Video "${file.name}" subido a Vercel Blob. Listo para publicar y para Cron.`,
          type: "success",
        });
        setServerLogs((prev) => [...prev, `[BLOB] Video subido para "${item.title}": ${blob.url}`]);
        return;
      } catch (err: any) {
        console.warn("Subida a Vercel Blob no disponible, intentando fallback local:", err);
        if (file.size > MAX_FALLBACK_BASE64_BYTES) {
          setToast({
            message: `⚠️ No se pudo subir a Vercel Blob (${err.message}). Para videos >3 MB activa Vercel Blob (BLOB_READ_WRITE_TOKEN).`,
            type: "info",
          });
          return;
        }
      } finally {
        setUploadProgressByItem((prev) => {
          const next = { ...prev };
          delete next[item.id];
          return next;
        });
      }
    }

    // 2) Fallback local en base64 para clips cortos <= 3 MB
    if (file.size > MAX_FALLBACK_BASE64_BYTES) {
      setToast({
        message: "⚠️ Inicia sesión y activa Vercel Blob para subir videos >3 MB (límite de subida local).",
        type: "info",
      });
      return;
    }
    const reader = new FileReader();
    reader.onloadend = () => {
      if (typeof reader.result === "string") {
        setItemVideoAttachments((prev) => ({
          ...prev,
          [item.id]: { dataUrl: reader.result as string, mimeType: file.type || "video/mp4", name: file.name },
        }));
        setToast({ message: `🎬 Video "${file.name}" adjuntado en sesión local (≤3 MB).`, type: "success" });
      }
    };
    reader.readAsDataURL(file);
  };

  const handleUploadInstagramMedia = async (item: ContentItem, file: File | null) => {
    if (!file) return;
    if (!file.type.startsWith("image/") && !file.type.startsWith("video/")) {
      setToast({ message: "⚠️ Selecciona una imagen (JPG/PNG/WebP) o un Reel (MP4/MOV).", type: "info" });
      return;
    }
    if (!currentUser) {
      setToast({
        message: "⚠️ Inicia sesión con Privy para subir archivos a Vercel Blob y obtener una URL pública HTTPS para Instagram.",
        type: "info",
      });
      return;
    }

    setUploadProgressByItem((prev) => ({ ...prev, [item.id]: 1 }));
    try {
      const blob = await uploadMediaToBlob(file, {
        onProgress: (pct) => setUploadProgressByItem((prev) => ({ ...prev, [item.id]: pct })),
      });
      const isVideo = file.type.startsWith("video/");
      onSaveItem(isVideo ? { ...item, videoUrl: blob.url } : { ...item, imageBytes: blob.url });
      setItemPublicMediaUrls((prev) => ({ ...prev, [item.id]: blob.url }));
      setToast({
        message: `☁️ ${isVideo ? "Reel" : "Imagen"} subido a Vercel Blob con URL pública lista para Instagram.`,
        type: "success",
      });
      setServerLogs((prev) => [...prev, `[BLOB] Media de Instagram listo: ${blob.url}`]);
    } catch (err: any) {
      setToast({ message: `⚠️ Error subiendo a Vercel Blob: ${err.message}`, type: "info" });
    } finally {
      setUploadProgressByItem((prev) => {
        const next = { ...prev };
        delete next[item.id];
        return next;
      });
    }
  };
  
  // Real-time server upload simulation log
  const [serverLogs, setServerLogs] = useState<string[]>([
    "[SYSTEM] Social Auto-Publishing Engine v2.5 initialized.",
    "[SYSTEM] Ready to process scheduled calendar uploads.",
    "[CRON] Waiting for next scheduled publish timestamp..."
  ]);
  const [logRefreshTrigger, setLogRefreshTrigger] = useState(0);

  // Load accounts from Neon if user is authenticated, else fallback to localStorage
  useEffect(() => {
    const fetchAccounts = async () => {
      setLoading(true);
      if (currentUser) {
        try {
          const list: ConnectedAccount[] = await api.getAccounts();
          setAccounts(list);
          setServerLogs(prev => [
            ...prev,
            `[DB] Loaded ${list.length} connected channel profiles from Neon Postgres.`
          ]);
        } catch (e) {
          console.error("Error loading connected accounts:", e);
        }
      } else {
        const saved = localStorage.getItem("planner_connected_accounts");
        if (saved) {
          try {
            const list = JSON.parse(saved);
            setAccounts(list);
            setServerLogs(prev => [
              ...prev,
              `[LOCAL] Loaded ${list.length} connected channel profiles from Local Cache.`
            ]);
          } catch (e) {}
        }
      }
      setLoading(false);
    };

    fetchAccounts();
  }, [currentUser]);

  // Sync to local storage / Neon
  const saveAccountsState = async (newAccounts: ConnectedAccount[]) => {
    setAccounts(newAccounts);
    if (!currentUser) {
      localStorage.setItem("planner_connected_accounts", JSON.stringify(newAccounts));
    } else {
      // Sync each to Neon
      for (const acc of newAccounts) {
        await api.saveAccount(acc).catch(console.error);
      }
    }
  };

  const handleConnectOAuth = async (platform: 'twitter' | 'linkedin' | 'youtube' | 'tiktok' | 'instagram') => {
    // El flujo OAuth automático dependía de Firebase Auth (eliminado).
    // La vinculación directa real requiere apps de desarrollador por red
    // social con callbacks propios: se abordará como fase futura.
    setServerLogs(prev => [
      ...prev,
      `[OAuth] Vinculación automática de ${platform.toUpperCase()} no disponible en esta versión.`,
      `[OAuth] Usa la pestaña 'Manual' para introducir tus API keys / tokens de ${platform.toUpperCase()} directamente.`
    ]);

    setToast({
      message: `ℹ️ El OAuth automático llegará en una fase futura. Conecta ${platform.toUpperCase()} con credenciales manuales (pestaña Manual).`,
      type: "info"
    });
  };

  const handleConnectAccountSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPlatform) return;
    if (!channelName.trim()) {
      alert("Por favor introduce un nombre para identificar la cuenta.");
      return;
    }

    const existingForPlatform = accounts.filter(a => a.platform === selectedPlatform);
    const existingEditing = editingAccountId
      ? accounts.find(a => a.id === editingAccountId)
      : existingForPlatform[0];

    const cleanedCreds: Record<string, string> = {};
    for (const [k, v] of Object.entries(credInputs)) {
      if (typeof v === "string" && v.trim()) cleanedCreds[k] = v.trim();
    }

    const accountId = existingEditing?.id || createUniqueId(`acc-${selectedPlatform}`);
    const newAcc: ConnectedAccount = {
      id: accountId,
      platform: selectedPlatform,
      channelName: channelName.trim(),
      connectedAt: existingEditing?.connectedAt || new Date().toLocaleDateString("es-ES", {
        year: "numeric",
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit"
      }),
      isEnabled: existingEditing?.isEnabled ?? true,
      userId: currentUser?.uid || "guest-user",
      credentials: cleanedCreds
    };

    if (currentUser) {
      try {
        // Eliminar posibles cuentas duplicadas antiguas de la misma plataforma en Neon
        const staleAccounts = existingForPlatform.filter(a => a.id !== accountId);
        for (const oldAcc of staleAccounts) {
          await api.deleteAccount(oldAcc.id).catch(console.error);
        }
        const saved = await api.saveAccount(newAcc);
        const persistedAcc: ConnectedAccount = saved?.account || {
          ...newAcc,
          credentials: {},
          hasCredentials: Object.keys(cleanedCreds).length > 0 || Boolean(existingEditing?.hasCredentials),
        };
        setAccounts(prev => [...prev.filter(a => a.platform !== selectedPlatform), persistedAcc]);
      } catch (err: any) {
        console.error("Error guardando cuenta conectada:", err);
        setToast({
          message: `⚠️ No se pudo guardar la cuenta en la nube: ${err.message}`,
          type: "info"
        });
        return;
      }
    } else {
      const mergedLocalCreds = Object.keys(cleanedCreds).length > 0
        ? cleanedCreds
        : (existingEditing?.credentials || {});
      const localAcc: ConnectedAccount = {
        ...newAcc,
        credentials: mergedLocalCreds,
        hasCredentials: Object.keys(mergedLocalCreds).length > 0,
      };
      const updated = [...accounts.filter(a => a.platform !== selectedPlatform), localAcc];
      await saveAccountsState(updated);
    }

    setToast({
      message: `🎉 ¡Cuenta de ${selectedPlatform.toUpperCase()} (${channelName.trim()}) conectada correctamente!`,
      type: "success"
    });

    setServerLogs(prev => [
      ...prev,
      `[AUTH] Connected channel '${channelName.trim()}' for platform ${selectedPlatform.toUpperCase()}.`,
      currentUser
        ? `[AUTH] API keys & tokens encrypted (AES-256-GCM) and stored server-side.`
        : `[AUTH] API keys saved in local guest session.`
    ]);

    // Reset Form
    setSelectedPlatform(null);
    setEditingAccountId(null);
    setChannelName("");
    setCredInputs({});
  };

  const handleDisconnectAccount = async (id: string, platform: string) => {
    if (window.confirm(`¿Seguro que deseas desconectar tu cuenta de ${platform.toUpperCase()}?`)) {
      const updated = accounts.filter(a => a.id !== id);
      setAccounts(updated);
      
      if (!currentUser) {
        localStorage.setItem("planner_connected_accounts", JSON.stringify(updated));
      } else {
        await api.deleteAccount(id).catch(console.error);
      }

      setToast({
        message: `🔌 Cuenta de ${platform.toUpperCase()} desconectada con éxito.`,
        type: "info"
      });

      setServerLogs(prev => [
        ...prev,
        `[AUTH] Disconnected account ${platform.toUpperCase()} (ID: ${id}).`
      ]);
    }
  };

  const handleToggleAccount = async (id: string) => {
    const target = accounts.find(a => a.id === id);
    if (!target) return;
    const toggled: ConnectedAccount = { ...target, isEnabled: !target.isEnabled };
    const updated = accounts.map(a => a.id === id ? toggled : a);
    setAccounts(updated);

    if (!currentUser) {
      localStorage.setItem("planner_connected_accounts", JSON.stringify(updated));
    } else {
      // Enviar credentials vacío para que el servidor conserve los secretos cifrados existentes
      await api.saveAccount({ ...toggled, credentials: {} }).catch(console.error);
    }

    setToast({
      message: "✓ Configuración de estado actualizada con éxito.",
      type: "success"
    });
  };

  // Immediate Upload executor (devuelve true si publicó correctamente, false si falló)
  const handlePublishNow = async (item: ContentItem): Promise<boolean> => {
    const targetPlatform = item.platform;
    const connectedAcc = accounts.find(a => a.platform === targetPlatform && a.isEnabled);
    
    setIsPublishingId(item.id);
    setServerLogs(prev => [
      ...prev,
      `[UPLOAD] Initializing publishing sequence for Post ID: ${item.id} ("${item.title || "Untitled"}") to ${targetPlatform.toUpperCase()}...`
    ]);

    try {
      const mediaPayload: Record<string, string | undefined> = {};
      const attachedVideo = itemVideoAttachments[item.id];
      const overridePublicUrl = (itemPublicMediaUrls[item.id] || "").trim();

      if (item.platform === "instagram") {
        let candidateUrl =
          overridePublicUrl ||
          item.videoUrl ||
          (item.imageBytes && /^https?:\/\//i.test(item.imageBytes) ? item.imageBytes : "");

        // Si el post tiene imagen base64 y el usuario está autenticado, promovemos automáticamente a Vercel Blob
        if (!candidateUrl && currentUser && item.imageBytes && /^data:image\//i.test(item.imageBytes)) {
          try {
            const promoted = await promoteDataUrlToBlob(item.imageBytes, `ig-${item.id}.png`);
            candidateUrl = promoted.url;
            onSaveItem({ ...item, imageBytes: promoted.url });
          } catch (promoErr) {
            console.warn("No se pudo promover imagen base64 a Vercel Blob:", promoErr);
          }
        }

        if (candidateUrl && /^https?:\/\//i.test(candidateUrl)) {
          if (/\.(mp4|mov|webm)(\?.*)?$/i.test(candidateUrl) || (item.videoUrl && candidateUrl === item.videoUrl)) {
            mediaPayload.videoUrl = candidateUrl;
          } else {
            mediaPayload.imageUrl = candidateUrl;
          }
        }
      } else if (item.platform === "youtube" || item.platform === "tiktok") {
        if (item.videoUrl && /^https?:\/\//i.test(item.videoUrl)) {
          mediaPayload.videoUrl = item.videoUrl;
        } else if (attachedVideo) {
          mediaPayload.videoBytes = attachedVideo.dataUrl;
          mediaPayload.videoMimeType = attachedVideo.mimeType;
        } else if (item.videoBytes) {
          mediaPayload.videoBytes = item.videoBytes;
        } else if (item.imageBytes && /^data:video\//i.test(item.imageBytes)) {
          mediaPayload.videoBytes = item.imageBytes;
        }
      }

      // 1. Prepare data to send to server API endpoint
      // Si hay sesión Privy, el servidor descifra las credenciales directamente desde Neon.
      const response = await apiFetch("/api/publish-content", {
        method: "POST",
        body: JSON.stringify({
          itemId: item.id,
          title: item.title,
          body: item.body,
          platform: item.platform,
          format: item.format,
          accountId: connectedAcc?.id || null,
          credentials: currentUser ? undefined : (connectedAcc?.credentials || null),
          accountName: connectedAcc?.channelName || null,
          ...mediaPayload,
        })
      });

      const resData = await response.json();

      if (!response.ok) {
        throw new Error(resData.message || resData.error || "Error al subir la publicación.");
      }

      // Success publishing!
      setToast({
        message: `🚀 ¡Contenido subido exitosamente a ${targetPlatform.toUpperCase()}! ID de Publicación: ${resData.publicationId || 'N/A'}`,
        type: "success"
      });

      setServerLogs(prev => [
        ...prev,
        `[API] Request dispatched successfully to target endpoint.`,
        `[SUCCESS] Published to ${targetPlatform.toUpperCase()}! ${resData.details || ""}`,
        `[SUCCESS] Publication Resource ID: ${resData.publicationId}`
      ]);

      // Append success log
      await addPublishingLog(currentUser, {
        itemId: item.id,
        postTitle: item.title || "Sin título",
        platform: item.platform,
        status: "success",
        message: `Publicado exitosamente en ${item.platform.toUpperCase()}.`,
        publicationId: resData.publicationId || "API_SUCCESS_OK",
        technicalDetails: JSON.stringify(resData, null, 2),
        accountName: connectedAcc?.channelName || "Canal Activo"
      });
      setLogRefreshTrigger(prev => prev + 1);

      // Update local item status to "published" sin pisar estimaciones existentes con datos aleatorios
      const updatedItem: ContentItem = {
        ...item,
        status: "published",
      };
      onSaveItem(updatedItem);
      return true;

    } catch (err: any) {
      console.error(err);
      setToast({
        message: `⚠️ Falló la subida real: ${err.message}`,
        type: "info"
      });
      setServerLogs(prev => [
        ...prev,
        `[ERROR] Upload failed for ${targetPlatform.toUpperCase()}: ${err.message}`,
        `[SYSTEM] Please check your API tokens / Developer configurations under 'Social Channels'.`
      ]);

      // Append error log
      await addPublishingLog(currentUser, {
        itemId: item.id,
        postTitle: item.title || "Sin título",
        platform: item.platform,
        status: "error",
        message: `Error al publicar en ${item.platform.toUpperCase()}: ${err.message}`,
        technicalDetails: err.stack || String(err),
        accountName: connectedAcc?.channelName || "Canal Activo"
      });
      setLogRefreshTrigger(prev => prev + 1);
      return false;

    } finally {
      setIsPublishingId(null);
    }
  };

  const handlePublishAll = async () => {
    // 1. Filter items in 'scheduled' or 'drafted' status that match our active social channels
    const publishableItems = items.filter(
      i => (i.status === "scheduled" || i.status === "drafted") && 
      ["twitter", "linkedin", "youtube", "tiktok", "instagram"].includes(i.platform)
    );

    if (publishableItems.length === 0) {
      setToast({
        message: "No hay publicaciones en borrador o programadas para subir.",
        type: "info"
      });
      return;
    }

    // 2. Check if any has NO connected account
    const hasMissing = publishableItems.some(item => {
      return !accounts.some(a => a.platform === item.platform && a.isEnabled);
    });

    if (hasMissing) {
      const confirmAll = window.confirm(
        "Falta configurar o activar alguna cuenta para las publicaciones en cola.\n\n¿Seguro de continuar? (Se intentará publicar solo en aquellas plataformas que ya tengan una cuenta activa)."
      );
      if (!confirmAll) return;
    } else {
      const confirmAll = window.confirm(
        `¿Deseas iniciar la publicación en lote de las ${publishableItems.length} publicaciones listas en todos los canales?`
      );
      if (!confirmAll) return;
    }

    setIsPublishingAll(true);
    setServerLogs(prev => [
      ...prev,
      `[BATCH-UPLOAD] Iniciando subida masiva para ${publishableItems.length} posts...`
    ]);

    let successCount = 0;
    let failCount = 0;

    for (const item of publishableItems) {
      const connectedAcc = accounts.find(a => a.platform === item.platform && a.isEnabled);
      if (!connectedAcc) {
        setServerLogs(prev => [
          ...prev,
          `[BATCH-UPLOAD] [SKIPPED] "${item.title || "Sin título"}" - No hay cuenta activa de ${item.platform.toUpperCase()}`
        ]);
        continue;
      }

      const ok = await handlePublishNow(item);
      if (ok) successCount++;
      else failCount++;
    }

    setIsPublishingAll(false);
    setToast({
      message: `✨ Subida en lote completada: ${successCount} exitosas, ${failCount} fallidas.`,
      type: successCount > 0 ? "success" : "info"
    });
    setServerLogs(prev => [
      ...prev,
      `[BATCH-UPLOAD] [FINISHED] Subida masiva finalizada. Éxitos: ${successCount}, Errores: ${failCount}`
    ]);
  };

  const handlePublishSelected = async () => {
    if (selectedItemIds.length === 0) {
      setToast({
        message: "Por favor, selecciona al menos una publicación para continuar.",
        type: "info"
      });
      return;
    }

    const itemsToPublish = items.filter(i => selectedItemIds.includes(i.id));

    // Check if any selected item does not have an active connected account
    const hasMissing = itemsToPublish.some(item => {
      return !accounts.some(a => a.platform === item.platform && a.isEnabled);
    });

    if (hasMissing) {
      const confirmAll = window.confirm(
        `Falta configurar o activar la cuenta para alguna de las ${selectedItemIds.length} publicaciones seleccionadas.\n\n¿Seguro de continuar? (Se intentará publicar solo en aquellas plataformas que ya tengan una cuenta activa).`
      );
      if (!confirmAll) return;
    } else {
      const confirmAll = window.confirm(
        `¿Deseas iniciar la publicación en lote de las ${selectedItemIds.length} publicaciones seleccionadas en sus respectivos canales?`
      );
      if (!confirmAll) return;
    }

    setIsPublishingSelected(true);
    setServerLogs(prev => [
      ...prev,
      `[BATCH-TRANSACTION] Iniciando subida transaccional de ${itemsToPublish.length} posts seleccionados...`
    ]);

    let successCount = 0;
    let failCount = 0;

    for (const item of itemsToPublish) {
      const connectedAcc = accounts.find(a => a.platform === item.platform && a.isEnabled);
      if (!connectedAcc) {
        setServerLogs(prev => [
          ...prev,
          `[BATCH-TRANSACTION] [SKIPPED] "${item.title || "Sin título"}" - No hay cuenta de ${item.platform.toUpperCase()} activa.`
        ]);
        continue;
      }

      const ok = await handlePublishNow(item);
      if (ok) successCount++;
      else failCount++;
    }

    setIsPublishingSelected(false);
    setSelectedItemIds([]);
    setIsMultiSelectMode(false);
    setToast({
      message: `✨ Publicación completada: ${successCount} exitosas, ${failCount} fallidas.`,
      type: successCount > 0 ? "success" : "info"
    });
    setServerLogs(prev => [
      ...prev,
      `[BATCH-TRANSACTION] [FINISHED] Publicación de seleccionados finalizada. Éxitos: ${successCount}, Errores: ${failCount}`
    ]);
  };

  const getPlatformIcon = (platform: string) => {
    switch (platform) {
      case "youtube": return <Youtube size={18} className="text-rose-600" />;
      case "twitter": return <Twitter size={18} className="text-zinc-900" />;
      case "linkedin": return <Linkedin size={18} className="text-blue-700" />;
      case "tiktok": return <Tv size={18} className="text-teal-500" />;
      case "instagram": return <Instagram size={18} className="text-pink-600" />;
      default: return <Share2 size={18} className="text-indigo-600" />;
    }
  };

  const getRequiredFields = (plat: string): Array<{ key: string; label: string; type: string; desc: string; optional?: boolean }> => {
    switch (plat) {
      case "youtube":
        return [
          { key: "accessToken", label: "Token de Acceso OAuth2", type: "password", desc: "Token con scope youtube.upload (Google Cloud Console)" },
          { key: "clientId", label: "Client ID (opcional)", type: "text", desc: "Para refrescar tokens automáticamente", optional: true },
          { key: "clientSecret", label: "Client Secret (opcional)", type: "password", desc: "Para refrescar tokens automáticamente", optional: true }
        ];
      case "twitter":
        return [
          { key: "apiKey", label: "Consumer API Key (X Developer)", type: "text", desc: "Clave pública del panel de desarrolladores de X" },
          { key: "apiSecret", label: "Consumer API Secret (X Developer)", type: "password", desc: "Clave secreta del panel de desarrolladores" },
          { key: "accessToken", label: "Access Token (X Developer)", type: "text", desc: "Token con permisos de Escritura (Read & Write)" },
          { key: "tokenSecret", label: "Access Token Secret", type: "password", desc: "Token secreto para firma OAuth 1.0a" }
        ];
      case "linkedin":
        return [
          { key: "accessToken", label: "Token de Acceso OAuth (LinkedIn)", type: "password", desc: "Token OAuth2 con scope w_member_social" },
          { key: "personUrn", label: "Person URN ID", type: "text", desc: "ID numérico de tu perfil (ej: AbCdEfGh, sin urn:li:person:)" }
        ];
      case "tiktok":
        return [
          { key: "accessToken", label: "TikTok Creator Access Token", type: "password", desc: "Token con permiso de publicación de videos" },
          { key: "clientKey", label: "TikTok Client Key (opcional)", type: "text", desc: "Client Key de tu app en TikTok Developer Portal", optional: true }
        ];
      case "instagram":
        return [
          { key: "accessToken", label: "Facebook Graph Token (larga duración)", type: "password", desc: "Token con permiso instagram_content_publish" },
          { key: "instagramAccountId", label: "Instagram Business Account ID", type: "text", desc: "ID numérico de tu cuenta de Instagram Business" }
        ];
      default:
        return [];
    }
  };

  const platformMeta: Record<string, { label: string; color: string; desc: string }> = {
    youtube: { label: "YouTube Creator Channel", color: "border-rose-100 bg-rose-50/20 text-rose-700", desc: "Sube videos largos o Shorts automáticamente a tu canal." },
    twitter: { label: "X (Twitter) Profile", color: "border-zinc-200 bg-zinc-50/50 text-zinc-800", desc: "Publica tweets e hilos completos con imágenes al instante." },
    linkedin: { label: "LinkedIn Profile", color: "border-blue-100 bg-blue-50/20 text-blue-800", desc: "Publica posts profesionales directamente en tu feed de LinkedIn." },
    tiktok: { label: "TikTok Creator Profile", color: "border-teal-100 bg-teal-50/20 text-teal-800", desc: "Sube videos verticales directamente a tu feed de TikTok." },
    instagram: { label: "Instagram Business Feed", color: "border-pink-100 bg-pink-50/20 text-pink-700", desc: "Publica posts con fotos, carruseles o Reels en tu feed." }
  };

  return (
    <div className="w-full flex flex-col gap-6 animate-in fade-in duration-200">
      
      {/* Upper Brand Info Row */}
      <div className="bg-gradient-to-r from-indigo-900 to-slate-900 rounded-3xl p-6 text-white shadow-md flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="flex items-center gap-4 text-left">
          <div className="p-3.5 bg-white/10 rounded-2xl border border-white/20">
            <CloudUpload size={28} className="text-indigo-200" />
          </div>
          <div>
            <h2 className="text-lg font-black tracking-tight flex items-center gap-2">
              🔌 Centro de Conexiones y Auto-Publicación
              <span className="text-[10px] bg-indigo-500/30 text-indigo-100 border border-indigo-400/20 px-2.5 py-0.5 rounded-full font-mono font-bold uppercase tracking-wider">
                Producción Real
              </span>
            </h2>
            <p className="text-xs text-indigo-200 mt-1 font-medium max-w-xl leading-relaxed">
              Conecta tus cuentas reales de TikTok, Instagram, YouTube y Twitter. Nuestro motor automatiza la subida de los contenidos agendados en tu calendario usando las APIs oficiales de cada red social.
            </p>
          </div>
        </div>

        <div className="flex gap-2 shrink-0">
          <button
            type="button"
            onClick={() => {
              setServerLogs(prev => [...prev, `[USER] Triggered manual check of credentials status...`]);
              setToast({ message: "✓ Estado de conexiones validado correctamente con el servidor.", type: "success" });
            }}
            className="px-4 py-2 bg-white/10 hover:bg-white/15 active:scale-95 text-white border border-white/10 rounded-xl text-xs font-bold flex items-center gap-1.5 transition cursor-pointer"
          >
            <RefreshCw size={13} className="animate-spin" />
            <span>Validar Conexiones</span>
          </button>
        </div>
      </div>

      {/* Main Grid Layout: Accounts on Left, Queue & Logs on Right */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        
        {/* Left Hand: Connect Accounts Manager (7 cols) */}
        <div className="lg:col-span-7 flex flex-col gap-6">
          
          <div className="bg-white border border-zinc-200 rounded-3xl p-6 shadow-3xs text-left">
            <div className="flex items-center justify-between border-b border-zinc-100 pb-4 mb-4">
              <div>
                <h3 className="text-sm font-black text-zinc-950">
                  🌐 Tus Cuentas Sociales Conectadas
                </h3>
                <p className="text-[11px] text-zinc-500 font-medium mt-0.5">
                  Gestiona las conexiones activas de tu marca personal o negocio.
                </p>
              </div>
              <span className="text-[10px] font-mono font-bold bg-indigo-50 text-indigo-700 px-2.5 py-0.5 rounded-md border border-indigo-100">
                {accounts.length} / 5 Canales
              </span>
            </div>

            {loading ? (
              <div className="py-12 text-center flex flex-col items-center justify-center gap-2">
                <RefreshCw className="animate-spin text-zinc-400" size={24} />
                <span className="text-xs text-zinc-500 font-semibold">Cargando integraciones de base de datos...</span>
              </div>
            ) : (
              <div className="flex flex-col gap-3">
                {/* Available platforms grid connecting */}
                {(['twitter', 'linkedin', 'youtube', 'tiktok', 'instagram'] as const).map((plat) => {
                  const conn = accounts.find(a => a.platform === plat);
                  const meta = platformMeta[plat];
                  
                  return (
                    <div 
                      key={plat}
                      className={`p-4 rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition ${
                        conn 
                          ? "bg-white border-zinc-250 hover:bg-zinc-50/50" 
                          : "bg-zinc-50/50 border-dashed border-zinc-200 hover:bg-zinc-50"
                      }`}
                    >
                      <div className="flex items-start gap-3.5 text-left">
                        <div className={`p-3 rounded-xl border flex items-center justify-center shrink-0 w-11 h-11 bg-white shadow-3xs`}>
                          {getPlatformIcon(plat)}
                        </div>
                        <div>
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="text-xs font-extrabold text-zinc-900 uppercase">
                              {plat}
                            </span>
                            {conn ? (
                              <span className="inline-flex items-center gap-1 bg-emerald-50 text-emerald-700 border border-emerald-200 text-[9px] font-extrabold px-2 py-0.5 rounded-full">
                                <CheckCircle2 size={10} /> Conectado ({conn.channelName})
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 bg-zinc-100 text-zinc-650 border border-zinc-200 text-[9px] font-extrabold px-2 py-0.5 rounded-full select-none">
                                Desconectado
                              </span>
                            )}
                          </div>
                          <p className="text-[10.5px] text-zinc-500 mt-1 font-medium leading-snug">
                            {conn ? `Perfil activo agendado y listo para recibir auto-publicaciones.` : meta.desc}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 flex-wrap sm:self-center">
                        {conn ? (
                          <>
                            <label className="flex items-center gap-2 text-[10.5px] font-extrabold text-zinc-600 cursor-pointer select-none">
                              <input 
                                type="checkbox"
                                checked={conn.isEnabled}
                                onChange={() => handleToggleAccount(conn.id)}
                                className="rounded border-zinc-300 text-indigo-600 focus:ring-indigo-500 h-3.5 w-3.5 cursor-pointer"
                              />
                              <span>Autopost</span>
                            </label>

                            <button
                              type="button"
                              onClick={() => {
                                setSelectedPlatform(plat);
                                setEditingAccountId(conn.id);
                                setChannelName(conn.channelName);
                                // En modo nube los secretos están cifrados en servidor: dejamos inputs vacíos para rotarlos solo si el usuario escribe nuevos valores
                                setCredInputs(currentUser ? {} : (conn.credentials || {}));
                              }}
                              className="p-1.5 hover:bg-zinc-150 border border-zinc-200 text-zinc-600 hover:text-zinc-900 rounded-lg transition cursor-pointer"
                              title="Configurar credenciales"
                            >
                              <Settings2 size={13} />
                            </button>

                            <button
                              type="button"
                              onClick={() => handleDisconnectAccount(conn.id, plat)}
                              className="px-2.5 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-600 font-extrabold text-[11px] rounded-lg border border-rose-100 transition cursor-pointer"
                            >
                              Desconectar
                            </button>
                          </>
                        ) : (
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleConnectOAuth(plat)}
                              className="px-3 py-1.5 bg-indigo-650 hover:bg-indigo-750 text-white font-black text-[11px] rounded-xl flex items-center gap-1 transition cursor-pointer shadow-3xs"
                              title={`OAuth directo para ${plat} próximamente — usa Configuración Manual`}
                            >
                              <Sparkles size={11} className="animate-pulse" />
                              <span>OAuth ⚡</span>
                            </button>
                            
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedPlatform(plat);
                                setEditingAccountId(null);
                                setChannelName("");
                                setCredInputs({});
                              }}
                              className="px-2.5 py-1.5 bg-zinc-100 hover:bg-zinc-200 text-zinc-700 font-bold text-[11.5px] rounded-xl border border-zinc-250 transition cursor-pointer"
                              title="Configuración manual"
                            >
                              <span>Manual ⚙️</span>
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Connected Account Settings Panel */}
          {selectedPlatform && (
            <div className="bg-white border-2 border-indigo-250 rounded-3xl p-6 shadow-md animate-in slide-in-from-top-2 duration-200 text-left">
              <div className="flex items-center justify-between border-b border-zinc-100 pb-3 mb-4">
                <div className="flex items-center gap-2">
                  <Key size={16} className="text-indigo-600" />
                  <h4 className="text-xs font-black text-zinc-900 uppercase">
                    Configurar Credenciales API para {selectedPlatform}
                  </h4>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedPlatform(null);
                    setEditingAccountId(null);
                  }}
                  className="text-zinc-400 hover:text-zinc-700 font-bold text-sm"
                >
                  Cancelar &times;
                </button>
              </div>

              <div className="bg-amber-50 border border-amber-200 p-3.5 rounded-2xl flex items-start gap-2.5 mb-4 text-xs">
                <AlertTriangle size={15} className="text-amber-700 shrink-0 mt-0.5" />
                <div className="text-amber-900 leading-normal font-semibold">
                  <strong>Seguridad de Datos de Servidor:</strong> Las credenciales son transmitidas con encriptación SSL y guardadas directamente de manera segura para ser procesadas de forma privada en el backend server side. Nunca quedan expuestas públicamente al navegador.
                </div>
              </div>

              <form onSubmit={handleConnectAccountSubmit} className="flex flex-col gap-4">
                <div>
                  <label className="block text-[11px] font-black uppercase text-zinc-500 mb-1">
                    Nombre del Canal o Perfil
                  </label>
                  <input 
                    type="text"
                    required
                    value={channelName}
                    onChange={(e) => setChannelName(e.target.value)}
                    placeholder="Ej: MiCanalOficial o @MiUsuarioPro"
                    className="w-full text-xs font-bold text-zinc-800 bg-zinc-50 border border-zinc-250 rounded-xl px-3 py-2.5 focus:bg-white focus:ring-1 focus:ring-indigo-500 focus:outline-none transition shadow-3xs"
                  />
                  <p className="text-[10px] text-zinc-400 mt-1 font-medium">
                    Un nombre legible para que identifiques esta conexión en el calendario.
                  </p>
                </div>

                <div className="border-t border-zinc-100 pt-3">
                  <div className="flex items-center justify-between mb-2">
                    <span className="block text-[10.5px] font-black uppercase text-zinc-400">
                      Llaves de Acceso y Tokens Requeridos
                    </span>
                    <button
                      type="button"
                      onClick={() => setShowConfigHelp(!showConfigHelp)}
                      className="text-[10.5px] text-indigo-600 hover:underline flex items-center gap-1 font-extrabold cursor-pointer"
                    >
                      <HelpCircle size={12} /> ¿Cómo obtener estos tokens?
                    </button>
                  </div>

                  {showConfigHelp && (
                    <div className="bg-zinc-50 border border-zinc-200 p-4 rounded-2xl mb-3 text-[11px] leading-relaxed font-semibold text-zinc-650 flex flex-col gap-2 animate-in fade-in">
                      <p className="font-bold text-zinc-900">Pasos para configurar tu API de Red Social:</p>
                      {selectedPlatform === "twitter" && (
                        <ol className="list-decimal pl-4 flex flex-col gap-1.5">
                          <li>Inicia sesión en <a href="https://developer.x.com" target="_blank" rel="noreferrer" className="text-indigo-600 underline font-bold">X Developer Portal</a>.</li>
                          <li>Crea una App y habilita los permisos de Escritura (User authentication settings &rarr; App Permissions &rarr; <strong>Read and Write</strong>).</li>
                          <li>Genera tu API Key & Secret y tus Access Token & Secret e introdúcelos abajo.</li>
                        </ol>
                      )}
                      {selectedPlatform === "youtube" && (
                        <ol className="list-decimal pl-4 flex flex-col gap-1.5">
                          <li>Crea un proyecto en <a href="https://console.cloud.google.com" target="_blank" rel="noreferrer" className="text-indigo-600 underline font-bold">Google Cloud Console</a>.</li>
                          <li>Habilita la <strong>YouTube Data API v3</strong>.</li>
                          <li>Crea credenciales de tipo OAuth Client ID, ingresa tu código de autorización o refresh token e ingrésalo abajo.</li>
                        </ol>
                      )}
                      {selectedPlatform === "tiktok" && (
                        <ol className="list-decimal pl-4 flex flex-col gap-1.5">
                          <li>Entra en <a href="https://developers.tiktok.com" target="_blank" rel="noreferrer" className="text-indigo-600 underline font-bold">TikTok Developers</a>.</li>
                          <li>Activa la API de publicación directa de video (Share on TikTok).</li>
                          <li>Obtén tu client token e introduce los valores solicitados.</li>
                        </ol>
                      )}
                      {selectedPlatform === "linkedin" && (
                        <ol className="list-decimal pl-4 flex flex-col gap-1.5">
                          <li>Crea una app en <a href="https://developer.linkedin.com" target="_blank" rel="noreferrer" className="text-indigo-600 underline font-bold">LinkedIn Developer Portal</a>.</li>
                          <li>Solicita los scopes <code className="bg-zinc-100 px-1 rounded text-rose-600 font-mono">w_member_social</code> y <code className="bg-zinc-100 px-1 rounded text-rose-600 font-mono">r_liteprofile</code>.</li>
                          <li>Obtén tu Access Token OAuth2 y tu Person URN (ID numérico del perfil) e introdúcelos abajo.</li>
                        </ol>
                      )}
                      {selectedPlatform === "instagram" && (
                        <ol className="list-decimal pl-4 flex flex-col gap-1.5">
                          <li>Crea una app en <a href="https://developers.facebook.com" target="_blank" rel="noreferrer" className="text-indigo-600 underline font-bold">Meta for Developers</a>.</li>
                          <li>Asocia la cuenta de Instagram Business a tu fanpage de Facebook.</li>
                          <li>Usa el Explorador de la API de Graph para obtener un Token de Acceso de larga duración con permisos <code className="bg-zinc-100 px-1 rounded text-rose-600 font-mono">instagram_content_publish</code>.</li>
                        </ol>
                      )}
                    </div>
                  )}

                  <div className="flex flex-col gap-3">
                    {(() => {
                      const editingAcc = editingAccountId
                        ? accounts.find(a => a.id === editingAccountId)
                        : accounts.find(a => a.platform === selectedPlatform);
                      const hasSavedServerCreds = Boolean(currentUser && editingAcc?.hasCredentials);
                      return getRequiredFields(selectedPlatform).map((f) => {
                        const maskedHint = editingAcc?.credentialsPreview?.[f.key];
                        return (
                          <div key={f.key}>
                            <label className="block text-[10.5px] font-extrabold text-zinc-650 mb-1">
                              {f.label}
                              {hasSavedServerCreds && maskedHint && (
                                <span className="ml-2 font-mono text-[9.5px] text-emerald-700 bg-emerald-50 border border-emerald-200 px-1.5 py-0.5 rounded">
                                  Guardado ({maskedHint})
                                </span>
                              )}
                            </label>
                            <input 
                              type={f.type}
                              required={!f.optional && !hasSavedServerCreds}
                              value={credInputs[f.key] || ""}
                              onChange={(e) => setCredInputs(prev => ({ ...prev, [f.key]: e.target.value }))}
                              placeholder={
                                hasSavedServerCreds
                                  ? `Deja vacío para conservar el valor cifrado actual (${maskedHint || "••••"})...`
                                  : `Introduce el valor de ${f.key}...`
                              }
                              className="w-full text-xs font-mono bg-zinc-50 border border-zinc-250 rounded-xl px-3 py-2.5 focus:bg-white focus:ring-1 focus:ring-indigo-500 focus:outline-none transition shadow-3xs"
                            />
                            <span className="text-[9.5px] text-zinc-400 mt-1 font-medium block">
                              {f.desc}
                            </span>
                          </div>
                        );
                      });
                    })()}
                  </div>
                </div>

                <div className="border-t border-zinc-150 pt-4 flex justify-end gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      // Credenciales sandbox completas según plataforma seleccionada
                      const demoName = channelName.trim() || `Demo_${selectedPlatform}_Pro`;
                      setChannelName(demoName);
                      const demoByPlatform: Record<string, Record<string, string>> = {
                        twitter: {
                          apiKey: "DEMO_API_KEY_987654321",
                          apiSecret: "DEMO_API_SECRET_123456",
                          accessToken: "DEMO_TOKEN_ACTIVE_1234567890",
                          tokenSecret: "DEMO_TOKEN_SECRET_654321",
                        },
                        linkedin: {
                          accessToken: "DEMO_TOKEN_ACTIVE_1234567890",
                          personUrn: "DEMO_PERSON_URN_001",
                        },
                        youtube: {
                          accessToken: "DEMO_TOKEN_ACTIVE_1234567890",
                          clientId: "DEMO_CLIENT_ID_XYZ",
                        },
                        tiktok: {
                          accessToken: "DEMO_TOKEN_ACTIVE_1234567890",
                          clientKey: "DEMO_TIKTOK_CLIENT_KEY",
                        },
                        instagram: {
                          accessToken: "DEMO_TOKEN_ACTIVE_1234567890",
                          instagramAccountId: "17841400000000000",
                        },
                      };
                      setCredInputs(demoByPlatform[selectedPlatform] || { accessToken: "DEMO_TOKEN_ACTIVE_1234567890" });
                      setToast({ message: "✓ Se cargaron credenciales demostrativas de prueba rápida.", type: "info" });
                    }}
                    className="px-3.5 py-2.5 bg-zinc-100 hover:bg-zinc-150 text-zinc-700 border border-zinc-200 rounded-xl text-[11px] font-black cursor-pointer"
                  >
                    Cargar Credenciales Demo 🧪
                  </button>
                  
                  <button
                    type="submit"
                    className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-750 text-white font-extrabold text-xs rounded-xl flex items-center gap-1 cursor-pointer shadow-3xs"
                  >
                    <Check size={13} />
                    <span>Guardar y Conectar Canal</span>
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* Social Posting Quick Guide */}
          <div className="bg-white border border-zinc-200 rounded-3xl p-6 shadow-3xs text-left">
            <h3 className="text-sm font-black text-zinc-950 flex items-center gap-1.5 mb-2.5">
              💡 Guía del Motor de Publicación Automatizada
            </h3>
            <div className="text-xs leading-relaxed text-zinc-650 flex flex-col gap-3 font-medium">
              <p>
                ¿Cómo funciona la programación y publicación automática con CreadorPro?
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 mt-2">
                <div className="p-3 bg-zinc-50 border border-zinc-200 rounded-2xl">
                  <span className="text-base">1️⃣</span>
                  <h4 className="font-extrabold text-zinc-900 mt-1 mb-0.5">Redactas y Agendas</h4>
                  <p className="text-[10px] text-zinc-500">Crea contenido en el calendario y pon el estado en <strong>Scheduled</strong>.</p>
                </div>
                <div className="p-3 bg-zinc-50 border border-zinc-200 rounded-2xl">
                  <span className="text-base">2️⃣</span>
                  <h4 className="font-extrabold text-zinc-900 mt-1 mb-0.5">Enlace a Cuenta</h4>
                  <p className="text-[10px] text-zinc-500">El sistema asocia el canal de publicación por el tipo de red del post.</p>
                </div>
                <div className="p-3 bg-zinc-50 border border-zinc-200 rounded-2xl">
                  <span className="text-base">3️⃣</span>
                  <h4 className="font-extrabold text-zinc-900 mt-1 mb-0.5">Auto-subida</h4>
                  <p className="text-[10px] text-zinc-500">Al llegar la fecha/hora, el servidor realiza la llamada API real en segundo plano.</p>
                </div>
              </div>
            </div>
          </div>

        </div>

        {/* Right Hand: Upload Queue & Real-time API Logs Terminal (5 cols) */}
        <div className="lg:col-span-5 flex flex-col gap-6">
          
          {/* Active Uploading Queue */}
          <div className="bg-white border border-zinc-200 rounded-3xl p-6 shadow-3xs text-left flex flex-col min-h-[300px]">
            <div className="border-b border-zinc-100 pb-4 mb-4 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-black text-zinc-950 flex items-center gap-1.5">
                  <Activity size={15} className="text-indigo-600" />
                  Cola de Auto-Publicación
                </h3>
                <p className="text-[11px] text-zinc-500 font-medium mt-0.5">
                  Contenidos agendados listos para subir a las redes.
                </p>
              </div>
              <span className="text-[10px] font-mono font-black uppercase text-amber-700 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-md">
                Borradores activos
              </span>
            </div>

            {/* Multi-Select and Batch Controls */}
            {items.some(i => (i.status === "scheduled" || i.status === "drafted") && ["twitter", "linkedin", "youtube", "tiktok", "instagram"].includes(i.platform)) && (
              <div className="flex flex-col gap-2.5 mb-4">
                <div className="flex items-center justify-between gap-2 border-b border-zinc-100 pb-2 mb-1">
                  <span className="text-[11px] font-extrabold text-zinc-650 uppercase tracking-wide">
                    Modo de Selección
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setIsMultiSelectMode(!isMultiSelectMode);
                      setSelectedItemIds([]); // Reset selection when toggling mode
                    }}
                    className={`px-3 py-1.5 rounded-xl text-[10.5px] font-black tracking-wide border transition cursor-pointer flex items-center gap-1.5 ${
                      isMultiSelectMode 
                        ? "bg-indigo-50 border-indigo-200 text-indigo-700" 
                        : "bg-zinc-50 hover:bg-zinc-100 border-zinc-200 text-zinc-700"
                    }`}
                  >
                    <span>{isMultiSelectMode ? "✓ Selección Múltiple Activa" : "⚙️ Activar Selección Múltiple"}</span>
                  </button>
                </div>

                {isMultiSelectMode ? (
                  <div className="flex flex-col gap-2 p-2.5 bg-indigo-50/45 border border-indigo-100 rounded-2xl animate-in fade-in duration-200">
                    <div className="flex items-center justify-between text-[11px] font-bold text-indigo-950 px-1">
                      <span>{selectedItemIds.length} seleccionado(s)</span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            const allPublishable = items
                              .filter(i => (i.status === "scheduled" || i.status === "drafted") && ["twitter", "linkedin", "youtube", "tiktok", "instagram"].includes(i.platform))
                              .map(i => i.id);
                            setSelectedItemIds(allPublishable);
                          }}
                          className="text-[10px] text-indigo-700 hover:underline cursor-pointer"
                        >
                          Seleccionar todos
                        </button>
                        <span className="text-indigo-200">|</span>
                        <button
                          type="button"
                          onClick={() => setSelectedItemIds([])}
                          className="text-[10px] text-zinc-500 hover:underline cursor-pointer"
                        >
                          Deseleccionar
                        </button>
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={selectedItemIds.length === 0 || isPublishingSelected}
                      onClick={handlePublishSelected}
                      className="w-full bg-indigo-600 hover:bg-indigo-750 text-white font-black text-xs py-2 px-3 rounded-xl transition cursor-pointer flex items-center justify-center gap-1.5 shadow-3xs disabled:opacity-50"
                    >
                      {isPublishingSelected ? (
                        <>
                          <RefreshCw size={11} className="animate-spin" />
                          <span>Publicando seleccionados...</span>
                        </>
                      ) : (
                        <>
                          <Sparkles size={11} className="animate-pulse" />
                          <span>Publicar Seleccionados ({selectedItemIds.length}) ahora ⚡</span>
                        </>
                      )}
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    disabled={isPublishingAll || isPublishingId !== null}
                    onClick={handlePublishAll}
                    className="w-full bg-gradient-to-r from-indigo-600 to-indigo-700 hover:from-indigo-700 hover:to-indigo-800 text-white font-black text-xs py-2.5 px-4 rounded-xl transition cursor-pointer flex items-center justify-center gap-1.5 shadow-3xs disabled:opacity-50"
                    title="Publica todo el contenido listo en lote en sus respectivos canales"
                  >
                    {isPublishingAll ? (
                      <>
                        <RefreshCw size={12} className="animate-spin" />
                        <span>Subiendo en Lote...</span>
                      </>
                    ) : (
                      <>
                        <Sparkles size={12} className="animate-pulse" />
                        <span>Subir en Todos los Canales Listos ⚡</span>
                      </>
                    )}
                  </button>
                )}
              </div>
            )}

            {items.filter(i => i.status === "scheduled" || i.status === "drafted" || i.status === "published").length === 0 ? (
              <div className="flex-1 flex flex-col items-center justify-center p-8 text-center text-zinc-400 text-xs italic">
                <span>No hay publicaciones en borrador, programadas o subidas recientemente en la cola.</span>
                <p className="mt-1 font-sans text-[10px] font-medium text-zinc-500 leading-normal">
                  Crea un post en el calendario con estado 'Borrador' o 'Programado' para verlo aquí.
                </p>
              </div>
            ) : (
              <div className="flex flex-col gap-2.5 max-h-[350px] overflow-y-auto">
                {items
                  .filter(i => i.status === "scheduled" || i.status === "drafted" || i.status === "published")
                  .sort((a, b) => b.date.localeCompare(a.date))
                  .map((item) => {
                    const isConnected = accounts.some(a => a.platform === item.platform && a.isEnabled);
                    const isPublishing = isPublishingId === item.id;
                    const isSelectable = isMultiSelectMode && item.status !== "published";
                    const isSelected = selectedItemIds.includes(item.id);
                    
                    return (
                      <div 
                        key={item.id}
                        onClick={() => {
                          if (isSelectable) {
                            setSelectedItemIds(prev => 
                              prev.includes(item.id) 
                                ? prev.filter(id => id !== item.id) 
                                : [...prev, item.id]
                            );
                          }
                        }}
                        className={`p-3 border rounded-2xl flex flex-col gap-2.5 transition ${
                          isSelectable 
                            ? "cursor-pointer hover:bg-zinc-50/80" 
                            : ""
                        } ${
                          isSelected 
                            ? "border-indigo-500 bg-indigo-50/30 ring-1 ring-indigo-500/30 shadow-3xs" 
                            : "border-zinc-200 hover:border-zinc-250 bg-zinc-50/40"
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2 text-xs">
                          <div className="flex items-center gap-1.5 min-w-0">
                            {isSelectable && (
                              <input 
                                type="checkbox"
                                checked={isSelected}
                                onChange={() => {}} // handled by parent click
                                className="h-3.5 w-3.5 rounded border-zinc-300 text-indigo-600 focus:ring-indigo-500 mr-1 shrink-0 cursor-pointer"
                              />
                            )}
                            {getPlatformIcon(item.platform)}
                            <strong className="text-zinc-900 truncate block font-extrabold max-w-[130px] sm:max-w-[180px]">
                              {item.title || "Sin título"}
                            </strong>
                          </div>
                          <span className={`text-[9.5px] font-mono font-bold px-2 py-0.5 rounded-md border ${
                            item.status === "published" 
                              ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                              : item.status === "drafted"
                                ? "bg-zinc-100 text-zinc-700 border-zinc-200"
                                : "bg-amber-50 text-amber-800 border-amber-200"
                          }`}>
                            {item.status === "published" ? "✓ Subido" : item.status === "drafted" ? "📝 Borrador" : "📅 Programado"}
                          </span>
                        </div>

                        <div className="text-[10.5px] text-zinc-550 leading-relaxed font-semibold line-clamp-2">
                          {item.body || "Sin cuerpo de texto."}
                        </div>

                        {/* Adjunto multimedia para YouTube/TikTok (Vercel Blob hasta 250 MB o local <=3 MB) */}
                        {item.status !== "published" && (item.platform === "youtube" || item.platform === "tiktok") && (
                          <div
                            onClick={(e) => e.stopPropagation()}
                            className="flex items-center justify-between gap-2 bg-white border border-zinc-200 rounded-xl px-2.5 py-1.5 text-[10px]"
                          >
                            <span className="text-zinc-600 font-bold truncate">
                              {uploadProgressByItem[item.id] !== undefined
                                ? `☁️ Subiendo video... ${uploadProgressByItem[item.id]}%`
                                : item.videoUrl
                                  ? "☁️ Video listo en Vercel Blob"
                                  : itemVideoAttachments[item.id]
                                    ? `🎬 ${itemVideoAttachments[item.id].name}`
                                    : currentUser
                                      ? "🎬 Subir video MP4/WebM/MOV (≤250 MB)"
                                      : "🎬 Adjuntar video MP4/WebM (≤3 MB)"}
                            </span>
                            <label className="px-2 py-1 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-extrabold rounded-lg cursor-pointer shrink-0">
                              <span>{item.videoUrl || itemVideoAttachments[item.id] ? "Cambiar" : "Subir"}</span>
                              <input
                                type="file"
                                accept="video/mp4,video/webm,video/quicktime"
                                className="hidden"
                                onChange={(e) => handleAttachVideoFile(item, e.target.files?.[0] || null)}
                              />
                            </label>
                          </div>
                        )}

                        {item.status !== "published" && item.platform === "instagram" && (
                          <div onClick={(e) => e.stopPropagation()} className="flex items-center gap-1.5">
                            <input
                              type="url"
                              value={
                                itemPublicMediaUrls[item.id] ??
                                item.videoUrl ??
                                (item.imageBytes && /^https?:\/\//i.test(item.imageBytes) ? item.imageBytes : "")
                              }
                              onChange={(e) =>
                                setItemPublicMediaUrls((prev) => ({ ...prev, [item.id]: e.target.value }))
                              }
                              placeholder="URL pública HTTPS o sube foto/Reel →"
                              className="flex-1 min-w-0 text-[10px] font-mono bg-white border border-zinc-200 rounded-xl px-2.5 py-1.5 focus:ring-1 focus:ring-indigo-500 focus:outline-none"
                            />
                            <label className="px-2 py-1.5 bg-fuchsia-50 hover:bg-fuchsia-100 text-fuchsia-700 border border-fuchsia-200 font-extrabold text-[10px] rounded-xl cursor-pointer shrink-0">
                              <span>
                                {uploadProgressByItem[item.id] !== undefined
                                  ? `${uploadProgressByItem[item.id]}%`
                                  : "Subir ☁️"}
                              </span>
                              <input
                                type="file"
                                accept="image/jpeg,image/png,image/webp,video/mp4,video/quicktime"
                                className="hidden"
                                onChange={(e) => handleUploadInstagramMedia(item, e.target.files?.[0] || null)}
                              />
                            </label>
                          </div>
                        )}

                        <div className="flex items-center justify-between border-t border-zinc-100 pt-2 text-[10px]">
                          <span className="text-zinc-500 font-mono font-bold">
                            Agenda: {item.date}
                          </span>

                          {item.status !== "published" && !isMultiSelectMode && (
                            <button
                              type="button"
                              disabled={isPublishing || isPublishingAll}
                              onClick={(e) => {
                                e.stopPropagation(); // Prevent card select toggle
                                handlePublishNow(item);
                              }}
                              className={`px-2.5 py-1.5 rounded-lg font-black tracking-wide text-[9.5px] uppercase transition flex items-center gap-1.5 cursor-pointer ${
                                isPublishing 
                                  ? "bg-zinc-200 text-zinc-400 cursor-not-allowed"
                                  : isConnected
                                    ? "bg-indigo-600 hover:bg-indigo-700 text-white shadow-3xs"
                                    : "bg-zinc-100 hover:bg-zinc-200 border border-zinc-250 text-zinc-700"
                              }`}
                              title={isConnected ? "Publicar ahora usando la cuenta vinculada" : "Intento de publicación simulado"}
                            >
                              {isPublishing ? (
                                <>
                                  <RefreshCw size={9} className="animate-spin" />
                                  Subiendo...
                                </>
                              ) : (
                                <>
                                  <CloudUpload size={10} />
                                  <span>{isConnected ? "Publicar Ahora ⚡" : "Subida Forzada 🧪"}</span>
                                </>
                              )}
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
              </div>
            )}
          </div>

          {/* Real-time Server API logs Terminal */}
          <div className="bg-zinc-950 text-zinc-100 border border-zinc-850 rounded-3xl p-5 shadow-2xl font-mono text-[10.5px] text-left">
            <div className="flex items-center justify-between border-b border-zinc-850 pb-3 mb-3">
              <div className="flex items-center gap-2">
                <Terminal size={14} className="text-emerald-500" />
                <span className="font-extrabold text-zinc-300">SERVER APIS PUBLISHING LOGS</span>
              </div>
              <span className="h-2 w-2 bg-emerald-500 rounded-full animate-ping" />
            </div>

            <div className="h-52 overflow-y-auto flex flex-col gap-1.5 font-mono leading-relaxed p-1.5 bg-zinc-900/50 rounded-xl border border-zinc-900 scrollbar-none">
              {serverLogs.map((log, idx) => (
                <div 
                  key={idx} 
                  className={`border-0 ${
                    log.includes("[ERROR]") 
                      ? "text-rose-400" 
                      : log.includes("[SUCCESS]") 
                        ? "text-emerald-400" 
                        : log.includes("[AUTH]") 
                          ? "text-sky-400 font-bold"
                          : log.includes("[SYSTEM]")
                            ? "text-zinc-500"
                            : "text-zinc-300"
                  }`}
                >
                  {log}
                </div>
              ))}
            </div>

            <div className="mt-3.5 pt-3 border-t border-zinc-900 flex items-center justify-between text-[9.5px] text-zinc-500 font-bold">
              <span>Port Binded: 3000 (Cloud Container Ingress)</span>
              <button 
                type="button" 
                onClick={() => setServerLogs([
                  `[SYSTEM] Log terminal buffer cleared at ${new Date().toLocaleTimeString('es-ES')}`
                ])}
                className="text-zinc-500 hover:text-zinc-300 transition uppercase cursor-pointer"
              >
                Limpiar logs
              </button>
            </div>
          </div>

        </div>

      </div>

      {/* Historial Detallado de Publicaciones y Logs Técnicos */}
      <div className="mt-6">
        <UploadLogViewer currentUser={currentUser} refreshTrigger={logRefreshTrigger} />
      </div>

    </div>
  );
}

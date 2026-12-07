import { publishToTwitter, type TwitterCredentials } from "./twitter.js";
import { publishToLinkedIn, type LinkedInCredentials } from "./linkedin.js";
import { publishToYouTube, type YouTubeCredentials } from "./youtube.js";
import { publishToInstagram, type InstagramCredentials } from "./instagram.js";
import { publishToTikTok, type TikTokCredentials } from "./tiktok.js";

export interface SocialPublishInput {
  platform: string;
  title?: string;
  body: string;
  format?: string;
  accountName?: string | null;
  credentials: Record<string, any> | null;
  videoBytes?: string;
  videoMimeType?: string;
  imageUrl?: string;
  videoUrl?: string;
  /** Permite respuesta sandbox cuando el token incluye `DEMO_` (true en manual, false en cron). */
  allowDemo?: boolean;
}

export interface SocialPublishOutcome {
  publicationId: string;
  url?: string;
  details: string;
  isDemo?: boolean;
}

export function isDemoCredentials(credentials: Record<string, any> | null | undefined): boolean {
  if (!credentials || typeof credentials !== "object") return false;
  return Object.values(credentials).some(
    (v) => typeof v === "string" && v.includes("DEMO_")
  );
}

/**
 * Motor único de publicación social compartido por `/api/publish-content` y `/api/cron/publish-due`.
 */
export async function publishToSocialPlatform(
  input: SocialPublishInput
): Promise<SocialPublishOutcome> {
  const { platform, title, body, format, accountName, credentials, allowDemo = true } = input;

  if (!credentials || Object.keys(credentials).length === 0) {
    throw new Error(
      `Falta configurar las credenciales API para ${platform.toUpperCase()}. Por favor conéctate al canal en la sección de Conexiones.`
    );
  }

  const demoPubId = `pub-${platform}-${Math.floor(Math.random() * 900000) + 100000}`;

  if (platform === "twitter") {
    const { apiKey, apiSecret, accessToken, tokenSecret } = credentials;
    if (!apiKey || !apiSecret || !accessToken || !tokenSecret) {
      throw new Error(
        "Credenciales incompletas para X (Twitter). Se requieren apiKey, apiSecret, accessToken y tokenSecret con permisos de Escritura."
      );
    }
    if (allowDemo && String(accessToken).includes("DEMO_")) {
      return {
        publicationId: demoPubId,
        details: `Publicado en perfil sandbox de pruebas de X (${accountName || "@UserDemo"}).`,
        isDemo: true,
      };
    }
    return publishToTwitter(credentials as TwitterCredentials, {
      text: body || "",
      isThread: format === "thread",
    });
  }

  if (platform === "linkedin") {
    const { accessToken, personUrn } = credentials;
    if (!accessToken || !personUrn) {
      throw new Error(
        "Credenciales incompletas para LinkedIn. Se requieren accessToken y personUrn."
      );
    }
    if (allowDemo && String(accessToken).includes("DEMO_")) {
      return {
        publicationId: demoPubId,
        details: `Publicado en perfil sandbox de pruebas de LinkedIn (${accountName || "Demo"}).`,
        isDemo: true,
      };
    }
    return publishToLinkedIn(credentials as LinkedInCredentials, {
      text: body || "",
    });
  }

  if (platform === "youtube") {
    const { accessToken } = credentials;
    if (!accessToken) {
      throw new Error(
        "Se requiere un 'accessToken' (OAuth2 Token) válido para subir videos a YouTube."
      );
    }
    if (allowDemo && String(accessToken).includes("DEMO_")) {
      return {
        publicationId: demoPubId,
        details: `Video/Short subido a canal sandbox de YouTube (${accountName || "Canal de Prueba"}).`,
        isDemo: true,
      };
    }
    if (!input.videoUrl && !input.videoBytes) {
      throw new Error(
        "YouTube requiere 'videoUrl' (Vercel Blob) o 'videoBytes' (base64) para subir un video."
      );
    }
    return publishToYouTube(credentials as YouTubeCredentials, {
      title: title || "Video sin título",
      description: body || "",
      videoUrl: input.videoUrl,
      videoBytes: input.videoBytes,
      mimeType: input.videoMimeType || "video/mp4",
      privacyStatus: "private",
    });
  }

  if (platform === "tiktok") {
    const { accessToken } = credentials;
    if (!accessToken) {
      throw new Error(
        "Se requiere el 'accessToken' de TikTok Creator API para la subida de videos."
      );
    }
    if (allowDemo && String(accessToken).includes("DEMO_")) {
      return {
        publicationId: demoPubId,
        details: `Vídeo enviado al panel de creador de TikTok (${accountName || "TikTokDemo"}).`,
        isDemo: true,
      };
    }
    if (!input.videoUrl && !input.videoBytes) {
      throw new Error(
        "TikTok requiere 'videoUrl' (Vercel Blob) o 'videoBytes' (base64) para subir un video."
      );
    }
    return publishToTikTok(credentials as TikTokCredentials, {
      title: title || "Video sin título",
      description: body || "",
      videoUrl: input.videoUrl,
      videoBytes: input.videoBytes,
      mimeType: input.videoMimeType || "video/mp4",
      privacyLevel: "SELF_ONLY",
    });
  }

  if (platform === "instagram") {
    const { accessToken, instagramAccountId } = credentials;
    if (!accessToken || !instagramAccountId) {
      throw new Error(
        "Se requiere el 'accessToken' de Facebook Graph y el 'instagramAccountId' para publicar en Instagram Business."
      );
    }
    if (allowDemo && String(accessToken).includes("DEMO_")) {
      return {
        publicationId: demoPubId,
        details: `Imagen/Carrete publicado en perfil de pruebas de Instagram (${accountName || "InstaDemo"}).`,
        isDemo: true,
      };
    }
    if (!input.imageUrl && !input.videoUrl) {
      throw new Error(
        "Instagram requiere 'imageUrl' o 'videoUrl' (URL pública HTTPS accesible desde internet)."
      );
    }
    return publishToInstagram(credentials as InstagramCredentials, {
      caption: body || "",
      imageUrl: input.imageUrl,
      videoUrl: input.videoUrl,
    });
  }

  if (allowDemo) {
    return {
      publicationId: demoPubId,
      details: `Publicado de forma simulada en ${platform.toUpperCase()} para el canal '${accountName || "General"}'.`,
      isDemo: true,
    };
  }

  throw new Error(`Plataforma '${platform}' no soportada para publicación automática.`);
}

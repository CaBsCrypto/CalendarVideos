/**
 * Publicación real en LinkedIn mediante la API clásica UGC Posts.
 * Requiere un token OAuth2 de LinkedIn con el scope `w_member_social`.
 */

/** Endpoint de la API clásica de LinkedIn para crear publicaciones UGC. */
const LINKEDIN_UGC_POSTS_URL = "https://api.linkedin.com/v2/ugcPosts";

/** Prefijo URN que LinkedIn asigna a las personas. */
const PERSON_URN_PREFIX = "urn:li:person:";

export interface LinkedInCredentials {
  accessToken: string; // Token OAuth2 de LinkedIn con scope w_member_social
  personUrn: string; // URN numérico de la persona, ej: "AbCdEfGh" (solo el id, sin "urn:li:person:")
}

export interface PublishResult {
  publicationId: string;
  url?: string;
  details: string;
}

/**
 * Normaliza el identificador de persona: acepta tanto el id suelto
 * ("AbCdEfGh") como el URN completo ("urn:li:person:AbCdEfGh")
 * y devuelve únicamente el id.
 */
function normalizePersonId(personUrn: string): string {
  const trimmed = personUrn.trim();
  if (trimmed.toLowerCase().startsWith(PERSON_URN_PREFIX)) {
    return trimmed.slice(PERSON_URN_PREFIX.length);
  }
  return trimmed;
}

/**
 * Lee el cuerpo de una respuesta no-2xx de LinkedIn y extrae un detalle
 * legible del error (formato habitual Rest.li: { message, status, ... }).
 */
async function readLinkedInError(response: Response): Promise<string> {
  const raw = await response.text().catch(() => "");
  if (!raw) return "sin detalle en el cuerpo de la respuesta";

  try {
    const parsed = JSON.parse(raw);
    const message =
      (typeof parsed?.message === "string" && parsed.message) ||
      (typeof parsed?.error_description === "string" && parsed.error_description) ||
      (typeof parsed?.error === "string" && parsed.error) ||
      null;
    if (message) return message;
  } catch {
    // No era JSON: se devuelve el texto plano (recortado) más abajo
  }

  return raw.length > 500 ? `${raw.slice(0, 500)}…` : raw;
}

/**
 * Publica un post de texto en el perfil personal de LinkedIn del usuario.
 *
 * Usa la API clásica UGC: POST https://api.linkedin.com/v2/ugcPosts
 * El id del recurso creado llega en el header `x-restli-id` (o en el body).
 */
export async function publishToLinkedIn(
  credentials: LinkedInCredentials,
  options: { text: string }
): Promise<PublishResult> {
  // ── Validación de credenciales y entrada ──
  if (!credentials || typeof credentials.accessToken !== "string" || !credentials.accessToken.trim()) {
    throw new Error(
      "Credenciales de LinkedIn inválidas: falta el accessToken (token OAuth2 con scope w_member_social)."
    );
  }
  if (typeof credentials.personUrn !== "string" || !credentials.personUrn.trim()) {
    throw new Error(
      "Credenciales de LinkedIn inválidas: falta el personUrn (ID numérico del miembro)."
    );
  }

  const personId = normalizePersonId(credentials.personUrn);
  if (!personId) {
    throw new Error(
      "Credenciales de LinkedIn inválidas: el personUrn quedó vacío tras normalizarlo."
    );
  }

  const text = (options?.text ?? "").trim();
  if (!text) {
    throw new Error("El texto de la publicación de LinkedIn no puede estar vacío.");
  }

  // ── Cuerpo de la petición según el formato UGC clásico ──
  const payload = {
    author: `${PERSON_URN_PREFIX}${personId}`,
    lifecycleState: "PUBLISHED",
    specificContent: {
      "com.linkedin.ugc.ShareContent": {
        shareCommentary: { text },
        shareMediaCategory: "NONE"
      }
    },
    visibility: {
      "com.linkedin.ugc.MemberNetworkVisibility": "PUBLIC"
    }
  };

  // ── Llamada real a la API de LinkedIn ──
  const response = await fetch(LINKEDIN_UGC_POSTS_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${credentials.accessToken.trim()}`,
      "X-Restli-Protocol-Version": "2.0.0",
      "Content-Type": "application/json"
    },
    body: JSON.stringify(payload)
  });

  if (!response.ok) {
    const detail = await readLinkedInError(response);
    throw new Error(`LinkedIn rechazó la publicación (HTTP ${response.status}): ${detail}`);
  }

  // ── Extracción del identificador de la publicación ──
  // LinkedIn devuelve el id del recurso creado en el header `x-restli-id`;
  // si no está presente, se intenta leer del cuerpo JSON ({ id: "urn:li:ugcPost:..." }).
  let publicationId = response.headers.get("x-restli-id") ?? "";
  if (!publicationId) {
    try {
      const body = await response.json();
      if (body && typeof body.id === "string") {
        publicationId = body.id;
      }
    } catch {
      // Cuerpo vacío o no-JSON: el id quedará como cadena vacía y se reporta abajo
    }
  }

  if (!publicationId) {
    throw new Error(
      "LinkedIn aceptó la publicación pero no devolvió su identificador (header x-restli-id ausente)."
    );
  }

  // ── URL pública del post (solo si el id es un URN de share/ugcPost conocido) ──
  let url: string | undefined;
  if (/^urn:li:(share|ugcPost):.+$/i.test(publicationId)) {
    url = `https://www.linkedin.com/feed/update/${publicationId}`;
  }

  return {
    publicationId,
    url,
    details: `Publicación de texto creada en LinkedIn como ${publicationId} (autor ${PERSON_URN_PREFIX}${personId}, visibilidad PUBLIC).`
  };
}

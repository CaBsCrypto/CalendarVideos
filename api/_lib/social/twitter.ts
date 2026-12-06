import { createHmac } from "node:crypto";
import OAuth from "oauth-1.0a";

const TWITTER_API_BASE = "https://api.twitter.com/2";
const MAX_TWEET_LEN = 280;

export interface TwitterCredentials {
  apiKey: string;
  apiSecret: string;
  accessToken: string;
  tokenSecret: string;
}

export interface PublishResult {
  publicationId: string;
  url?: string;
  details: string;
}

interface TweetPayload {
  text: string;
  reply?: { in_reply_to_tweet_id: string };
}

/**
 * Genera el header OAuth 1.0a para Twitter API v2.
 * IMPORTANTE: para peticiones JSON (Content-Type: application/json),
 * los parámetros del body NO deben incluirse en la firma OAuth 1.0a;
 * solo URL y método HTTP (y query params si existieran).
 */
export function buildTwitterAuthHeader(
  credentials: TwitterCredentials,
  request: { url: string; method: string }
): string {
  const oauth = new OAuth({
    consumer: { key: credentials.apiKey, secret: credentials.apiSecret },
    signature_method: "HMAC-SHA1",
    hash_function: (baseString: string, key: string) =>
      createHmac("sha1", key).update(baseString).digest("base64"),
  });
  const token = { key: credentials.accessToken, secret: credentials.tokenSecret };
  const auth = oauth.authorize({ url: request.url, method: request.method }, token);
  return oauth.toHeader(auth).Authorization;
}

/**
 * Divide un texto largo o con marcadores de hilo (`[1/5]`, `1/`, `1/5`) en
 * tweets individuales <= 280 caracteres.
 */
export function splitTwitterThread(rawText: string, forceSplit = false): string[] {
  const text = (rawText || "").trim();
  if (!text) return [];

  // 1) Detectar bloques marcados explícitamente con [1/X], 1/X o 1/ al inicio de línea
  const markerRegex = /(?=(?:^|\n)\s*(?:\[\d+\/\d+\]|\d+\/\d+\s|\d+\/\s))/g;
  const markedChunks = text
    .split(markerRegex)
    .map((c) => c.trim())
    .filter(Boolean);

  if (markedChunks.length > 1) {
    return markedChunks.flatMap((chunk) => splitOversizedTweet(chunk));
  }

  // 2) Si no hay marcadores explícitos pero es un hilo o supera 280 chars, dividir por párrafos
  if (forceSplit || text.length > MAX_TWEET_LEN) {
    const paragraphs = text
      .split(/\n{2,}/)
      .map((p) => p.trim())
      .filter(Boolean);

    if (paragraphs.length > 1) {
      const grouped: string[] = [];
      let current = "";
      for (const p of paragraphs) {
        const candidate = current ? `${current}\n\n${p}` : p;
        if (candidate.length <= MAX_TWEET_LEN) {
          current = candidate;
        } else {
          if (current) grouped.push(current);
          if (p.length <= MAX_TWEET_LEN) {
            current = p;
          } else {
            grouped.push(...splitOversizedTweet(p));
            current = "";
          }
        }
      }
      if (current) grouped.push(current);
      return grouped;
    }

    return splitOversizedTweet(text);
  }

  return [text];
}

function splitOversizedTweet(chunk: string): string[] {
  if (chunk.length <= MAX_TWEET_LEN) return [chunk];
  const words = chunk.split(/\s+/);
  const parts: string[] = [];
  let current = "";

  for (const word of words) {
    if (word.length > MAX_TWEET_LEN) {
      if (current) {
        parts.push(current);
        current = "";
      }
      for (let i = 0; i < word.length; i += MAX_TWEET_LEN) {
        parts.push(word.slice(i, i + MAX_TWEET_LEN));
      }
      continue;
    }
    const candidate = current ? `${current} ${word}` : word;
    if (candidate.length <= MAX_TWEET_LEN) {
      current = candidate;
    } else {
      if (current) parts.push(current);
      current = word;
    }
  }
  if (current) parts.push(current);
  return parts;
}

async function sendTweet(
  credentials: TwitterCredentials,
  payload: TweetPayload
): Promise<string> {
  const url = `${TWITTER_API_BASE}/tweets`;
  const authHeader = buildTwitterAuthHeader(credentials, { url, method: "POST" });

  const res = await fetch(url, {
    method: "POST",
    headers: {
      Authorization: authHeader,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });

  if (!res.ok) {
    const detail = await res.text().catch(() => "sin detalle");
    throw new Error(`Twitter rechazó la publicación (HTTP ${res.status}): ${detail.slice(0, 500)}`);
  }

  const data = await res.json();
  const tweetId: string = data?.data?.id;
  if (!tweetId) {
    throw new Error("Twitter no devolvió un id de tweet en la respuesta");
  }
  return tweetId;
}

export async function publishToTwitter(
  credentials: TwitterCredentials,
  options: { text: string; thread?: string[]; isThread?: boolean }
): Promise<PublishResult> {
  if (!credentials?.apiKey || !credentials?.apiSecret || !credentials?.accessToken || !credentials?.tokenSecret) {
    throw new Error(
      "Credenciales de Twitter incompletas. Se requieren apiKey, apiSecret, accessToken y tokenSecret."
    );
  }

  const explicitThread = options?.thread?.map((t) => t.trim()).filter(Boolean) ?? [];
  const rawText = (options?.text ?? "").trim();

  let allPosts: string[];
  if (explicitThread.length > 0) {
    allPosts = rawText
      ? [...splitTwitterThread(rawText, false), ...explicitThread.flatMap((t) => splitOversizedTweet(t))]
      : explicitThread.flatMap((t) => splitOversizedTweet(t));
  } else {
    allPosts = splitTwitterThread(rawText, Boolean(options?.isThread));
  }

  if (allPosts.length === 0) {
    throw new Error("El texto de la publicación de Twitter no puede estar vacío.");
  }

  if (allPosts.length === 1) {
    const tweetId = await sendTweet(credentials, { text: allPosts[0] });
    return {
      publicationId: tweetId,
      url: `https://x.com/i/status/${tweetId}`,
      details: `Tweet publicado con id ${tweetId}.`,
    };
  }

  const tweetIds: string[] = [];
  for (let i = 0; i < allPosts.length; i++) {
    const payload: TweetPayload =
      i === 0
        ? { text: allPosts[i] }
        : { text: allPosts[i], reply: { in_reply_to_tweet_id: tweetIds[tweetIds.length - 1] } };
    const id = await sendTweet(credentials, payload);
    tweetIds.push(id);
  }

  return {
    publicationId: tweetIds[0],
    url: `https://x.com/i/status/${tweetIds[0]}`,
    details: `Hilo de ${tweetIds.length} tweets publicado. Primer tweet: ${tweetIds[0]}.`,
  };
}

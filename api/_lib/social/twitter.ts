import { createHmac } from "node:crypto";
import OAuth from "oauth-1.0a";

const TWITTER_API_BASE = "https://api.twitter.com/2";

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

function buildAuthHeader(
  credentials: TwitterCredentials,
  request: { url: string; method: string; data?: Record<string, any> }
): string {
  const oauth = new OAuth({
    consumer: { key: credentials.apiKey, secret: credentials.apiSecret },
    signature_method: "HMAC-SHA1",
    hash_function: (baseString: string, key: string) =>
      createHmac("sha1", key).update(baseString).digest("base64"),
  });
  const token = { key: credentials.accessToken, secret: credentials.tokenSecret };
  const auth = oauth.authorize(
    { url: request.url, method: request.method, data: request.data },
    token
  );
  return oauth.toHeader(auth).Authorization;
}

async function postTweet(credentials: TwitterCredentials, text: string): Promise<string> {
  const url = `${TWITTER_API_BASE}/tweets`;
  const body = { text };
  const authHeader = buildAuthHeader(credentials, { url, method: "POST", data: body });

  const res = await fetch(url, {
    method: "POST",
    headers: {
      Authorization: authHeader,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const detail = await res.text().catch(() => "sin detalle");
    throw new Error(`Twitter rechazó el tweet (HTTP ${res.status}): ${detail.slice(0, 500)}`);
  }

  const data = await res.json();
  const tweetId: string = data?.data?.id;
  if (!tweetId) {
    throw new Error("Twitter no devolvió un id de tweet en la respuesta");
  }
  return tweetId;
}

async function postReply(
  credentials: TwitterCredentials,
  text: string,
  inReplyToTweetId: string
): Promise<string> {
  const url = `${TWITTER_API_BASE}/tweets`;
  const body: TweetPayload = { text, reply: { in_reply_to_tweet_id: inReplyToTweetId } };
  const authHeader = buildAuthHeader(credentials, { url, method: "POST", data: body });

  const res = await fetch(url, {
    method: "POST",
    headers: {
      Authorization: authHeader,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const detail = await res.text().catch(() => "sin detalle");
    throw new Error(`Twitter rechazó el reply (HTTP ${res.status}): ${detail.slice(0, 500)}`);
  }

  const data = await res.json();
  const tweetId: string = data?.data?.id;
  if (!tweetId) {
    throw new Error("Twitter no devolvió un id de reply en la respuesta");
  }
  return tweetId;
}

export async function publishToTwitter(
  credentials: TwitterCredentials,
  options: { text: string; thread?: string[] }
): Promise<PublishResult> {
  if (!credentials?.apiKey || !credentials?.apiSecret || !credentials?.accessToken || !credentials?.tokenSecret) {
    throw new Error(
      "Credenciales de Twitter incompletas. Se requieren apiKey, apiSecret, accessToken y tokenSecret."
    );
  }

  const text = (options?.text ?? "").trim();
  const thread = options?.thread?.filter((t) => t.trim().length > 0) ?? [];
  const allPosts = text ? [text, ...thread] : thread;

  if (allPosts.length === 0) {
    throw new Error("El texto de la publicación de Twitter no puede estar vacío.");
  }

  if (allPosts.length === 1) {
    const tweetId = await postTweet(credentials, allPosts[0]);
    return {
      publicationId: tweetId,
      url: `https://x.com/i/status/${tweetId}`,
      details: `Tweet publicado con id ${tweetId}.`,
    };
  }

  const tweetIds: string[] = [];
  for (let i = 0; i < allPosts.length; i++) {
    const isFirst = i === 0;
    const postText = allPosts[i];
    const id = isFirst
      ? await postTweet(credentials, postText)
      : await postReply(credentials, postText, tweetIds[tweetIds.length - 1]);
    tweetIds.push(id);
  }

  return {
    publicationId: tweetIds[0],
    url: `https://x.com/i/status/${tweetIds[0]}`,
    details: `Hilo de ${tweetIds.length} tweets publicado. Primer tweet: ${tweetIds[0]}.`,
  };
}

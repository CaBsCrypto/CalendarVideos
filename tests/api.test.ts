import { describe, it } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import module from "node:module";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, "..");

// Resuelve imports TS-ESM (.js -> .ts) usados por Vercel Serverless al ejecutar con Node test runner
module.registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier.endsWith(".js") && context.parentURL?.includes("/api/")) {
      const tsSpec = specifier.slice(0, -3) + ".ts";
      try {
        const candidate = new URL(tsSpec, context.parentURL);
        if (fs.existsSync(fileURLToPath(candidate))) {
          return nextResolve(tsSpec, context);
        }
      } catch {}
    }
    return nextResolve(specifier, context);
  },
});

const importApi = (relPath: string) =>
  import(pathToFileURL(path.join(rootDir, "api", "_lib", relPath)).href);

function makeMockRes() {
  const headers: Record<string, string> = {};
  let statusCode = 200;
  let body: any = null;
  const res: any = {
    setHeader(k: string, v: string) {
      headers[k] = v;
    },
    status(code: number) {
      statusCode = code;
      return res;
    },
    json(data: any) {
      body = data;
      return res;
    },
    get _status() {
      return statusCode;
    },
    get _body() {
      return body;
    },
    get _headers() {
      return headers;
    },
  };
  return res;
}

describe("Security & Core Backend", () => {
  it("encrypts, decrypts, validates GCM tag and masks credentials", async () => {
    process.env.CREDENTIALS_ENCRYPTION_KEY = "unit-test-encryption-key";
    const { encryptCredentials, decryptCredentials, isEncryptedEnvelope, maskCredentials } =
      await importApi("crypto.ts");

    const original = {
      apiKey: "pk_live_1234567890",
      apiSecret: "sk_live_abcdefghij",
      accessToken: "tok_99887766",
    };

    const enc = encryptCredentials(original);
    assert.equal(isEncryptedEnvelope(enc), true);
    assert.equal(JSON.stringify(enc).includes("pk_live_1234567890"), false);
    assert.deepEqual(decryptCredentials(enc), original);

    const tampered = { ...(enc as any), data: Buffer.from("corrupted").toString("base64") };
    assert.throws(() => decryptCredentials(tampered));

    const legacy = { accessToken: "legacy_plain_1234" };
    assert.deepEqual(decryptCredentials(legacy), legacy);

    const masked = maskCredentials(original);
    assert.equal(masked.hasCredentials, true);
    assert.equal(masked.isDemo, false);
    assert.equal(masked.credentialsPreview.apiKey, "••••7890");

    const maskedDemo = maskCredentials({ accessToken: "DEMO_TOKEN_ACTIVE_123" });
    assert.equal(maskedDemo.isDemo, true);
    assert.equal(maskedDemo.credentialsPreview.accessToken, "DEMO_••••");
  });

  it("enforces sliding-window rate limits with 429 and Retry-After", async () => {
    const { enforceRateLimit } = await importApi("rate-limit.ts");
    const req: any = { headers: { "x-forwarded-for": "203.0.113.55" }, socket: {} };
    for (let i = 0; i < 2; i++) {
      assert.equal(
        enforceRateLimit(req, makeMockRes(), { scope: "unit-rl", identifier: "u1", limit: 2, windowMs: 10_000 }),
        true
      );
    }
    const blocked = makeMockRes();
    assert.equal(
      enforceRateLimit(req, blocked, { scope: "unit-rl", identifier: "u1", limit: 2, windowMs: 10_000 }),
      false
    );
    assert.equal(blocked._status, 429);
    assert.ok(Number(blocked._headers["Retry-After"]) >= 1);
  });

  it("handles missing DATABASE_URL lazily and responds 503 via requireDb", async () => {
    const prev = process.env.DATABASE_URL;
    delete process.env.DATABASE_URL;
    try {
      const { requireDb } = await importApi("db.ts");
      const res = makeMockRes();
      assert.equal(requireDb(res), false);
      assert.equal(res._status, 503);
    } finally {
      if (prev) process.env.DATABASE_URL = prev;
    }
  });

  it("controls AI external access across Privy/auth modes", async () => {
    const { resolveAiAccess } = await importApi("auth.ts");
    const prevId = process.env.PRIVY_APP_ID;
    const prevSec = process.env.PRIVY_APP_SECRET;
    const prevReq = process.env.REQUIRE_AUTH_FOR_AI;

    try {
      delete process.env.PRIVY_APP_ID;
      delete process.env.PRIVY_APP_SECRET;
      delete process.env.REQUIRE_AUTH_FOR_AI;
      const a1 = await resolveAiAccess({ headers: {}, socket: {} } as any, makeMockRes());
      assert.equal(a1.allowed, true);
      assert.equal(a1.useExternalAi, true);

      process.env.PRIVY_APP_ID = "cm_test";
      process.env.PRIVY_APP_SECRET = "sec_test";
      const a2 = await resolveAiAccess({ headers: {}, socket: {} } as any, makeMockRes());
      assert.equal(a2.allowed, true);
      assert.equal(a2.useExternalAi, false);

      process.env.REQUIRE_AUTH_FOR_AI = "true";
      const r3 = makeMockRes();
      const a3 = await resolveAiAccess({ headers: {}, socket: {} } as any, r3);
      assert.equal(a3.allowed, false);
      assert.equal(r3._status, 401);
    } finally {
      if (prevId) process.env.PRIVY_APP_ID = prevId; else delete process.env.PRIVY_APP_ID;
      if (prevSec) process.env.PRIVY_APP_SECRET = prevSec; else delete process.env.PRIVY_APP_SECRET;
      if (prevReq) process.env.REQUIRE_AUTH_FOR_AI = prevReq; else delete process.env.REQUIRE_AUTH_FOR_AI;
    }
  });

  it("extracts JSON reliably from fenced and noisy model responses", async () => {
    const { extractJson } = await importApi("openrouter.ts");
    assert.deepEqual(extractJson('```json\n{"ok":true,"items":[1,2]}\n```'), { ok: true, items: [1, 2] });
    assert.deepEqual(extractJson('Aquí tienes el resultado:\n{"title":"Hola"}\nGracias.'), { title: "Hola" });
  });
});

describe("Social Connectors & Unified Publisher", () => {
  it("blocks unauthenticated real publish when Privy is configured, but allows DEMO_", async () => {
    const prevId = process.env.PRIVY_APP_ID;
    const prevSec = process.env.PRIVY_APP_SECRET;
    process.env.PRIVY_APP_ID = "cm_test";
    process.env.PRIVY_APP_SECRET = "sec_test";
    try {
      const { handlePublishContent } = await importApi("routes/publish.ts");

      const realRes = makeMockRes();
      await handlePublishContent(
        {
          headers: { "x-forwarded-for": "198.51.100.11" },
          socket: {},
          body: {
            itemId: "i1",
            body: "Hola",
            platform: "linkedin",
            credentials: { accessToken: "real_tok", personUrn: "123" },
          },
        } as any,
        realRes
      );
      assert.equal(realRes._status, 401);

      const demoRes = makeMockRes();
      await handlePublishContent(
        {
          headers: { "x-forwarded-for": "198.51.100.12" },
          socket: {},
          body: {
            itemId: "i2",
            body: "Hola sandbox",
            platform: "linkedin",
            credentials: { accessToken: "DEMO_TOKEN_123", personUrn: "123" },
          },
        } as any,
        demoRes
      );
      assert.equal(demoRes._status, 200);
      assert.equal(demoRes._body.status, "success");
    } finally {
      if (prevId) process.env.PRIVY_APP_ID = prevId; else delete process.env.PRIVY_APP_ID;
      if (prevSec) process.env.PRIVY_APP_SECRET = prevSec; else delete process.env.PRIVY_APP_SECRET;
    }
  });

  it("splits Twitter threads and chains replies with OAuth 1.0a JSON POST", async () => {
    const { publishToTwitter, splitTwitterThread } = await importApi("social/twitter.ts");
    const threadText = "[1/3] Uno\n\n[2/3] Dos\n\n[3/3] Tres";
    assert.equal(splitTwitterThread(threadText, true).length, 3);

    const origFetch = globalThis.fetch;
    const calls: any[] = [];
    let seq = 500;
    globalThis.fetch = (async (url: any, init: any) => {
      calls.push({ url: String(url), init });
      seq++;
      return new Response(JSON.stringify({ data: { id: String(seq) } }), { status: 201 });
    }) as any;

    try {
      const res = await publishToTwitter(
        { apiKey: "k", apiSecret: "s", accessToken: "t", tokenSecret: "ts" },
        { text: threadText, isThread: true }
      );
      assert.equal(res.publicationId, "501");
      assert.equal(calls.length, 3);
      assert.equal(JSON.parse(calls[1].init.body).reply.in_reply_to_tweet_id, "501");
      assert.equal(JSON.parse(calls[2].init.body).reply.in_reply_to_tweet_id, "502");
    } finally {
      globalThis.fetch = origFetch;
    }
  });

  it("preserves binary bytes >= 0x80 in YouTube multipart uploads and rejects images", async () => {
    const { publishToYouTube } = await importApi("social/youtube.ts");
    await assert.rejects(
      () =>
        publishToYouTube(
          { accessToken: "yt_tok" },
          { title: "T", description: "D", videoBytes: "data:image/png;base64,iVBORw0K" }
        ),
      /video/i
    );

    const origFetch = globalThis.fetch;
    const rawBytes = Buffer.from([0x00, 0x7f, 0x80, 0x9a, 0xfe, 0xff]);
    let captured: Buffer | null = null;
    globalThis.fetch = (async (_url: any, init: any) => {
      captured = Buffer.from(init.body as Uint8Array);
      return new Response(JSON.stringify({ id: "yt_1" }), { status: 200 });
    }) as any;

    try {
      const res = await publishToYouTube(
        { accessToken: "yt_tok" },
        { title: "Video", description: "Desc", videoBytes: `data:video/mp4;base64,${rawBytes.toString("base64")}` }
      );
      assert.equal(res.publicationId, "yt_1");
      assert.ok(captured && captured.includes(rawBytes));
    } finally {
      globalThis.fetch = origFetch;
    }
  });

  it("uploads YouTube videos from public videoUrl via Resumable Upload API", async () => {
    const { publishToYouTube } = await importApi("social/youtube.ts");
    const videoData = Buffer.from([0xde, 0xad, 0xbe, 0xef, 0x00, 0x80, 0xff, 0x42]);
    const origFetch = globalThis.fetch;
    const calls: Array<{ url: string; method: string; headers?: any; body?: any }> = [];

    globalThis.fetch = (async (url: any, init: any = {}) => {
      const u = String(url);
      calls.push({ url: u, method: init.method || "GET", headers: init.headers, body: init.body });
      if (u === "https://test.public.blob.vercel-storage.com/clip.mp4") {
        return new Response(videoData, { status: 200, headers: { "content-type": "video/mp4" } });
      }
      if (u.includes("uploadType=resumable")) {
        return new Response("", {
          status: 200,
          headers: { location: "https://www.googleapis.com/upload/resumable/session_abc" },
        });
      }
      if (u === "https://www.googleapis.com/upload/resumable/session_abc") {
        return new Response(JSON.stringify({ id: "yt_resumable_77" }), { status: 200 });
      }
      throw new Error("Unexpected URL: " + u);
    }) as any;

    try {
      const res = await publishToYouTube(
        { accessToken: "yt_tok" },
        {
          title: "Short desde Blob",
          description: "Desc",
          videoUrl: "https://test.public.blob.vercel-storage.com/clip.mp4",
        }
      );
      assert.equal(res.publicationId, "yt_resumable_77");
      assert.equal(res.url, "https://www.youtube.com/watch?v=yt_resumable_77");
      assert.equal(calls.length, 3);
      assert.equal(calls[1].headers["X-Upload-Content-Length"], String(videoData.length));
      assert.deepEqual(Buffer.from(calls[2].body as Uint8Array), videoData);
    } finally {
      globalThis.fetch = origFetch;
    }
  });

  it("sends multi-chunk TikTok FILE_UPLOAD from videoUrl", async () => {
    const { publishToTikTok, computeTikTokChunkPlan } = await importApi("social/tiktok.ts");
    assert.deepEqual(computeTikTokChunkPlan(25, 10), { chunkSize: 10, totalChunkCount: 2 });

    const videoData = Buffer.alloc(25, 0x5a);
    const origFetch = globalThis.fetch;
    const putRanges: string[] = [];

    globalThis.fetch = (async (url: any, init: any = {}) => {
      const u = String(url);
      if (u === "https://test.public.blob.vercel-storage.com/tt.mp4") {
        return new Response(videoData, { status: 200, headers: { "content-type": "video/mp4" } });
      }
      if (u.includes("/video/init/")) {
        const payload = JSON.parse(init.body);
        assert.equal(payload.source_info.video_size, 25);
        assert.equal(payload.source_info.chunk_size, 10);
        assert.equal(payload.source_info.total_chunk_count, 2);
        return new Response(
          JSON.stringify({ data: { upload_url: "https://upload.tiktok.test/multi", publish_id: "tt_multi_1" } }),
          { status: 200 }
        );
      }
      if (u === "https://upload.tiktok.test/multi") {
        putRanges.push(init.headers["Content-Range"]);
        return new Response("", { status: 201 });
      }
      if (u.includes("/status/fetch/")) {
        return new Response(JSON.stringify({ data: { status: "PUBLISH_COMPLETE" } }), { status: 200 });
      }
      throw new Error("Unexpected URL: " + u);
    }) as any;

    try {
      const res = await publishToTikTok(
        { accessToken: "tt_tok" },
        {
          title: "TikTok Multi",
          videoUrl: "https://test.public.blob.vercel-storage.com/tt.mp4",
          maxChunkSize: 10,
        }
      );
      assert.equal(res.publicationId, "tt_multi_1");
      assert.deepEqual(putRanges, ["bytes 0-9/25", "bytes 10-24/25"]);
    } finally {
      globalThis.fetch = origFetch;
    }
  });

  it("returns 503 on Vercel Blob upload-token when BLOB_READ_WRITE_TOKEN is unset", async () => {
    const prev = process.env.BLOB_READ_WRITE_TOKEN;
    delete process.env.BLOB_READ_WRITE_TOKEN;
    try {
      const { handleUploadToken } = await importApi("routes/media.ts");
      const res = makeMockRes();
      await handleUploadToken({ headers: {}, body: {} } as any, res);
      assert.equal(res._status, 503);
      assert.match(res._body.error, /BLOB_READ_WRITE_TOKEN/);
    } finally {
      if (prev) process.env.BLOB_READ_WRITE_TOKEN = prev;
    }
  });

  it("sends exact video_size === chunk_size and POST /status/fetch/ for TikTok", async () => {
    const { publishToTikTok } = await importApi("social/tiktok.ts");
    const rawBytes = Buffer.from([1, 2, 3, 4, 5, 6, 7]);
    const origFetch = globalThis.fetch;
    const seen: any[] = [];
    globalThis.fetch = (async (url: any, init: any) => {
      seen.push({ url: String(url), method: init.method, headers: init.headers, body: init.body });
      if (String(url).includes("/video/init/")) {
        return new Response(
          JSON.stringify({ data: { upload_url: "https://upload.tiktok.test/1", publish_id: "tt_1" } }),
          { status: 200 }
        );
      }
      if (String(url).includes("upload.tiktok.test")) return new Response("", { status: 201 });
      if (String(url).includes("/status/fetch/")) {
        return new Response(JSON.stringify({ data: { status: "PUBLISH_COMPLETE" } }), { status: 200 });
      }
      throw new Error("Unexpected URL: " + url);
    }) as any;

    try {
      const res = await publishToTikTok({ accessToken: "tt_tok" }, { title: "TT", videoBytes: rawBytes.toString("base64") });
      assert.equal(res.publicationId, "tt_1");
      const initBody = JSON.parse(seen[0].body);
      assert.equal(initBody.source_info.video_size, 7);
      assert.equal(initBody.source_info.chunk_size, 7);
      assert.equal(seen[1].headers["Content-Range"], "bytes 0-6/7");
      assert.equal(seen[2].method, "POST");
    } finally {
      globalThis.fetch = origFetch;
    }
  });

  it("publishes Instagram Reels with FINISHED polling and fetches permalink", async () => {
    const { publishToInstagram } = await importApi("social/instagram.ts");
    await assert.rejects(
      () =>
        publishToInstagram(
          { accessToken: "ig_tok", instagramAccountId: "17841" },
          { caption: "Hi", imageUrl: "data:image/png;base64,abc" }
        ),
      /pública/i
    );

    const origFetch = globalThis.fetch;
    let polls = 0;
    globalThis.fetch = (async (url: any, init: any = {}) => {
      const u = String(url);
      if (u.endsWith("/17841/media")) {
        assert.equal(u.includes("access_token"), false);
        assert.ok(String(init.body).includes("media_type=REELS"));
        return new Response(JSON.stringify({ id: "c_1" }), { status: 200 });
      }
      if (u.includes("/c_1?fields=status_code")) {
        polls++;
        return new Response(JSON.stringify({ status_code: polls === 1 ? "IN_PROGRESS" : "FINISHED" }), { status: 200 });
      }
      if (u.endsWith("/17841/media_publish")) {
        return new Response(JSON.stringify({ id: "m_1" }), { status: 200 });
      }
      if (u.includes("/m_1?fields=permalink")) {
        return new Response(JSON.stringify({ permalink: "https://www.instagram.com/reel/TEST/" }), { status: 200 });
      }
      throw new Error("Unexpected URL: " + u);
    }) as any;

    try {
      const res = await publishToInstagram(
        { accessToken: "ig_tok", instagramAccountId: "17841" },
        { caption: "Reel", videoUrl: "https://cdn.example.com/r.mp4", pollDelayMs: 5 }
      );
      assert.equal(res.publicationId, "m_1");
      assert.equal(res.url, "https://www.instagram.com/reel/TEST/");
      assert.equal(polls, 2);
    } finally {
      globalThis.fetch = origFetch;
    }
  });
});

describe("Cron Scheduling & Schema Parity", () => {
  it("evaluates scheduled items consistently across IANA timezones", async () => {
    const { getDateTimeInZone, isItemDue } = await importApi("routes/cron.ts");
    const now = new Date("2026-12-07T01:30:00Z");
    assert.deepEqual(getDateTimeInZone(now, "America/Argentina/Buenos_Aires"), {
      date: "2026-12-06",
      time: "22:30",
    });
    assert.equal(isItemDue("2026-12-07", "00:30", now, "UTC"), true);
    assert.equal(isItemDue("2026-12-07", "00:30", now, "America/Argentina/Buenos_Aires"), false);
    assert.equal(isItemDue("2026-12-06", "22:00", now, "America/Argentina/Buenos_Aires"), true);
  });

  it("keeps db/schema.sql and embedded schema.ts statements 100% in sync", async () => {
    const { splitSqlStatements, EMBEDDED_STATEMENTS } = await importApi("routes/schema.ts");
    const raw = fs.readFileSync(path.join(rootDir, "db", "schema.sql"), "utf8");
    const parsed = splitSqlStatements(raw);
    assert.deepEqual(parsed, EMBEDDED_STATEMENTS);
  });
});

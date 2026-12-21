// Vervin Production Edge API (Cloudflare Workers)
// Features: PBKDF2-SHA256 Auth, HMAC-SHA256 JWT sessions, KV phrasebook sync,
// per-user & IP daily quotas, strict payload bounds, SSRF-safe search, and LemonSqueezy licensing.
//
// Required Secrets (`wrangler secret put ...`):
//   CEREBRAS_API_KEY   — Cerebras API key
//   AUTH_SECRET        — 32+ char random secret for signing JWTs
// Optional Secrets:
//   GROQ_API_KEY       — Groq fallback key
//   LEMONSQUEEZY_KEY   — LemonSqueezy API key for live license verification
//   ALLOWED_ORIGINS    — Comma-separated allowed origins (default: "*" for dev)
// Optional KV Binding:
//   VERVIN_KV          — Users, synced phrasebook, and daily quota counters

const CEREBRAS_URL = "https://api.cerebras.ai/v1/chat/completions";
const GROQ_URL = "https://api.groq.com/openai/v1/chat/completions";
const CEREBRAS_MODELS = ["inkling-2-mini", "inkling-2-small", "qwen-3.8-27b", "qwen-3-32b", "gpt-oss-120b"];
const GROQ_MODELS = ["qwen/qwen3-32b", "llama-3.3-70b-versatile"];

const PLAN_LIMITS = {
  free: { daily: 30, chars: 600 },
  pro: { daily: 500, chars: 4000 },
  power: { daily: 3000, chars: 10000 },
};

const MAX_BODY_BYTES = 5 * 1024 * 1024; // 5 MB (supports photo base64 safely)
const JWT_TTL_SEC = 60 * 60 * 24 * 7; // 7 days

const enc = new TextEncoder();

function b64uEncode(bytes) {
  let bin = "";
  const arr = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  for (let i = 0; i < arr.length; i++) bin += String.fromCharCode(arr[i]);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function b64uDecode(str) {
  const pad = str.length % 4 === 0 ? "" : "=".repeat(4 - (str.length % 4));
  const bin = atob(str.replace(/-/g, "+").replace(/_/g, "/") + pad);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

function corsHeaders(request, env) {
  const origin = request.headers.get("Origin") || "";
  const allowList = (env.ALLOWED_ORIGINS || "").split(",").map((s) => s.trim()).filter(Boolean);
  let allowOrigin = "*";
  if (allowList.length) {
    if (allowList.includes(origin) || origin.startsWith("chrome-extension://")) {
      allowOrigin = origin;
    } else {
      allowOrigin = allowList[0];
    }
  }
  return {
    "Access-Control-Allow-Origin": allowOrigin,
    "Access-Control-Allow-Methods": "GET, POST, DELETE, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Vervin-Plan",
    "X-Content-Type-Options": "nosniff",
    "X-Frame-Options": "DENY",
    "Referrer-Policy": "no-referrer",
    "Cache-Control": "no-store",
  };
}

function json(request, env, data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", ...corsHeaders(request, env) },
  });
}

/* Password Hashing (PBKDF2-SHA256, 100k iterations) */
async function hashPassword(password, saltBytes = null) {
  const salt = saltBytes || crypto.getRandomValues(new Uint8Array(16));
  const keyMaterial = await crypto.subtle.importKey("raw", enc.encode(password), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", salt, iterations: 100000, hash: "SHA-256" },
    keyMaterial,
    256
  );
  return `${b64uEncode(salt)}.${b64uEncode(new Uint8Array(bits))}`;
}

async function verifyPassword(password, stored) {
  const parts = String(stored || "").split(".");
  if (parts.length !== 2) return false;
  const salt = b64uDecode(parts[0]);
  const derived = await hashPassword(password, salt);
  if (derived.length !== stored.length) return false;
  let diff = 0;
  for (let i = 0; i < derived.length; i++) diff |= derived.charCodeAt(i) ^ stored.charCodeAt(i);
  return diff === 0;
}

/* Stateless HMAC-SHA256 JWT */
async function getJwtKey(env) {
  const secret = env.AUTH_SECRET || env.CEREBRAS_API_KEY || "vervin-dev-fallback-secret-change-in-prod";
  return crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign", "verify"]);
}

async function signJwt(payload, env) {
  const header = b64uEncode(enc.encode(JSON.stringify({ alg: "HS256", typ: "JWT" })));
  const now = Math.floor(Date.now() / 1000);
  const body = b64uEncode(enc.encode(JSON.stringify({ ...payload, iat: now, exp: now + JWT_TTL_SEC })));
  const data = `${header}.${body}`;
  const key = await getJwtKey(env);
  const sig = await crypto.subtle.sign("HMAC", key, enc.encode(data));
  return `${data}.${b64uEncode(new Uint8Array(sig))}`;
}

async function verifyJwt(token, env) {
  const parts = String(token || "").split(".");
  if (parts.length !== 3) return null;
  const key = await getJwtKey(env);
  const ok = await crypto.subtle.verify("HMAC", key, b64uDecode(parts[2]), enc.encode(`${parts[0]}.${parts[1]}`));
  if (!ok) return null;
  try {
    const payload = JSON.parse(new TextDecoder().decode(b64uDecode(parts[1])));
    if (!payload.exp || payload.exp < Math.floor(Date.now() / 1000)) return null;
    return payload;
  } catch {
    return null;
  }
}

async function getAuthUser(request, env) {
  const auth = request.headers.get("Authorization") || "";
  if (!auth.startsWith("Bearer ")) return null;
  const payload = await verifyJwt(auth.slice(7).trim(), env);
  if (!payload?.sub) return null;
  if (env.VERVIN_KV) {
    const raw = await env.VERVIN_KV.get(`user:${payload.sub}`);
    if (raw) {
      try { return JSON.parse(raw); } catch {}
    }
  }
  return { email: payload.sub, name: payload.name || payload.sub.split("@")[0], plan: payload.plan || "free" };
}

function normalizeEmail(raw) {
  return String(raw || "").trim().toLowerCase();
}

function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) && email.length <= 160;
}

/* Daily Quota Enforcement */
async function checkAndIncrementQuota(request, env, user) {
  const planKey = user?.plan || (request.headers.get("X-Vervin-Plan") || "free").toLowerCase();
  const limit = PLAN_LIMITS[planKey] || PLAN_LIMITS.free;
  if (!env.VERVIN_KV) return { ok: true, used: 0, limit: limit.daily, chars: limit.chars };

  const today = new Date().toISOString().slice(0, 10);
  const subject = user?.email ? `u:${user.email}` : `ip:${request.headers.get("CF-Connecting-IP") || "anon"}`;
  const key = `quota:${subject}:${today}`;
  const used = Number((await env.VERVIN_KV.get(key)) || 0);
  if (used >= limit.daily) {
    return { ok: false, used, limit: limit.daily, chars: limit.chars };
  }
  await env.VERVIN_KV.put(key, String(used + 1), { expirationTtl: 86400 * 2 });
  return { ok: true, used: used + 1, limit: limit.daily, chars: limit.chars };
}

function stripThink(raw) {
  return String(raw || "")
    .replace(/<think>[\s\S]*?<\/think>/gi, "")
    .replace(/<think>[\s\S]*/gi, "")
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();
}

function safeParseJson(raw, fallback) {
  const cleaned = stripThink(raw);
  const tryJson = (s) => {
    try { return JSON.parse(s); } catch {
      try { return JSON.parse(s.replace(/,\s*([}\]])/g, "$1")); } catch { return null; }
    }
  };
  const direct = tryJson(cleaned);
  if (direct && typeof direct === "object") return direct;
  const i = cleaned.indexOf("{");
  const j = cleaned.lastIndexOf("}");
  if (i !== -1 && j > i) {
    const sliced = tryJson(cleaned.slice(i, j + 1));
    if (sliced && typeof sliced === "object") return sliced;
  }
  return { ...fallback, translation: cleaned };
}

async function callUpstreamLLM(env, messages, maxTokens = 1400) {
  if (!Array.isArray(messages) || !messages.length || messages.length > 12) {
    throw new Error("Invalid messages payload");
  }
  const providers = [];
  if (env.CEREBRAS_API_KEY) providers.push({ url: CEREBRAS_URL, key: env.CEREBRAS_API_KEY, models: CEREBRAS_MODELS });
  if (env.GROQ_API_KEY) providers.push({ url: GROQ_URL, key: env.GROQ_API_KEY, models: GROQ_MODELS });
  if (!providers.length) throw new Error("Server API keys are not configured.");

  let lastErr = "Upstream unavailable";
  for (const p of providers) {
    for (const model of p.models) {
      const t0 = Date.now();
      const res = await fetch(p.url, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${p.key}` },
        body: JSON.stringify({ model, messages, temperature: 0.2, max_tokens: Math.min(maxTokens, 2000) }),
      });
      if (!res.ok) {
        lastErr = `HTTP ${res.status}`;
        continue;
      }
      const data = await res.json();
      const raw = stripThink(data?.choices?.[0]?.message?.content || "");
      return { raw, latency_ms: Date.now() - t0 };
    }
  }
  throw new Error(lastErr);
}

async function fetchWebSources(query) {
  const sources = [];
  try {
    const w = await fetch(
      `https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(query)}&srlimit=4&format=json`
    );
    if (w.ok) {
      const wd = await w.json();
      for (const it of wd?.query?.search || []) {
        sources.push({
          title: `${it.title} — Wikipedia`,
          url: `https://en.wikipedia.org/wiki/${encodeURIComponent(it.title.replace(/ /g, "_"))}`,
          snippet: it.snippet.replace(/<[^>]+>/g, ""),
        });
      }
    }
  } catch {}
  return sources.slice(0, 4);
}

async function readSafeJson(request) {
  const len = Number(request.headers.get("Content-Length") || 0);
  if (len > MAX_BODY_BYTES) throw new Error("Payload too large");
  const text = await request.text();
  if (text.length > MAX_BODY_BYTES) throw new Error("Payload too large");
  return text ? JSON.parse(text) : {};
}

export default {
  async fetch(request, env) {
    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: corsHeaders(request, env) });
    }

    const url = new URL(request.url);

    try {
      /* Health */
      if (url.pathname === "/api/health") {
        return json(request, env, { ok: true, service: "vervin-edge", auth: true });
      }

      /* Auth: Sign Up */
      if (url.pathname === "/api/auth/signup" && request.method === "POST") {
        const body = await readSafeJson(request);
        const email = normalizeEmail(body.email);
        const password = String(body.password || "");
        const name = String(body.name || email.split("@")[0]).trim().slice(0, 60);

        if (!isValidEmail(email)) return json(request, env, { error: "Please enter a valid email address." }, 400);
        if (password.length < 8) return json(request, env, { error: "Password must be at least 8 characters." }, 400);

        if (env.VERVIN_KV) {
          const existing = await env.VERVIN_KV.get(`user:${email}`);
          if (existing) return json(request, env, { error: "An account with this email already exists." }, 409);
        }

        const passwordHash = await hashPassword(password);
        const userRecord = { email, name, plan: "free", passwordHash, createdAt: new Date().toISOString() };
        if (env.VERVIN_KV) {
          await env.VERVIN_KV.put(`user:${email}`, JSON.stringify(userRecord));
        }

        const token = await signJwt({ sub: email, name, plan: "free" }, env);
        return json(request, env, {
          token,
          user: { email, name, plan: "free", dailyLimit: PLAN_LIMITS.free.daily, charLimit: PLAN_LIMITS.free.chars },
        }, 201);
      }

      /* Auth: Login */
      if (url.pathname === "/api/auth/login" && request.method === "POST") {
        const body = await readSafeJson(request);
        const email = normalizeEmail(body.email);
        const password = String(body.password || "");
        if (!isValidEmail(email) || !password) {
          return json(request, env, { error: "Email and password are required." }, 400);
        }
        if (!env.VERVIN_KV) {
          return json(request, env, { error: "Account storage (VERVIN_KV) is not bound on this worker." }, 503);
        }
        const raw = await env.VERVIN_KV.get(`user:${email}`);
        if (!raw) return json(request, env, { error: "Invalid email or password." }, 401);
        const userRecord = JSON.parse(raw);
        const valid = await verifyPassword(password, userRecord.passwordHash);
        if (!valid) return json(request, env, { error: "Invalid email or password." }, 401);

        const plan = userRecord.plan || "free";
        const limits = PLAN_LIMITS[plan] || PLAN_LIMITS.free;
        const token = await signJwt({ sub: email, name: userRecord.name, plan }, env);
        return json(request, env, {
          token,
          user: { email, name: userRecord.name, plan, dailyLimit: limits.daily, charLimit: limits.chars },
        });
      }

      /* Auth: Current User */
      if (url.pathname === "/api/auth/me" && request.method === "GET") {
        const user = await getAuthUser(request, env);
        if (!user) return json(request, env, { error: "Not authenticated" }, 401);
        const limits = PLAN_LIMITS[user.plan] || PLAN_LIMITS.free;
        const today = new Date().toISOString().slice(0, 10);
        const dailyUsed = env.VERVIN_KV ? Number((await env.VERVIN_KV.get(`quota:u:${user.email}:${today}`)) || 0) : 0;
        return json(request, env, {
          user: {
            email: user.email,
            name: user.name,
            plan: user.plan || "free",
            dailyUsed,
            dailyLimit: limits.daily,
            charLimit: limits.chars,
          },
        });
      }

      /* Cloud-Synced Phrasebook */
      if (url.pathname === "/api/phrases") {
        const user = await getAuthUser(request, env);
        if (!user) return json(request, env, { error: "Sign in to sync your phrasebook." }, 401);
        const kvKey = `phrases:${user.email}`;

        if (request.method === "GET") {
          const list = env.VERVIN_KV ? JSON.parse((await env.VERVIN_KV.get(kvKey)) || "[]") : [];
          return json(request, env, { phrases: list });
        }
        if (request.method === "POST") {
          const body = await readSafeJson(request);
          const list = env.VERVIN_KV ? JSON.parse((await env.VERVIN_KV.get(kvKey)) || "[]") : [];
          const entry = {
            id: Date.now(),
            source: String(body.source || "").slice(0, 1000),
            translation: String(body.translation || "").slice(0, 2000),
            lang: String(body.lang || "Vervin").slice(0, 60),
            date: new Date().toLocaleDateString(),
          };
          list.unshift(entry);
          if (env.VERVIN_KV) await env.VERVIN_KV.put(kvKey, JSON.stringify(list.slice(0, 1000)));
          return json(request, env, { ok: true, phrase: entry });
        }
      }

      /* License Verification (updates user plan if authenticated) */
      if (url.pathname === "/api/license/verify" && request.method === "POST") {
        const body = await readSafeJson(request);
        const key = String(body.licenseKey || "").trim();
        if (!key) return json(request, env, { valid: false, error: "License key required" }, 400);

        let plan = null;
        if (env.LEMONSQUEEZY_KEY) {
          const lsRes = await fetch("https://api.lemonsqueezy.com/v1/licenses/validate", {
            method: "POST",
            headers: { "Content-Type": "application/json", Accept: "application/json" },
            body: JSON.stringify({ license_key: key }),
          });
          const lsData = await lsRes.json();
          if (!lsData?.valid) return json(request, env, { valid: false, error: "Invalid license key" }, 401);
          const variant = String(lsData?.meta?.variant_name || "").toLowerCase();
          plan = variant.includes("power") ? "power" : "pro";
        } else {
          const upper = key.toUpperCase();
          if (upper.startsWith("VERVIN-PRO")) plan = "pro";
          else if (upper.startsWith("VERVIN-POWER")) plan = "power";
          else return json(request, env, { valid: false, error: "Unrecognized license key" }, 401);
        }

        const user = await getAuthUser(request, env);
        if (user && env.VERVIN_KV) {
          const raw = await env.VERVIN_KV.get(`user:${user.email}`);
          if (raw) {
            const rec = JSON.parse(raw);
            rec.plan = plan;
            await env.VERVIN_KV.put(`user:${user.email}`, JSON.stringify(rec));
          }
        }
        return json(request, env, { valid: true, plan });
      }

      if (request.method !== "POST") {
        return json(request, env, { error: "Method not allowed" }, 405);
      }

      const user = await getAuthUser(request, env);
      const quota = await checkAndIncrementQuota(request, env, user);
      if (!quota.ok) {
        return json(request, env, { error: `Daily limit reached (${quota.limit}/day). Upgrade to continue.` }, 429);
      }

      const body = await readSafeJson(request);

      /* Analyze / Translate / Explain / Rewrite */
      if (url.pathname === "/api/analyze") {
        if (Array.isArray(body.messages)) {
          const out = await callUpstreamLLM(env, body.messages, 1500);
          return json(request, env, { ...out, quota });
        }
        const text = String(body.text || "").trim().slice(0, quota.chars);
        if (!text) return json(request, env, { error: "Text is required" }, 400);
        const mode = String(body.mode || "quick");
        const targetLang = String(body.targetLang || "English").slice(0, 40);
        const tone = String(body.tone || "Natural").slice(0, 30);

        const sys = `Return ONLY valid JSON: {"detected_language":"","translation":"","pronunciation":"","tone":"","explanation":"","grammar_notes":[{"term":"","note":""}],"alternatives":[{"label":"","text":""}]}\nMode: ${mode}. Target language: ${targetLang}. Tone: ${tone}.\n/no_think`;
        const { raw, latency_ms } = await callUpstreamLLM(env, [
          { role: "system", content: sys },
          { role: "user", content: text },
        ]);
        const parsed = safeParseJson(raw, { detected_language: "Auto", explanation: "" });
        return json(request, env, { ...parsed, latency_ms, quota });
      }

      /* Photo Vision / OCR */
      if (url.pathname === "/api/vision") {
        const imageUrl = String(body.imageDataUrl || body.imageUrl || "");
        if (!imageUrl.startsWith("data:image/") && !imageUrl.startsWith("https://")) {
          return json(request, env, { error: "Valid image data or HTTPS URL required" }, 400);
        }
        const targetLang = String(body.targetLang || "English").slice(0, 40);
        const snipMode = String(body.snipMode || "translate");
        const customPrompt = String(body.customPrompt || "").slice(0, 400);

        const promptMap = {
          translate: `Extract any text and translate clearly into ${targetLang}.`,
          explain: `Explain what this image shows clearly in ${targetLang}.`,
          ocr: "Transcribe all visible text accurately in its original language.",
          ask: customPrompt || `Describe this image in ${targetLang}.`,
        };
        const { raw, latency_ms } = await callUpstreamLLM(env, [
          { role: "system", content: 'Return ONLY JSON: {"detected_language":"Photo Vision","translation":"","explanation":"","ocr_text":"","grammar_notes":[{"term":"","note":""}]}\n/no_think' },
          {
            role: "user",
            content: [
              { type: "text", text: promptMap[snipMode] || promptMap.translate },
              { type: "image_url", image_url: { url: imageUrl } },
            ],
          },
        ]);
        const parsed = safeParseJson(raw, { detected_language: "Photo Vision", explanation: "" });
        return json(request, env, { ...parsed, latency_ms, quota });
      }

      /* Cited Web Search */
      if (url.pathname === "/api/search") {
        const query = String(body.query || "").trim().slice(0, 300);
        if (!query) return json(request, env, { error: "Query is required" }, 400);
        const targetLang = String(body.targetLang || "English").slice(0, 40);
        const sources = await fetchWebSources(query);
        const { raw, latency_ms } = await callUpstreamLLM(env, [
          {
            role: "system",
            content: `Return ONLY JSON: {"detected_language":"Web Search","tone":"Cited summary","translation":"2-3 crisp sentences in ${targetLang} with [1] citations","explanation":"","grammar_notes":[{"term":"Key point","note":"..."}]}\n/no_think`,
          },
          { role: "user", content: `Query: ${query}\nSources:\n${sources.map((s, i) => `[${i + 1}] ${s.title}: ${s.snippet}`).join("\n")}` },
        ]);
        const parsed = safeParseJson(raw, { detected_language: "Web Search", tone: "Cited summary" });
        return json(request, env, { ...parsed, sources, latency_ms, quota });
      }

      /* Follow-up */
      if (url.pathname === "/api/followup") {
        const question = String(body.question || "").trim().slice(0, 400);
        if (!question) return json(request, env, { error: "Question is required" }, 400);
        const targetLang = String(body.targetLang || "English").slice(0, 40);
        const { raw, latency_ms } = await callUpstreamLLM(env, [
          { role: "system", content: `Answer concisely in ${targetLang} in 2-3 sentences.\n/no_think` },
          { role: "user", content: `Context:\n${String(body.original || "").slice(0, 1200)}\n\nQuestion: ${question}` },
        ], 500);
        return json(request, env, { answer: raw, latency_ms, quota });
      }

      return json(request, env, { error: "Not found" }, 404);
    } catch (err) {
      return json(request, env, { error: err?.message || "Internal server error" }, 500);
    }
  },
};

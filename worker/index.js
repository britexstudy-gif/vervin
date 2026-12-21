/**
 * Vervin Production Cloudflare Edge Worker (Zero-dependency ES Module)
 * Keeps API keys private on the edge & enforces real server-side quotas + LemonSqueezy licenses:
 *   GET  /api/health
 *   POST /api/license/verify   (validates LemonSqueezy license key)
 *   POST /api/analyze          (translate / explain / rewrite)
 *   POST /api/vision           (multimodal photo snip OCR / translate / explain / ask)
 *   POST /api/search           (live Wikipedia grounded web search)
 *   POST /api/followup         (inline follow-up refinement)
 *
 * Deploy:
 *   cd worker
 *   wrangler secret put CEREBRAS_API_KEY
 *   wrangler secret put GROQ_API_KEY              # optional fallback
 *   wrangler secret put LEMONSQUEEZY_STORE_ID     # optional for paid license enforcement
 *   wrangler deploy
 */

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
};

const CEREBRAS_FALLBACKS = ["inkling-2-mini", "inkling-2-small", "qwen-3.8-27b", "qwen-3-32b", "gpt-oss-120b"];
const PLAN_LIMITS = { free: 30, pro: 500, power: 3000 };

function todayUtc() {
  return new Date().toISOString().slice(0, 10);
}

function stripThink(raw) {
  return String(raw || "")
    .replace(/<think>[\s\S]*?<\/think>/gi, "")
    .replace(/<think>[\s\S]*/gi, "")
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();
}

function safeParseJson(raw, fallback = {}) {
  const cleaned = stripThink(raw);
  const attempt = (s) => {
    try { return JSON.parse(s); } catch {
      try { return JSON.parse(s.replace(/,\s*([}\]])/g, "$1")); } catch { return null; }
    }
  };
  const direct = attempt(cleaned);
  if (direct && typeof direct === "object") return direct;
  const i = cleaned.indexOf("{");
  const j = cleaned.lastIndexOf("}");
  if (i !== -1 && j > i) {
    const sliced = attempt(cleaned.slice(i, j + 1));
    if (sliced && typeof sliced === "object") return sliced;
  }
  return { ...fallback, translation: cleaned };
}

async function resolveLicensePlan(licenseKey, env) {
  if (!licenseKey) return "free";
  const cacheKey = `lic:${licenseKey}`;
  if (env.VERVIN_KV) {
    const cached = await env.VERVIN_KV.get(cacheKey);
    if (cached && PLAN_LIMITS[cached]) return cached;
  }

  try {
    const res = await fetch("https://api.lemonsqueezy.com/v1/licenses/validate", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded", Accept: "application/json" },
      body: new URLSearchParams({ license_key: licenseKey }),
    });
    if (!res.ok) return "free";
    const data = await res.json();
    if (!data?.valid) return "free";
    if (env.LEMONSQUEEZY_STORE_ID && String(data?.meta?.store_id) !== String(env.LEMONSQUEEZY_STORE_ID)) {
      return "free";
    }
    const variant = String(data?.meta?.variant_name || data?.meta?.product_name || "").toLowerCase();
    const plan = variant.includes("power") ? "power" : "pro";
    if (env.VERVIN_KV) {
      await env.VERVIN_KV.put(cacheKey, plan, { expirationTtl: 21600 }); // 6 hours
    }
    return plan;
  } catch {
    return "free";
  }
}

async function enforceServerQuota(request, env) {
  const auth = (request.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "").trim();
  const plan = await resolveLicensePlan(auth, env);
  const limit = PLAN_LIMITS[plan] || PLAN_LIMITS.free;

  if (!env.VERVIN_KV) {
    return { allowed: true, plan, limit, used: 0 };
  }

  const clientIp = request.headers.get("CF-Connecting-IP") || "anon";
  const subject = auth ? `k:${auth.slice(0, 24)}` : `ip:${clientIp}`;
  const kvKey = `q:${todayUtc()}:${subject}`;
  const used = Number((await env.VERVIN_KV.get(kvKey)) || "0");

  if (used >= limit) {
    return { allowed: false, plan, limit, used };
  }
  await env.VERVIN_KV.put(kvKey, String(used + 1), { expirationTtl: 90000 });
  return { allowed: true, plan, limit, used: used + 1 };
}

async function callUpstream(env, messages, maxTokens = 1600) {
  const candidates = [];
  if (env.CEREBRAS_API_KEY) {
    const first = env.CEREBRAS_MODEL || "inkling-2-mini";
    const models = [first, ...CEREBRAS_FALLBACKS.filter((m) => m !== first)];
    for (const m of models) {
      candidates.push(["Cerebras", "https://api.cerebras.ai/v1/chat/completions", env.CEREBRAS_API_KEY, m]);
    }
  }
  if (env.GROQ_API_KEY) {
    candidates.push(["Groq", "https://api.groq.com/openai/v1/chat/completions", env.GROQ_API_KEY, env.GROQ_MODEL || "qwen/qwen3-32b"]);
  }
  if (!candidates.length) {
    throw new Error("Configure CEREBRAS_API_KEY or GROQ_API_KEY Worker secrets.");
  }

  let lastErr = "Upstream error";
  for (const [provider, endpoint, apiKey, model] of candidates) {
    const t0 = Date.now();
    try {
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
        body: JSON.stringify({ model, messages, temperature: 0.2, max_tokens: maxTokens }),
      });
      if (!res.ok) {
        lastErr = `${provider} (${model}) ${res.status}`;
        continue;
      }
      const data = await res.json();
      return {
        content: data?.choices?.[0]?.message?.content || "",
        provider,
        model,
        latency_ms: Date.now() - t0,
      };
    } catch (e) {
      lastErr = e.message;
    }
  }
  throw new Error(lastErr);
}

export default {
  async fetch(request, env) {
    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: CORS });
    }

    const url = new URL(request.url);
    if (url.pathname === "/api/health" || request.method === "GET") {
      return Response.json(
        {
          ok: true,
          service: "vervin-edge-api",
          kv_quota_enabled: Boolean(env.VERVIN_KV),
          providers: {
            cerebras: Boolean(env.CEREBRAS_API_KEY),
            groq: Boolean(env.GROQ_API_KEY),
          },
        },
        { headers: CORS }
      );
    }

    try {
      const body = await request.json();

      if (url.pathname === "/api/license/verify") {
        const key = String(body.licenseKey || "").trim();
        const plan = await resolveLicensePlan(key, env);
        if (plan === "free") {
          return Response.json({ valid: false, error: "Invalid or inactive license key." }, { status: 400, headers: CORS });
        }
        return Response.json({ valid: true, plan, dailyLimit: PLAN_LIMITS[plan] }, { headers: CORS });
      }

      // Enforce server-side quota on all AI endpoints
      const quota = await enforceServerQuota(request, env);
      if (!quota.allowed) {
        return Response.json(
          { error: `Daily limit reached (${quota.limit}/${quota.limit}). Upgrade to Pro for 500/day.`, code: "LIMIT_REACHED" },
          { status: 429, headers: CORS }
        );
      }

      if (url.pathname === "/api/analyze") {
        const { text = "", targetLang = "English", mode = "quick", tone = "Natural", deepExplain = true } = body;
        if (!text.trim()) return Response.json({ error: "Missing text" }, { status: 400, headers: CORS });

        const allowDeep = deepExplain && quota.plan !== "free";
        const llm = await callUpstream(env, [
          {
            role: "system",
            content: `You are Vervin, a concise translator & writing assistant. Reply ONLY with JSON: {"detected_language":"","translation":"","pronunciation":"","tone":"","explanation":"","grammar_notes":[{"term":"","note":""}],"alternatives":[{"label":"","text":""}]}. ${allowDeep ? "Include 3 grammar_notes and 3 alternatives." : "Include 1 grammar_note and 1 alternative."}\n/no_think`,
          },
          { role: "user", content: `Mode: ${mode}. Tone: ${tone}. Target language: ${targetLang}.\nText:\n"""${text}"""` },
        ]);
        const result = safeParseJson(llm.content, { detected_language: "Auto", explanation: "" });
        return Response.json(
          { result: { ...result, provider: llm.provider, model: llm.model, latency_ms: llm.latency_ms } },
          { headers: CORS }
        );
      }

      if (url.pathname === "/api/vision") {
        const { dataUrl = "", targetLang = "English", snipMode = "translate", prompt = "" } = body;
        if (!dataUrl) return Response.json({ error: "Missing dataUrl" }, { status: 400, headers: CORS });

        const llm = await callUpstream(env, [
          {
            role: "system",
            content: 'You are Vervin Vision. Reply ONLY with JSON: {"detected_language":"","extracted_text":"","translation":"","explanation":"","grammar_notes":[{"term":"","note":""}]}\n/no_think',
          },
          {
            role: "user",
            content: [
              { type: "text", text: `Mode: ${snipMode}. ${prompt} Target language: ${targetLang}.` },
              { type: "image_url", image_url: { url: dataUrl } },
            ],
          },
        ]);
        const result = safeParseJson(llm.content, { detected_language: "Image", extracted_text: "" });
        return Response.json(
          { result: { ...result, provider: llm.provider, model: llm.model, latency_ms: llm.latency_ms } },
          { headers: CORS }
        );
      }

      if (url.pathname === "/api/search") {
        const { query = "", targetLang = "English" } = body;
        if (!query.trim()) return Response.json({ error: "Missing query" }, { status: 400, headers: CORS });

        let sources = [];
        try {
          const wRes = await fetch(
            `https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(query)}&srlimit=4&format=json`
          );
          if (wRes.ok) {
            const wData = await wRes.json();
            sources = (wData?.query?.search || []).map((it) => ({
              title: `${it.title} — Wikipedia`,
              url: `https://en.wikipedia.org/wiki/${encodeURIComponent(it.title.replace(/ /g, "_"))}`,
              snippet: String(it.snippet || "").replace(/<[^>]+>/g, ""),
            }));
          }
        } catch {}

        const llm = await callUpstream(
          env,
          [
            {
              role: "system",
              content: `You are Vervin Web Search. Answer concisely in ${targetLang} with [1][2] citations. Reply ONLY with JSON: {"summary":"","key_points":[]}\n/no_think`,
            },
            {
              role: "user",
              content: `Query: ${query}\nSources:\n${sources.map((s, i) => `[${i + 1}] ${s.title}: ${s.snippet}`).join("\n")}`,
            },
          ],
          1100
        );
        const parsed = safeParseJson(llm.content, { summary: stripThink(llm.content), key_points: [] });
        return Response.json(
          {
            result: {
              query,
              summary: parsed.summary || stripThink(llm.content),
              key_points: parsed.key_points || [],
              sources,
              provider: llm.provider,
              model: llm.model,
              latency_ms: llm.latency_ms,
            },
          },
          { headers: CORS }
        );
      }

      if (url.pathname === "/api/followup") {
        const { question = "", contextText = "", previousTranslation = "", targetLang = "English" } = body;
        if (!question.trim()) return Response.json({ error: "Missing question" }, { status: 400, headers: CORS });

        const llm = await callUpstream(
          env,
          [
            { role: "system", content: `You are Vervin. Reply concisely in ${targetLang} (2-4 sentences). /no_think` },
            { role: "user", content: `Original: ${contextText}\nPrevious: ${previousTranslation}\nFollow-up: ${question}` },
          ],
          600
        );
        return Response.json(
          { result: { answer: stripThink(llm.content), provider: llm.provider, model: llm.model, latency_ms: llm.latency_ms } },
          { headers: CORS }
        );
      }

      return Response.json({ error: "Not found" }, { status: 404, headers: CORS });
    } catch (err) {
      return Response.json({ error: err?.message || "Server error" }, { status: 502, headers: CORS });
    }
  },
};

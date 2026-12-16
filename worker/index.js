/**
 * Optional Cloudflare Worker (100% JS) for Production SaaS Mode.
 * Keeps your CEREBRAS_API_KEY & GROQ_API_KEY secret on the edge so users never see them.
 *
 * Deploy:
 *   wrangler secret put CEREBRAS_API_KEY
 *   wrangler secret put GROQ_API_KEY
 *   wrangler deploy
 * Then paste your Worker URL into extension/config.js -> SAAS_WORKER_URL.
 */

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
};

function stripThink(raw) {
  return String(raw || "")
    .replace(/<think>[\s\S]*?<\/think>/gi, "")
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();
}

export default {
  async fetch(request, env) {
    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: CORS });
    }
    const url = new URL(request.url);
    if (request.method !== "POST" || url.pathname !== "/api/analyze") {
      return Response.json({ ok: true, service: "Lexora Edge Worker" }, { headers: CORS });
    }

    const { text, targetLang = "English", mode = "quick", tone = "Natural", deepExplain = true } = await request.json();
    if (!text) return Response.json({ error: "Missing text" }, { status: 400, headers: CORS });

    const providers = [];
    if (env.CEREBRAS_API_KEY) {
      providers.push(["cerebras", "https://api.cerebras.ai/v1/chat/completions", env.CEREBRAS_API_KEY, env.CEREBRAS_MODEL || "qwen-3-32b"]);
    }
    if (env.GROQ_API_KEY) {
      providers.push(["groq", "https://api.groq.com/openai/v1/chat/completions", env.GROQ_API_KEY, env.GROQ_MODEL || "qwen/qwen3-32b"]);
    }
    if (!providers.length) {
      return Response.json({ error: "Configure CEREBRAS_API_KEY or GROQ_API_KEY secrets." }, { status: 500, headers: CORS });
    }

    const messages = [
      {
        role: "system",
        content: `You are Lexora, a concise language translator and writing assistant. Reply immediately with valid JSON only: {"detected_language":"","translation":"","pronunciation":"","tone":"","explanation":"","grammar_notes":[{"term":"","note":""}],"alternatives":[{"label":"","text":""}]}. ${deepExplain ? "Include 3 grammar_notes and 3 alternatives." : "Include 1 grammar_note and 1 alternative."}\n/no_think`,
      },
      { role: "user", content: `Mode: ${mode}. Tone: ${tone}. Target language: ${targetLang}.\nText:\n"""${text}"""` },
    ];

    for (const [name, endpoint, apiKey, model] of providers) {
      try {
        const t0 = Date.now();
        const res = await fetch(endpoint, {
          method: "POST",
          headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
          body: JSON.stringify({ model, messages, temperature: 0.2, max_tokens: 1800 }),
        });
        if (!res.ok) continue;
        const data = await res.json();
        const cleaned = stripThink(data?.choices?.[0]?.message?.content || "");
        const result = JSON.parse(cleaned.match(/\{[\s\S]*\}/)?.[0] || cleaned);
        result.provider = name;
        result.model = model;
        result.latency_ms = Date.now() - t0;
        return Response.json({ result }, { headers: CORS });
      } catch {}
    }

    return Response.json({ error: "All Qwen providers failed." }, { status: 502, headers: CORS });
  },
};

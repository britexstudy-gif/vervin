// Layer 2: Unified LLM Service (Cerebras Inkling 2 + Groq fallback, timeouts & JSON repair)
import { VERVIN_CONFIG } from "../core/config.js";
import { getEffectiveKeys } from "../core/storage.js";

const CEREBRAS_URL = "https://api.cerebras.ai/v1/chat/completions";
const CEREBRAS_MODELS_URL = "https://api.cerebras.ai/v1/models";
const GROQ_URL = "https://api.groq.com/openai/v1/chat/completions";

export function stripThinking(raw) {
  let cleaned = String(raw || "")
    .replace(/<think>[\s\S]*?<\/think>/gi, "")
    .replace(/<think>[\s\S]*/gi, "")
    .trim();
  cleaned = cleaned.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/i, "").trim();
  return cleaned;
}

// Repairs common minor LLM JSON glitches (trailing commas, stray text)
export function parseAIJson(raw, fallbackObj = {}) {
  const cleaned = stripThinking(raw);
  if (!cleaned) return { ...fallbackObj };

  const tryParse = (str) => {
    try {
      return JSON.parse(str);
    } catch {
      // Remove trailing commas before } or ]
      const fixed = str.replace(/,\s*([}\]])/g, "$1");
      try {
        return JSON.parse(fixed);
      } catch {
        return null;
      }
    }
  };

  let parsed = tryParse(cleaned);
  if (parsed && typeof parsed === "object") return parsed;

  const firstBrace = cleaned.indexOf("{");
  const lastBrace = cleaned.lastIndexOf("}");
  if (firstBrace !== -1 && lastBrace > firstBrace) {
    parsed = tryParse(cleaned.slice(firstBrace, lastBrace + 1));
    if (parsed && typeof parsed === "object") return parsed;
  }

  return { ...fallbackObj, translation: cleaned };
}

export async function fetchWithTimeout(url, options = {}, timeoutMs = VERVIN_CONFIG.REQUEST_TIMEOUT_MS) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: ctrl.signal });
  } catch (err) {
    if (err.name === "AbortError") {
      throw new Error("Request timed out. Please try again.");
    }
    throw err;
  } finally {
    clearTimeout(timer);
  }
}

function buildCandidates(settings) {
  const keys = getEffectiveKeys(settings);
  const cerebrasModels = [
    keys.cerebrasModel,
    ...VERVIN_CONFIG.CEREBRAS_FALLBACK_MODELS.filter((m) => m !== keys.cerebrasModel),
  ];

  const list = [];
  if (settings.provider === "groq") {
    if (keys.groqKey) list.push(["Groq", GROQ_URL, keys.groqKey, keys.groqModel]);
    if (keys.cerebrasKey) {
      for (const m of cerebrasModels) list.push(["Cerebras", CEREBRAS_URL, keys.cerebrasKey, m]);
    }
  } else {
    if (keys.cerebrasKey) {
      for (const m of cerebrasModels) list.push(["Cerebras", CEREBRAS_URL, keys.cerebrasKey, m]);
    }
    if (keys.groqKey) list.push(["Groq", GROQ_URL, keys.groqKey, keys.groqModel]);
  }
  return list;
}

export async function callLLM(settings, messages, maxTokens = 1600) {
  const candidates = buildCandidates(settings);
  if (!candidates.length) {
    const err = new Error("Vervin service is currently unavailable. Configure your local config or edge worker.");
    err.code = "SERVICE_UNAVAILABLE";
    throw err;
  }

  const errors = [];
  for (const [provider, url, apiKey, model] of candidates) {
    const t0 = performance.now();
    try {
      const res = await fetchWithTimeout(url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model,
          messages,
          temperature: 0.2,
          max_tokens: maxTokens,
        }),
      });

      if (!res.ok) {
        const errText = await res.text().catch(() => "");
        if (res.status === 401) {
          errors.push(`${provider}: Invalid API key (401). Check your key in Controls.`);
          break;
        }
        errors.push(`${provider} (${model}) ${res.status}: ${errText.slice(0, 120)}`);
        continue;
      }

      const data = await res.json();
      const content = data?.choices?.[0]?.message?.content || "";
      return {
        content,
        provider,
        model,
        latency_ms: Math.round(performance.now() - t0),
      };
    } catch (err) {
      errors.push(`${provider} (${model}): ${err.message}`);
    }
  }

  throw new Error(errors[0] || "All model providers failed.");
}

export async function listCerebrasModels(settings) {
  const keys = getEffectiveKeys(settings);
  if (!keys.cerebrasKey) throw new Error("No Cerebras API key configured.");
  const res = await fetchWithTimeout(
    CEREBRAS_MODELS_URL,
    { headers: { Authorization: `Bearer ${keys.cerebrasKey}` } },
    10000
  );
  if (!res.ok) throw new Error(`Cerebras models endpoint returned ${res.status}`);
  const data = await res.json();
  return (data?.data || []).map((m) => m.id).filter(Boolean);
}

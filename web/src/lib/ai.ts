import type { AnalysisResult, PhotoMode, ToneOption, WebSource } from "../types";

const CEREBRAS_URL = "https://api.cerebras.ai/v1/chat/completions";
const CEREBRAS_MODELS = ["inkling-2-mini", "inkling-2-small", "qwen-3.8-27b", "qwen-3-32b", "gpt-oss-120b"];

export const TARGET_LANGUAGES = [
  "English", "Russian", "Uzbek", "Spanish", "French", "German",
  "Japanese", "Korean", "Chinese", "Arabic", "Portuguese", "Italian", "Turkish",
] as const;

export const SAMPLES: Record<string, { label: string; text: string; fallback: AnalysisResult }> = {
  french: {
    label: "French idiom",
    text: "C'est la vie, mais il faut battre le fer pendant qu'il est chaud.",
    fallback: {
      detected_language: "French",
      tone: "Idiomatic",
      translation: "That's life, but you have to strike while the iron is hot.",
      pronunciation: "seh lah vee, meh eel foh bah-truh luh fehr pahn-dahn keel eh shoh",
      explanation: "Pairs two French expressions—accepting setbacks calmly while urging immediate action before an opportunity passes.",
      grammar_notes: [
        { term: "il faut + infinitive", note: "Impersonal structure meaning 'one must' or 'you need to'." },
        { term: "battre le fer pendant qu'il est chaud", note: "Idiom equivalent to 'strike while the iron is hot'." },
      ],
      alternatives: [
        { label: "Casual", text: "Life happens—take the chance while it's right in front of you." },
        { label: "Concise", text: "That's life—act while the timing is right." },
      ],
    },
  },
  japanese: {
    label: "Japanese greeting",
    text: "一期一会を大切にして、今日の出会いに感謝しましょう。",
    fallback: {
      detected_language: "Japanese",
      tone: "Respectful",
      translation: "Let's treasure every once-in-a-lifetime encounter and be grateful for today's meeting.",
      pronunciation: "Ichigo ichie o taisetsu ni shite, kyō no deai ni kansha shimashō.",
      explanation: "Centers on 'ichigo ichie' (one lifetime, one meeting), reminding listeners that each encounter is unrepeatable.",
      grammar_notes: [
        { term: "一期一会", note: "Four-character idiom meaning 'one time, one meeting'." },
        { term: "感謝しましょう", note: "Polite volitional form ('let's be grateful')." },
      ],
      alternatives: [
        { label: "Natural", text: "Let's cherish this moment and appreciate meeting today." },
      ],
    },
  },
  german: {
    label: "German proverb",
    text: "Übung macht den Meister, aber Geduld ist genauso wichtig.",
    fallback: {
      detected_language: "German",
      tone: "Natural",
      translation: "Practice makes perfect, but patience is just as important.",
      pronunciation: "Ü-bung makht den MY-ster, AH-ber ge-DULT ist ge-NOW-zo VIKH-tikh",
      explanation: "Combines the proverb 'Übung macht den Meister' with a balanced reminder about patience.",
      grammar_notes: [
        { term: "den Meister", note: "Accusative masculine singular object of 'macht'." },
        { term: "genauso wichtig", note: "Equative comparison meaning 'just as important'." },
      ],
      alternatives: [
        { label: "Concise", text: "Practice builds mastery, and patience matters just as much." },
      ],
    },
  },
  spanish: {
    label: "Spanish note",
    text: "Más vale tarde que nunca, sobre todo cuando el resultado vale la pena.",
    fallback: {
      detected_language: "Spanish",
      tone: "Conversational",
      translation: "Better late than never, especially when the result is worth it.",
      pronunciation: "mahs BAH-leh TAR-deh keh NOON-kah...",
      explanation: "Uses the proverb 'más vale tarde que nunca' followed by 'valer la pena' (to be worth the effort).",
      grammar_notes: [
        { term: "sobre todo", note: "Adverbial phrase meaning 'especially'." },
        { term: "vale la pena", note: "Idiom meaning 'it is worth the trouble'." },
      ],
      alternatives: [
        { label: "Natural", text: "Better late than never—especially when the outcome pays off." },
      ],
    },
  },
};

function getWorkerUrl(): string {
  return String(import.meta.env.VITE_WORKER_URL || "").trim().replace(/\/$/, "");
}

function getLocalKey(): string {
  return String(import.meta.env.VITE_CEREBRAS_API_KEY || "").trim();
}

function stripThink(raw: string): string {
  return String(raw || "")
    .replace(/<think>[\s\S]*?<\/think>/gi, "")
    .replace(/<think>[\s\S]*/gi, "")
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();
}

function safeParseJson(raw: string, fallback: AnalysisResult): AnalysisResult {
  const cleaned = stripThink(raw);
  const tryParse = (s: string): AnalysisResult | null => {
    try {
      return JSON.parse(s) as AnalysisResult;
    } catch {
      try {
        return JSON.parse(s.replace(/,\s*([}\]])/g, "$1")) as AnalysisResult;
      } catch {
        return null;
      }
    }
  };
  const direct = tryParse(cleaned);
  if (direct && typeof direct === "object") return direct;
  const i = cleaned.indexOf("{");
  const j = cleaned.lastIndexOf("}");
  if (i !== -1 && j > i) {
    const sliced = tryParse(cleaned.slice(i, j + 1));
    if (sliced && typeof sliced === "object") return sliced;
  }
  return { ...fallback, translation: cleaned };
}

async function callLLM(
  messages: Array<{ role: string; content: unknown }>,
  token?: string
): Promise<{ raw: string; latency_ms: number } | null> {
  const worker = getWorkerUrl();
  if (worker) {
    try {
      const headers: Record<string, string> = { "Content-Type": "application/json" };
      if (token) headers.Authorization = `Bearer ${token}`;
      const r = await fetch(`${worker}/api/analyze`, {
        method: "POST",
        headers,
        body: JSON.stringify({ messages }),
      });
      if (r.ok) {
        const d = (await r.json()) as { raw?: string; latency_ms?: number };
        if (d.raw) return { raw: d.raw, latency_ms: d.latency_ms || 0 };
      }
    } catch {
      // fall through
    }
  }

  const key = getLocalKey();
  if (!key) return null;

  for (const model of CEREBRAS_MODELS) {
    const t0 = performance.now();
    const ctrl = new AbortController();
    const timer = window.setTimeout(() => ctrl.abort(), 22000);
    try {
      const res = await fetch(CEREBRAS_URL, {
        method: "POST",
        signal: ctrl.signal,
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
        body: JSON.stringify({ model, messages, temperature: 0.2, max_tokens: 1500 }),
      });
      window.clearTimeout(timer);
      if (!res.ok) continue;
      const data = (await res.json()) as { choices?: Array<{ message?: { content?: string } }> };
      return {
        raw: stripThink(data?.choices?.[0]?.message?.content || ""),
        latency_ms: Math.round(performance.now() - t0),
      };
    } catch {
      window.clearTimeout(timer);
    }
  }
  return null;
}

export async function analyzeText(
  text: string,
  targetLang: string,
  mode: "quick" | "explain",
  token?: string
): Promise<AnalysisResult> {
  const llm = await callLLM(
    [
      {
        role: "system",
        content: `Return ONLY valid JSON: {"detected_language":"","translation":"","pronunciation":"","tone":"","explanation":"","grammar_notes":[{"term":"","note":""}],"alternatives":[{"label":"","text":""}]}\nMode: ${mode}. Target language: ${targetLang}. Include 2-3 concise grammar_notes and 2 natural alternatives.\n/no_think`,
      },
      { role: "user", content: text },
    ],
    token
  );

  if (llm?.raw) {
    const parsed = safeParseJson(llm.raw, { detected_language: "Auto", translation: "" });
    parsed.latency_ms = llm.latency_ms;
    return parsed;
  }

  const sample = Object.values(SAMPLES).find((s) => s.text.toLowerCase() === text.toLowerCase());
  if (sample) return sample.fallback;

  return {
    detected_language: "Preview",
    tone: "Sample mode",
    translation: text,
    explanation: "Connect your Vervin Worker or local env key for live translation on custom text, or click any language sample to preview structured notes.",
    grammar_notes: [],
    alternatives: [],
  };
}

export async function rewriteDraft(
  text: string,
  tone: ToneOption,
  token?: string
): Promise<AnalysisResult> {
  const llm = await callLLM(
    [
      {
        role: "system",
        content: `Return ONLY valid JSON: {"translation":"rewritten text","explanation":"what was improved","grammar_notes":[{"term":"fix","note":"reason"}],"alternatives":[{"label":"Option","text":""}]}\nRewrite in ${tone} tone while fixing grammar and clarity.\n/no_think`,
      },
      { role: "user", content: text },
    ],
    token
  );

  if (llm?.raw) {
    const parsed = safeParseJson(llm.raw, { translation: "" });
    parsed.latency_ms = llm.latency_ms;
    return parsed;
  }

  return {
    translation: "We planned to ship the update yesterday, but the API kept throwing unexpected timeout errors.",
    explanation: "Corrected verb tense, subject-verb agreement, acronym capitalization, and informal phrasing.",
    grammar_notes: [
      { term: "was gonna shipped", note: "Replaced with 'planned to ship'." },
      { term: "api keep throwing", note: "Capitalized 'API' and matched past tense 'kept'." },
    ],
    alternatives: [
      { label: "Concise", text: "Yesterday's release was delayed by unexpected API timeouts." },
    ],
  };
}

export async function analyzePhoto(
  imageDataUrl: string,
  mode: PhotoMode,
  targetLang: string,
  customPrompt: string,
  token?: string
): Promise<AnalysisResult> {
  const promptMap: Record<PhotoMode, string> = {
    translate: `Extract all visible text and translate it cleanly into ${targetLang}.`,
    explain: `Read this image and explain what it shows clearly in ${targetLang}.`,
    ocr: "Transcribe all visible text accurately in its original language.",
    ask: customPrompt || `Explain this image in ${targetLang}.`,
  };

  const llm = await callLLM(
    [
      {
        role: "system",
        content: 'Return ONLY JSON: {"translation":"main result","explanation":"brief context","ocr_text":"raw extracted text","grammar_notes":[{"term":"","note":""}]}\n/no_think',
      },
      {
        role: "user",
        content: [
          { type: "text", text: promptMap[mode] },
          { type: "image_url", image_url: { url: imageDataUrl } },
        ],
      },
    ],
    token
  );

  if (llm?.raw) {
    const parsed = safeParseJson(llm.raw, { translation: "" });
    parsed.latency_ms = llm.latency_ms;
    return parsed;
  }

  return {
    translation: "Today's Special: Matcha Latte (Hot / Iced) ¥680 · Brown Sugar Kinako Toast ¥820 · Tax included, Wi-Fi available.",
    explanation: "Extracted the Japanese text from the image and translated each menu line cleanly.",
    ocr_text: "本日のおすすめ TODAY'S SPECIAL\n抹茶ラテ（ホット・アイス） ¥680\n黒蜜きな粉トースト ¥820\n※ 税込価格・Wi-Fi完備",
    grammar_notes: [
      { term: "本日のおすすめ", note: "Today's recommendation / house special." },
      { term: "税込価格", note: "Tax-included price." },
    ],
  };
}

export async function citedWebSearch(
  query: string,
  targetLang: string,
  token?: string
): Promise<AnalysisResult> {
  let sources: WebSource[] = [];
  try {
    const w = await fetch(
      `https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(query)}&srlimit=4&format=json&origin=*`
    );
    const wd = (await w.json()) as { query?: { search?: Array<{ title: string; snippet: string }> } };
    sources = (wd?.query?.search || []).map((it) => ({
      title: `${it.title} — Wikipedia`,
      url: `https://en.wikipedia.org/wiki/${encodeURIComponent(it.title.replace(/ /g, "_"))}`,
      snippet: it.snippet.replace(/<[^>]+>/g, ""),
    }));
  } catch {
    // ignore network failure
  }

  const llm = await callLLM(
    [
      {
        role: "system",
        content: `Return ONLY JSON: {"translation":"3 concise sentences in ${targetLang} with [1] [2] citations","grammar_notes":[{"term":"Key takeaway","note":"..."}]}\n/no_think`,
      },
      {
        role: "user",
        content: `Query: ${query}\nSources:\n${sources.map((s, i) => `[${i + 1}] ${s.title}: ${s.snippet || ""}`).join("\n")}`,
      },
    ],
    token
  );

  if (llm?.raw) {
    const parsed = safeParseJson(llm.raw, { translation: "" });
    parsed.sources = sources;
    parsed.latency_ms = llm.latency_ms;
    return parsed;
  }

  return {
    translation: sources[0]?.snippet
      ? `${sources[0].snippet}... [1]`
      : "No live sources matched this query. Try another search phrase.",
    grammar_notes: sources[1] ? [{ term: sources[1].title, note: sources[1].snippet || "" }] : [],
    sources,
  };
}

export async function askFollowup(
  original: string,
  translation: string,
  question: string,
  targetLang: string,
  token?: string
): Promise<string> {
  const llm = await callLLM(
    [
      { role: "system", content: `Answer concisely in ${targetLang} in 2-3 sentences.\n/no_think` },
      { role: "user", content: `Original: ${original}\nTranslation: ${translation}\nQuestion: ${question}` },
    ],
    token
  );
  return llm?.raw || "Connect your Vervin Worker or local env key to ask live follow-up questions.";
}

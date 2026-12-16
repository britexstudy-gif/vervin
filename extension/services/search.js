// Layer 2: Live Web Search + Grounded AI Synthesis Service
import { callLLM, fetchWithTimeout, parseAIJson, stripThinking } from "./llm.js";

function decodeEntities(str) {
  return String(str || "")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&#x27;/g, "'")
    .replace(/<[^>]+>/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function unwrapDdgUrl(href) {
  try {
    if (href.startsWith("//")) href = "https:" + href;
    const u = new URL(href, "https://html.duckduckgo.com");
    const uddg = u.searchParams.get("uddg");
    return uddg ? decodeURIComponent(uddg) : u.href;
  } catch {
    return href;
  }
}

export async function fetchLiveWebResults(query) {
  const sources = [];

  // Primary: DuckDuckGo HTML lightweight results
  try {
    const res = await fetchWithTimeout(
      `https://html.duckduckgo.com/html/?q=${encodeURIComponent(query)}`,
      { headers: { Accept: "text/html" } },
      8000
    );
    if (res.ok) {
      const html = await res.text();
      const titleRe = /<a[^>]*class="result__a"[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/gi;
      const snipRe = /<a[^>]*class="result__snippet"[^>]*>([\s\S]*?)<\/a>|<div[^>]*class="result__snippet"[^>]*>([\s\S]*?)<\/div>/gi;

      const titles = [];
      let m;
      while ((m = titleRe.exec(html)) && titles.length < 6) {
        titles.push({ url: unwrapDdgUrl(m[1]), title: decodeEntities(m[2]) });
      }
      const snippets = [];
      while ((m = snipRe.exec(html)) && snippets.length < 6) {
        snippets.push(decodeEntities(m[1] || m[2]));
      }
      for (let i = 0; i < titles.length; i++) {
        if (titles[i].title && titles[i].url.startsWith("http")) {
          sources.push({
            title: titles[i].title,
            url: titles[i].url,
            snippet: snippets[i] || "",
          });
        }
      }
    }
  } catch {}

  // Fallback / enrichment: Wikipedia search API
  if (sources.length < 2) {
    try {
      const wRes = await fetchWithTimeout(
        `https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(query)}&srlimit=3&format=json&origin=*`,
        {},
        6000
      );
      if (wRes.ok) {
        const wData = await wRes.json();
        for (const item of wData?.query?.search || []) {
          sources.push({
            title: `${item.title} — Wikipedia`,
            url: `https://en.wikipedia.org/wiki/${encodeURIComponent(item.title.replace(/ /g, "_"))}`,
            snippet: decodeEntities(item.snippet),
          });
        }
      }
    } catch {}
  }

  return sources.slice(0, 5);
}

export async function runWebSearch(settings, query, targetLang = "English") {
  const sources = await fetchLiveWebResults(query);
  const contextBlock = sources.length
    ? sources.map((s, i) => `[${i + 1}] ${s.title} (${s.url})\n${s.snippet}`).join("\n\n")
    : "No live snippets returned; answer clearly from general knowledge.";

  const messages = [
    {
      role: "system",
      content: [
        `You are Lexora Web Search. Answer concisely in ${targetLang} grounded in the provided web sources.`,
        "Reply immediately with valid JSON only. No markdown fences.",
        'Schema: {"summary":"2-3 crisp sentences with [1][2] citations","key_points":["point 1","point 2","point 3"]}',
        "/no_think",
      ].join("\n"),
    },
    { role: "user", content: `Query: ${query}\n\nWeb sources:\n${contextBlock}` },
  ];

  const llm = await callLLM(settings, messages, 1200);
  const parsed = parseAIJson(llm.content, { summary: stripThinking(llm.content), key_points: [] });

  return {
    query,
    summary: parsed.summary || stripThinking(llm.content),
    key_points: Array.isArray(parsed.key_points) ? parsed.key_points.slice(0, 4) : [],
    sources,
    provider: llm.provider,
    model: llm.model,
    latency_ms: llm.latency_ms,
  };
}

// Layer 2: Multimodal Vision & Overpowered Snip Service
import { callLLM, fetchWithTimeout, parseAIJson, stripThinking } from "./llm.js";

async function urlToDataUrl(imageUrl) {
  const res = await fetchWithTimeout(imageUrl, {}, 10000);
  if (!res.ok) throw new Error(`Could not load image (${res.status})`);
  const blob = await res.blob();
  const mime = (blob.type || "image/png").toLowerCase();
  if (mime.includes("svg")) {
    throw new Error("SVG vector icons cannot be sent directly; use Quick Snip (Alt+Shift+S) instead.");
  }
  const buf = await blob.arrayBuffer();
  const bytes = new Uint8Array(buf);
  let binary = "";
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return `data:${mime};base64,${btoa(binary)}`;
}

export async function runVisionAnalysis(settings, { dataUrl, imageUrl, targetLang = "English", snipMode = "translate", prompt = "" }) {
  let finalDataUrl = String(dataUrl || "").trim();
  if (!finalDataUrl && imageUrl) {
    finalDataUrl = await urlToDataUrl(imageUrl);
  }
  if (!finalDataUrl) throw new Error("No image captured.");

  const modeInstructions = {
    translate: `Extract all visible text from this image accurately, translate it naturally into ${targetLang}, and briefly explain context or nuance in ${targetLang}. If there is no text, describe the image concisely in ${targetLang}.`,
    explain: `Examine this image (code, math, chart, diagram, UI, or foreign text). Extract any key text and explain clearly in ${targetLang} what it shows, how it works, or what it means.`,
    ocr: `Perform clean, accurate OCR on this image. Preserve line breaks, punctuation, and code formatting exactly inside "extracted_text". Put the same cleaned text in "translation" and a 1-sentence summary in "explanation" in ${targetLang}.`,
    ask: `${prompt || "Explain this image"} Answer clearly in ${targetLang} and extract any relevant visible text.`,
  };

  const messages = [
    {
      role: "system",
      content: [
        "You are Lexora Vision, a precise multimodal translator, OCR engine, and visual explainer.",
        "Reply immediately with valid JSON only. No markdown fences.",
        'Schema: {"detected_language":"","extracted_text":"exact visible text preserving line breaks, or empty string","translation":"natural translation, OCR text, or main answer","explanation":"2-3 clear sentences","grammar_notes":[{"term":"","note":""}]}',
        "/no_think",
      ].join("\n"),
    },
    {
      role: "user",
      content: [
        { type: "text", text: modeInstructions[snipMode] || modeInstructions.translate },
        { type: "image_url", image_url: { url: finalDataUrl } },
      ],
    },
  ];

  const llm = await callLLM(settings, messages, 1800);
  const parsed = parseAIJson(llm.content, {
    detected_language: "Image",
    extracted_text: "",
    translation: stripThinking(llm.content),
    explanation: "",
    grammar_notes: [],
  });

  parsed.snip_mode = snipMode;
  parsed.provider = llm.provider;
  parsed.model = llm.model;
  parsed.latency_ms = llm.latency_ms;
  parsed.image_preview = finalDataUrl;
  return parsed;
}

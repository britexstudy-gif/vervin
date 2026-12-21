export type PlanId = "free" | "pro" | "power";
export type WorkspaceView = "translate" | "rewrite" | "photo" | "search" | "saved";
export type ToneOption = "Natural" | "Concise" | "Formal" | "Casual";
export type PhotoMode = "translate" | "explain" | "ocr" | "ask";

export interface PlanSpec {
  id: PlanId;
  name: string;
  badge?: string;
  monthly: number;
  yearly: number;
  dailyLimit: number;
  charLimit: number;
  license?: string;
  features: string[];
}

export interface UserProfile {
  email: string;
  name: string;
  plan: PlanId;
}

export interface AuthSession {
  token: string;
  user: UserProfile;
  mode: "cloud" | "local";
}

export interface GrammarNote {
  term: string;
  note: string;
}

export interface AlternativeText {
  label: string;
  text: string;
}

export interface WebSource {
  title: string;
  url: string;
  snippet?: string;
}

export interface AnalysisResult {
  detected_language?: string;
  tone?: string;
  translation: string;
  pronunciation?: string;
  explanation?: string;
  ocr_text?: string;
  grammar_notes?: GrammarNote[];
  alternatives?: AlternativeText[];
  sources?: WebSource[];
  latency_ms?: number;
}

export interface SavedPhrase {
  id: string;
  source: string;
  translation: string;
  lang: string;
  date: string;
}

export interface FollowupMessage {
  id: string;
  question: string;
  answer: string;
}

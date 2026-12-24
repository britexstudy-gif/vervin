import type { AuthSession } from "../types";

// Public endpoint only; never put a secret or beta token in a frontend build.
const WORKER_URL = "https://vervin-edge-api.metalux1000.workers.dev";
const SESSION_KEY = "vervin_cloud_session_v2";

function validSession(value: unknown): value is AuthSession {
  if (!value || typeof value !== "object") return false;
  const s = value as AuthSession;
  return s.mode === "cloud" && /^[0-9a-f]{64}$/.test(s.token || "") &&
    typeof s.user?.email === "string" && typeof s.user?.name === "string" &&
    ["free", "pro", "power"].includes(s.user?.plan);
}

export function loadSession(): AuthSession | null {
  try {
    const raw = sessionStorage.getItem(SESSION_KEY);
    const value = raw ? JSON.parse(raw) : null;
    return validSession(value) ? value : null;
  } catch { return null; }
}

export function saveSession(session: AuthSession | null): void {
  try {
    if (!session) sessionStorage.removeItem(SESSION_KEY);
    else sessionStorage.setItem(SESSION_KEY, JSON.stringify(session));
  } catch { /* keep the in-memory session if storage is unavailable */ }
}

export async function restoreSession(): Promise<AuthSession | null> {
  const saved = loadSession();
  if (!saved) return null;
  try {
    const res = await fetch(WORKER_URL + "/api/auth/me", {
      headers: { Authorization: "Bearer " + saved.token },
      signal: AbortSignal.timeout(10000),
    });
    if (res.status === 401) { saveSession(null); return null; }
    if (!res.ok) return null;
    const data = await res.json();
    const next = { ...saved, user: data.user };
    if (!validSession(next)) { saveSession(null); return null; }
    return next;
  } catch { return null; }
}

export async function revokeSession(session: AuthSession): Promise<boolean> {
  try {
    const res = await fetch(WORKER_URL + "/api/auth/logout", {
      method: "POST",
      headers: { Authorization: "Bearer " + session.token, "Content-Type": "application/json" },
      body: "{}",
      signal: AbortSignal.timeout(10000),
      keepalive: true,
    });
    return res.ok;
  } catch { return false; }
}

export async function authenticate(
  mode: "login" | "signup",
  emailInput: string,
  password: string,
  _nameInput?: string
): Promise<AuthSession> {
  if (mode === "signup") throw new Error("Registration is invite-only while Vervin is in testing.");
  const email = emailInput.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) || email.length > 160) {
    throw new Error("Please enter a valid email address.");
  }
  if (!password || password.length > 128) throw new Error("Enter your password.");
  let res: Response;
  try {
    res = await fetch(WORKER_URL + "/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
      signal: AbortSignal.timeout(15000),
    });
  } catch { throw new Error("Could not connect to Vervin. Check your connection and try again."); }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || "Sign-in failed.");
  const session = { token: data.token, user: data.user, mode: "cloud" };
  if (!validSession(session)) throw new Error("Unexpected authentication response.");
  saveSession(session);
  return session;
}

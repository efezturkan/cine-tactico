"use client";
import type {
  ClaimAuthResponse,
  EmailStartResponse,
  HandleCheckResponse,
  HandleSetResponse,
  MeResponse,
  ProfileVisibility,
  ProgressSyncResponse,
  RevokeOrDeleteResponse,
  SessionResponse,
} from "../shared/protocol";
import {
  clearSessionToken,
  getNativeBridge,
  getSessionToken,
  isNativeApp,
  setSessionToken,
} from "./secureStorage";
import { apiUrl } from "../../online/client/bootstrap";

let inFlightSession: Promise<SessionResponse> | null = null;

function apiBase(): string {
  return apiUrl("identity");
}

function randomNonce(): string {
  try {
    const b = crypto.getRandomValues(new Uint8Array(18));
    return Array.from(b)
      .map((x) => x.toString(16).padStart(2, "0"))
      .join("");
  } catch {
    return `${Date.now().toString(36)}_${Math.random().toString(36).slice(2)}_${Math.random().toString(36).slice(2)}`;
  }
}

const FETCH_TIMEOUT_MS = 9000;

async function apiFetch(query: string, init: RequestInit = {}): Promise<Response> {
  if (typeof navigator !== "undefined" && navigator.onLine === false) {
    throw new Error("OFFLINE");
  }
  const headers = new Headers(init.headers);
  const native = isNativeApp();
  if (native) {
    headers.set("x-client-platform", "native");
    const token = await getSessionToken();
    if (token) headers.set("authorization", `Bearer ${token}`);
  }
  const ac = typeof AbortController !== "undefined" ? new AbortController() : null;
  const timer = ac ? setTimeout(() => ac.abort(), FETCH_TIMEOUT_MS) : null;
  try {
    const res = await fetch(`${apiBase()}${query}`, {
      ...init,
      headers,
      signal: init.signal ?? ac?.signal,
      credentials: native ? "omit" : "same-origin",
      cache: "no-store",
    });
    if (native && res.status === 401) {
      await clearSessionToken();
    }
    return res;
  } catch (err) {
    if (err instanceof Error && err.name === "AbortError") {
      throw new Error("NETWORK_TIMEOUT");
    }
    throw err;
  } finally {
    if (timer) clearTimeout(timer);
  }
}

async function parseErr(res: Response): Promise<never> {
  let code = String(res.status);
  try {
    const j = (await res.json()) as { error?: string; code?: string };
    if (j.code) code = j.code;
    else if (j.error) code = j.error;
  } catch {
    /* boş gövde */
  }
  throw new Error(code);
}

export async function getMe(): Promise<MeResponse> {
  const res = await apiFetch("?op=me", { method: "GET" });
  if (res.status === 401) return { authenticated: false };
  if (!res.ok) await parseErr(res);
  const data = (await res.json()) as MeResponse & { sessionToken?: string };
  if (data.authenticated && data.sessionToken) {
    await setSessionToken(data.sessionToken);
  }
  return data;
}

async function postSessionWithNonce(clientNonce: string): Promise<SessionResponse> {
  const res = await apiFetch("?op=session", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ client_nonce: clientNonce }),
  });
  if (!res.ok) await parseErr(res);
  const data = (await res.json()) as SessionResponse & { sessionToken?: string };
  if (data.sessionToken) await setSessionToken(data.sessionToken);
  return data;
}

export async function ensureSession(): Promise<SessionResponse> {
  if (inFlightSession) return inFlightSession;
  const nonce = randomNonce();
  const run = async () => {
    const locks = typeof navigator !== "undefined" ? (navigator as Navigator & { locks?: LockManager }).locks : undefined;
    if (locks?.request) {
      return locks.request("crosscut-identity-session", async () => {
        const me = await getMe();
        if (me.authenticated) return { authenticated: true as const, created: false, player: me.player };
        return postSessionWithNonce(nonce);
      });
    }
    const me = await getMe();
    if (me.authenticated) return { authenticated: true as const, created: false, player: me.player };
    return postSessionWithNonce(nonce);
  };
  inFlightSession = run().finally(() => {
    inFlightSession = null;
  });
  return inFlightSession;
}

export async function startEmailOtp(email: string, locale: "tr" | "en"): Promise<EmailStartResponse> {
  const res = await apiFetch("?op=email-start", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ email, locale }),
  });
  if (!res.ok) await parseErr(res);
  return (await res.json()) as EmailStartResponse;
}

export async function verifyEmailOtp(
  email: string,
  code: string,
  localMatches: number
): Promise<ClaimAuthResponse> {
  const res = await apiFetch("?op=email-verify", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ email, code, localMatches }),
  });
  if (!res.ok) await parseErr(res);
  const data = (await res.json()) as ClaimAuthResponse;
  if (data.status !== "confirm_switch" && data.sessionToken) {
    await setSessionToken(data.sessionToken);
  }
  return data;
}

export async function confirmAccountSwitch(
  provider: "email" | "apple" | "google",
  switchToken: string
): Promise<ClaimAuthResponse> {
  const op =
    provider === "apple"
      ? "apple-auth"
      : provider === "google"
      ? "google-confirm-switch"
      : "email-verify";
  const res = await apiFetch(`?op=${op}`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ switchToken, confirmSwitch: true }),
  });
  if (!res.ok) await parseErr(res);
  const data = (await res.json()) as ClaimAuthResponse;
  if (data.status !== "confirm_switch" && data.sessionToken) {
    await setSessionToken(data.sessionToken);
  }
  return data;
}

export function getGoogleSignInUrl(localMatches: number, returnTo: "/" | "/profile" = "/profile"): string {
  const lm = Math.max(0, Math.floor(Number.isFinite(localMatches) ? localMatches : 0));
  const q = new URLSearchParams({
    op: "google-start",
    localMatches: String(lm),
    returnTo,
  });
  return `/api/identity?${q.toString()}`;
}

export async function signInWithAppleNative(localMatches: number): Promise<ClaimAuthResponse> {
  const rawBytes = crypto.getRandomValues(new Uint8Array(24));
  const rawNonce = Array.from(rawBytes, (b) => b.toString(16).padStart(2, "0")).join("");
  const hashBuf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(rawNonce));
  const hashedNonce = Array.from(new Uint8Array(hashBuf), (b) => b.toString(16).padStart(2, "0")).join("");
  const apple = await getNativeBridge().signInWithApple?.({ nonce: hashedNonce });
  if (!apple?.identityToken) throw new Error("apple-cancelled");
  const res = await apiFetch("?op=apple-auth", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      identityToken: apple.identityToken,
      ...(apple.authorizationCode ? { authorizationCode: apple.authorizationCode } : {}),
      nonce: rawNonce,
      localMatches,
    }),
  });
  if (!res.ok) await parseErr(res);
  const data = (await res.json()) as ClaimAuthResponse;
  if (data.status !== "confirm_switch" && data.sessionToken) {
    await setSessionToken(data.sessionToken);
  }
  return data;
}

export async function checkHandle(handle: string): Promise<HandleCheckResponse> {
  const q = new URLSearchParams({ op: "handle-check", handle });
  const res = await apiFetch(`?${q.toString()}`, { method: "GET" });
  if (!res.ok) await parseErr(res);
  return (await res.json()) as HandleCheckResponse;
}

export async function setHandle(handle: string): Promise<HandleSetResponse> {
  const res = await apiFetch("?op=handle-set", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ handle }),
  });
  const body = (await res.json().catch(() => ({}))) as HandleSetResponse & { error?: string };
  if (!res.ok && !body.code) {
    throw new Error(body.error || String(res.status));
  }
  return body;
}

export async function updateIdentityProfile(patch: {
  avatarId?: string;
  favoriteDirector?: string | null;
  profileVisibility?: ProfileVisibility;
}): Promise<{ ok: boolean; player: SessionResponse["player"] }> {
  const res = await apiFetch("?op=profile-update", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(patch),
  });
  if (!res.ok) await parseErr(res);
  return (await res.json()) as { ok: boolean; player: SessionResponse["player"] };
}

export async function syncLegacyProgress(args: {
  wins: number;
  matches: number;
  dailyStreak: number;
  lastStreakDateUtc: string | null;
}): Promise<ProgressSyncResponse> {
  const res = await apiFetch("?op=progress-sync", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(args),
  });
  if (!res.ok) await parseErr(res);
  return (await res.json()) as ProgressSyncResponse;
}

export async function revokeIdentitySession(): Promise<RevokeOrDeleteResponse> {
  const res = await apiFetch("?op=revoke", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: "{}",
  });
  await clearSessionToken();
  if (!res.ok) await parseErr(res);
  return (await res.json()) as RevokeOrDeleteResponse;
}

export async function deleteIdentityAccount(): Promise<RevokeOrDeleteResponse> {
  const res = await apiFetch("?op=delete", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: "{}",
  });
  if (!res.ok) await parseErr(res);
  await clearSessionToken();
  return (await res.json()) as RevokeOrDeleteResponse;
}

// ── Sahne: seviye, rütbe, görevler, Makara (sunucu hesaplar; ham puan istemciye gelmez) ──
import type { ProgressView } from "../../../core/progression/view";

export async function getProgress(): Promise<ProgressView> {
  const res = await apiFetch("?op=progress", { method: "GET" });
  if (!res.ok) await parseErr(res);
  return ((await res.json()) as { progress: ProgressView }).progress;
}

async function progressPost(op: string, body: Record<string, unknown>): Promise<{ progress: ProgressView; reward?: { xp: number; makara: number; levelsGained: number[] } }> {
  const res = await apiFetch(`?op=${op}`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!res.ok) await parseErr(res);
  return (await res.json()) as { progress: ProgressView; reward?: { xp: number; makara: number; levelsGained: number[] } };
}

export const claimQuest = (id: string) => progressPost("quest-claim", { id });
export const buyCosmetic = (id: string) => progressPost("shop-buy", { id });
export const setFavoriteFilms = (ids: string[]) => progressPost("favorites-set", { ids });
export const swapQuest = (id: string) => progressPost("quest-swap", { id });
export const setAchievementShowcase = (ids: string[]) => progressPost("ach-showcase", { ids });
export const equipCosmetic = (slot: string, id: string | null) => progressPost("shop-equip", { slot, id });

import type { LeaderboardView } from "../../../core/progression/leaderboard";

/** Sıralama: herkes görür (oturum isteğe bağlı; varsa kendi satırın `me` olarak döner). */
export async function getLeaderboard(limit = 10): Promise<LeaderboardView> {
  const res = await apiFetch(`?op=leaderboard&limit=${limit}`, { method: "GET" });
  if (!res.ok) throw new Error(res.status === 429 ? "rate" : "leaderboard");
  return (await res.json()) as LeaderboardView;
}

import type { DashboardView } from "../../../core/progression/dashboard";

export async function getDashboard(): Promise<DashboardView> {
  const res = await apiFetch("?op=dashboard", { method: "GET" });
  if (!res.ok) throw new Error(res.status === 429 ? "rate" : "dashboard");
  return ((await res.json()) as { dashboard: DashboardView }).dashboard;
}

import type { AchStatsView } from "../../../core/progression/achStats";

/** Başarım nadirliği (toplu yüzde); yeterli oyuncu yoksa null. Hata sessizce null sayılır, ekran çalışmaya devam eder. */
export async function getAchStats(): Promise<AchStatsView | null> {
  const res = await apiFetch("?op=ach-stats", { method: "GET" });
  if (!res.ok) return null;
  return ((await res.json()) as { stats: AchStatsView | null }).stats ?? null;
}

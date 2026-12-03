"use client";
import type {
  HandleCheckResponse,
  HandleSetResponse,
  MeResponse,
  ProfileVisibility,
  ProgressSyncResponse,
  RevokeOrDeleteResponse,
  SessionResponse,
} from "../shared/protocol";

const API = "/api/identity";
let inFlightSession: Promise<SessionResponse> | null = null;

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
  const res = await fetch(`${API}?op=me`, {
    method: "GET",
    credentials: "same-origin",
    cache: "no-store",
  });
  if (res.status === 401) return { authenticated: false };
  if (!res.ok) await parseErr(res);
  return (await res.json()) as MeResponse;
}

async function postSessionWithNonce(clientNonce: string): Promise<SessionResponse> {
  const res = await fetch(`${API}?op=session`, {
    method: "POST",
    credentials: "same-origin",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ client_nonce: clientNonce }),
    cache: "no-store",
  });
  if (!res.ok) await parseErr(res);
  return (await res.json()) as SessionResponse;
}

/**
 * Aynı tarayıcıda eşzamanlı çağrılarda tek misafir kaydı garantiler
 * (navigator.locks + tek in-flight promise + tek kullanımlık client_nonce).
 */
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

export async function checkHandle(handle: string): Promise<HandleCheckResponse> {
  const q = new URLSearchParams({ op: "handle-check", handle });
  const res = await fetch(`${API}?${q.toString()}`, {
    method: "GET",
    credentials: "same-origin",
    cache: "no-store",
  });
  if (!res.ok) await parseErr(res);
  return (await res.json()) as HandleCheckResponse;
}

export async function setHandle(handle: string): Promise<HandleSetResponse> {
  const res = await fetch(`${API}?op=handle-set`, {
    method: "POST",
    credentials: "same-origin",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ handle }),
    cache: "no-store",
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
  const res = await fetch(`${API}?op=profile-update`, {
    method: "POST",
    credentials: "same-origin",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(patch),
    cache: "no-store",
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
  const res = await fetch(`${API}?op=progress-sync`, {
    method: "POST",
    credentials: "same-origin",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(args),
    cache: "no-store",
  });
  if (!res.ok) await parseErr(res);
  return (await res.json()) as ProgressSyncResponse;
}

export async function revokeIdentitySession(): Promise<RevokeOrDeleteResponse> {
  const res = await fetch(`${API}?op=revoke`, {
    method: "POST",
    credentials: "same-origin",
    headers: { "content-type": "application/json" },
    body: "{}",
    cache: "no-store",
  });
  if (!res.ok) await parseErr(res);
  return (await res.json()) as RevokeOrDeleteResponse;
}

export async function deleteIdentityAccount(): Promise<RevokeOrDeleteResponse> {
  const res = await fetch(`${API}?op=delete`, {
    method: "POST",
    credentials: "same-origin",
    headers: { "content-type": "application/json" },
    body: "{}",
    cache: "no-store",
  });
  if (!res.ok) await parseErr(res);
  return (await res.json()) as RevokeOrDeleteResponse;
}

/**
 * Sunucu deposu: Upstash Redis (REST, fetch ile) ya da yerel geliştirme/test için bellek.
 * Yalnızca sunucu tarafında kullanılır.
 */
export interface Store {
  get(key: string): Promise<string | null>;
  /** Toplu okuma: Upstash'ta tek komut sayılır (açık oda listesi bunu kullanır). */
  mget(keys: string[]): Promise<(string | null)[]>;
  set(key: string, value: string, ttlS?: number): Promise<void>;
  setNx(key: string, value: string, ttlMs: number): Promise<boolean>;
  del(key: string): Promise<void>;
  rpush(key: string, value: string): Promise<void>;
  lpop(key: string): Promise<string | null>;
  incr(key: string, ttlS: number): Promise<number>;
}

export function memoryStore(clock: () => number = Date.now): Store {
  const kv = new Map<string, { v: string; exp: number }>();
  const lists = new Map<string, string[]>();
  const alive = (k: string) => {
    const e = kv.get(k);
    if (!e) return null;
    if (e.exp && e.exp < clock()) { kv.delete(k); return null; }
    return e;
  };
  return {
    async get(k) { return alive(k)?.v ?? null; },
    async mget(ks) { return ks.map((k) => alive(k)?.v ?? null); },
    async set(k, v, ttl) { kv.set(k, { v, exp: ttl ? clock() + ttl * 1000 : 0 }); },
    async setNx(k, v, ttlMs) { if (alive(k)) return false; kv.set(k, { v, exp: clock() + ttlMs }); return true; },
    async del(k) { kv.delete(k); },
    async rpush(k, v) { const l = lists.get(k) ?? []; l.push(v); lists.set(k, l); },
    async lpop(k) { return lists.get(k)?.shift() ?? null; },
    async incr(k, ttl) { const cur = Number(alive(k)?.v ?? 0) + 1; kv.set(k, { v: String(cur), exp: alive(k)?.exp || clock() + ttl * 1000 }); return cur; },
  };
}

export function upstashStore(url: string, token: string): Store {
  const run = async (cmd: (string | number)[]): Promise<unknown> => {
    const r = await fetch(url, { method: "POST", headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" }, body: JSON.stringify(cmd) });
    if (!r.ok) throw new Error(`store ${r.status}`);
    return ((await r.json()) as { result: unknown }).result;
  };
  return {
    async get(k) { return (await run(["GET", k])) as string | null; },
    async mget(ks) { return ks.length === 0 ? [] : ((await run(["MGET", ...ks])) as (string | null)[]); },
    async set(k, v, ttl) { await run(ttl ? ["SET", k, v, "EX", ttl] : ["SET", k, v]); },
    async setNx(k, v, ttlMs) { return (await run(["SET", k, v, "NX", "PX", ttlMs])) === "OK"; },
    async del(k) { await run(["DEL", k]); },
    async rpush(k, v) { await run(["RPUSH", k, v]); },
    async lpop(k) { return (await run(["LPOP", k])) as string | null; },
    async incr(k, ttl) { const n = Number(await run(["INCR", k])); if (n === 1) await run(["EXPIRE", k, ttl]); return n; },
  };
}

export function storeFromEnv(env: Record<string, string | undefined>): Store {
  const url = env.KV_REST_API_URL || env.UPSTASH_REDIS_REST_URL;
  const token = env.KV_REST_API_TOKEN || env.UPSTASH_REDIS_REST_TOKEN;
  if (url && token) return upstashStore(url, token);
  return memoryStore();
}

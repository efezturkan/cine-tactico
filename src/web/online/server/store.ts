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
  delIfEq(key: string, value: string): Promise<void>;
  rpush(key: string, value: string, ttlS?: number, maxLen?: number): Promise<void>;
  lpop(key: string): Promise<string | null>;
  incr(key: string, ttlS: number): Promise<number>;
}

export function memoryStore(clock: () => number = Date.now): Store {
  const kv = new Map<string, { v: string; exp: number }>();
  const lists = new Map<string, { items: string[]; exp: number }>();
  const alive = (k: string) => {
    const e = kv.get(k);
    if (!e) return null;
    if (e.exp && e.exp < clock()) { kv.delete(k); return null; }
    return e;
  };
  const aliveList = (k: string) => {
    const e = lists.get(k);
    if (!e) return null;
    if (e.exp && e.exp < clock()) { lists.delete(k); return null; }
    return e;
  };
  return {
    async get(k) { return alive(k)?.v ?? null; },
    async mget(ks) { return ks.map((k) => alive(k)?.v ?? null); },
    async set(k, v, ttl) { kv.set(k, { v, exp: ttl ? clock() + ttl * 1000 : 0 }); },
    async setNx(k, v, ttlMs) { if (alive(k)) return false; kv.set(k, { v, exp: clock() + ttlMs }); return true; },
    async del(k) { kv.delete(k); },
    async delIfEq(k, val) { const cur = alive(k); if (cur && cur.v === val) kv.delete(k); },
    async rpush(k, v, ttlS = 120, maxLen = 64) {
      const e = aliveList(k) ?? { items: [], exp: 0 };
      e.items.push(v);
      if (e.items.length > maxLen) e.items = e.items.slice(-maxLen);
      e.exp = clock() + ttlS * 1000;
      lists.set(k, e);
    },
    async lpop(k) {
      const e = aliveList(k);
      if (!e || e.items.length === 0) return null;
      return e.items.shift() ?? null;
    },
    async incr(k, ttl) { const cur = Number(alive(k)?.v ?? 0) + 1; kv.set(k, { v: String(cur), exp: alive(k)?.exp || clock() + ttl * 1000 }); return cur; },
  };
}

export function upstashStore(url: string, token: string): Store {
  const run = async (cmd: (string | number)[]): Promise<unknown> => {
    const r = await fetch(url, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify(cmd),
      signal: AbortSignal.timeout(3000),
    });
    if (!r.ok) throw new Error(`store ${r.status}`);
    const body = (await r.json()) as { result: unknown; error?: string };
    if (body.error) throw new Error(body.error);
    return body.result;
  };
  return {
    async get(k) { return (await run(["GET", k])) as string | null; },
    async mget(ks) { return ks.length === 0 ? [] : ((await run(["MGET", ...ks])) as (string | null)[]); },
    async set(k, v, ttl) { await run(ttl ? ["SET", k, v, "EX", ttl] : ["SET", k, v]); },
    async setNx(k, v, ttlMs) { return (await run(["SET", k, v, "NX", "PX", ttlMs])) === "OK"; },
    async del(k) { await run(["DEL", k]); },
    async delIfEq(k, val) {
      await run(["EVAL", "if redis.call('get',KEYS[1])==ARGV[1] then return redis.call('del',KEYS[1]) else return 0 end", 1, k, val]);
    },
    async rpush(k, v, ttlS = 120, maxLen = 64) {
      await run([
        "EVAL",
        "redis.call('RPUSH',KEYS[1],ARGV[1]); redis.call('LTRIM',KEYS[1],-tonumber(ARGV[2]),-1); redis.call('EXPIRE',KEYS[1],tonumber(ARGV[3])); return 1",
        1,
        k,
        v,
        maxLen,
        ttlS,
      ]);
    },
    async lpop(k) { return (await run(["LPOP", k])) as string | null; },
    async incr(k, ttl) {
      return Number(
        await run([
          "EVAL",
          "local n=redis.call('INCR',KEYS[1]); if n==1 or redis.call('TTL',KEYS[1])<0 then redis.call('EXPIRE',KEYS[1],tonumber(ARGV[1])) end; return n",
          1,
          k,
          ttl,
        ])
      );
    },
  };
}

export function storeFromEnv(env: Record<string, string | undefined>): Store {
  const url = env.KV_REST_API_URL || env.UPSTASH_REDIS_REST_URL;
  const token = env.KV_REST_API_TOKEN || env.UPSTASH_REDIS_REST_TOKEN;
  if (url && token) return upstashStore(url, token);
  if (env.VERCEL_ENV === "production" || env.VERCEL_ENV === "preview") {
    throw new Error("missing-redis-store");
  }
  return memoryStore();
}

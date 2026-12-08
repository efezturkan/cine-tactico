// Vercel işlevi girişi: `npm run build:api` bunu api/online.mjs olarak paketler.
import { handle } from "../src/web/online/server/handler";
import { storeFromEnv } from "../src/web/online/server/store";
import { identityDbFromEnv } from "../src/web/identity/server/db";
import { resolveSessionSecret } from "../src/web/identity/server/session";

const env = process.env as Record<string, string | undefined>;
let cachedStore: ReturnType<typeof storeFromEnv> | null = null;
function getStore() {
  if (!cachedStore) cachedStore = storeFromEnv(env);
  return cachedStore;
}
// Güvenli sınırlar: ortam değişkeniyle değiştirilebilir, geçersiz değer varsayılana düşer, üst sınırla korunur.
const num = (v: string | undefined, max: number) => {
  if (!v || !/^\d{1,5}$/.test(v)) return undefined;
  const n = Number(v);
  return n >= 1 && n <= max ? n : undefined;
};
const limits = {
  ...(num(env.ONLINE_DAILY_MATCH_CAP, 50_000) !== undefined ? { dailyMatches: num(env.ONLINE_DAILY_MATCH_CAP, 50_000)! } : {}),
  ...(num(env.ONLINE_DAILY_PER_PLAYER_CAP, 500) !== undefined ? { dailyPerPlayer: num(env.ONLINE_DAILY_PER_PLAYER_CAP, 500)! } : {}),
  ...(num(env.ONLINE_PUBLIC_ROOM_CAP, 200) !== undefined ? { publicRooms: num(env.ONLINE_PUBLIC_ROOM_CAP, 200)! } : {}),
};
// Yerel geliştirmede/testte DB yoksa takma adlı misafir modu açılır; preview/prod veya ortam değişkeni tanımlıyken hata yutulmaz (fail-closed -> 503).
function resolveOnlineIdentityDeps(): { identityDb?: ReturnType<typeof identityDbFromEnv>; sessionSecret?: string } {
  const isStrictEnv = env.VERCEL_ENV === "production" || env.VERCEL_ENV === "preview";
  const hasIdentityEnv = Boolean(env.DATABASE_URL?.trim() || env.SESSION_SECRET?.trim());
  if (!isStrictEnv && !hasIdentityEnv) return {};
  return { identityDb: identityDbFromEnv(env), sessionSecret: resolveSessionSecret(env) };
}
// Depo (Redis) veya kimlik veritabanı erişilemezse çökme değil temiz "yoğun" yanıtı: istemci uyarı gösterir, bot seçeneği kalır.
const run = async (req: Request) => {
  try {
    return await handle(req, getStore(), Date.now(), limits, resolveOnlineIdentityDeps());
  } catch {
    return new Response(JSON.stringify({ error: "busy" }), {
      status: 503,
      headers: {
        "content-type": "application/json; charset=utf-8",
        "cache-control": "no-store",
        "x-content-type-options": "nosniff",
        "x-frame-options": "DENY",
        "x-robots-tag": "noindex, noai, noimageai",
      },
    });
  }
};
export const maxDuration = 10;
export const GET = run;
export const POST = run;
export const OPTIONS = run;

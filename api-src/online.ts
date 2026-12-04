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
// Güvenli sınırlar (ücretsiz katman): ortam değişkeniyle değiştirilebilir, geçersiz değer varsayılana düşer.
const num = (v: string | undefined) => (v && /^\d{1,5}$/.test(v) ? Number(v) : undefined);
const limits = {
  ...(num(env.ONLINE_DAILY_MATCH_CAP) !== undefined ? { dailyMatches: num(env.ONLINE_DAILY_MATCH_CAP)! } : {}),
  ...(num(env.ONLINE_PUBLIC_ROOM_CAP) !== undefined ? { publicRooms: num(env.ONLINE_PUBLIC_ROOM_CAP)! } : {}),
};
// Kimlik katmanı (Neon + oturum sırrı) kurulu değilse online yine çalışır (takma adlı misafir akışı): kimlik yokluğu online'ı düşürmez.
function identityDeps(): { identityDb?: ReturnType<typeof identityDbFromEnv>; sessionSecret?: string } {
  try {
    return { identityDb: identityDbFromEnv(env), sessionSecret: resolveSessionSecret(env) };
  } catch {
    return {};
  }
}
// Depo (Redis) veya kimlik veritabanı erişilemezse çökme değil temiz "yoğun" yanıtı: istemci uyarı gösterir, bot seçeneği kalır.
const run = async (req: Request) => {
  try {
    return await handle(req, getStore(), Date.now(), limits, identityDeps());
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

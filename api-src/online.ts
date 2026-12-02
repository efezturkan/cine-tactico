// Vercel işlevi girişi: `npm run build:api` bunu api/online.mjs olarak paketler.
import { handle } from "../src/web/online/server/handler";
import { storeFromEnv } from "../src/web/online/server/store";

const env = process.env as Record<string, string | undefined>;
const store = storeFromEnv(env);
// Güvenli sınırlar (ücretsiz katman): ortam değişkeniyle değiştirilebilir, geçersiz değer varsayılana düşer.
const num = (v: string | undefined) => (v && /^\d{1,5}$/.test(v) ? Number(v) : undefined);
const limits = {
  ...(num(env.ONLINE_DAILY_MATCH_CAP) !== undefined ? { dailyMatches: num(env.ONLINE_DAILY_MATCH_CAP)! } : {}),
  ...(num(env.ONLINE_PUBLIC_ROOM_CAP) !== undefined ? { publicRooms: num(env.ONLINE_PUBLIC_ROOM_CAP)! } : {}),
};
const run = (req: Request) => handle(req, store, Date.now(), limits);
export const GET = run;
export const POST = run;

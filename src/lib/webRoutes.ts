/**
 * Web rotaları: tek kaynak. Saf fonksiyonlar (React/DOM yok), testlenebilir.
 * Statik dışa aktarımda her rota gerçek bir HTML dosyası olur; oyun yine tek istemci uygulamasıdır.
 * iOS hedefinde yalnızca "/" üretilir (bkz. app/[[...slug]]/page.tsx).
 */
import { getGlobalDailyDateKey } from "@/utils/dateUtils";

export type WebRouteName =
  | "HOME"
  | "CLASSIC"
  | "REVERSE"
  | "CONCEPT"
  | "BOARDS"
  | "PROFILE"
  | "DAILY"
  | "ARCHIVE"
  | "STATS"
  | "ROOM";

export interface WebRoute {
  name: WebRouteName;
  /** Yalnızca DAILY: /daily/[n] sayısı (yoksa bugün). */
  edition?: number;
  /** Yalnızca ROOM: /room/[kod] davet kodu (yoksa boş oda sayfası). */
  code?: string;
}

/** Lansman günü UTC 2026-11-05 = NO.1 (dateUtils.getDailyEditionNumber ile aynı). */
const LAUNCH_UTC = Date.UTC(2026, 10, 5);
const DAY_MS = 86_400_000;

/** Statik üretimde bugünden kaç gün ilerisi önceden üretilir (derleme sonrası geçen günler 404 olmasın). */
export const FUTURE_EDITION_BUFFER = 30;

export function currentEdition(now: Date = new Date()): number {
  const today = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  return Math.max(1, Math.floor((today - LAUNCH_UTC) / DAY_MS) + 1);
}

export function editionToDateKey(n: number): string {
  return getGlobalDailyDateKey(new Date(LAUNCH_UTC + (n - 1) * DAY_MS));
}

const SIMPLE: Record<string, WebRouteName> = {
  "": "HOME",
  classic: "CLASSIC",
  reverse: "REVERSE",
  concept: "CONCEPT",
  boards: "BOARDS",
  profile: "PROFILE",
  daily: "DAILY",
  archive: "ARCHIVE",
  stats: "STATS",
  room: "ROOM",
};

/** Yol adını rotaya çevirir; tanınmayan yol null (çağıran ana sayfaya düşer). */
export function parseRoute(pathname: string): WebRoute | null {
  const clean = pathname.split(/[?#]/)[0].replace(/\/+$/, "").replace(/^\/+/, "");
  const parts = clean === "" ? [] : clean.split("/");
  if (parts.length === 0) return { name: "HOME" };
  if (parts.length === 1 && Object.hasOwn(SIMPLE, parts[0])) return { name: SIMPLE[parts[0]] };
  if (parts.length === 2 && parts[0] === "daily" && /^[1-9]\d{0,3}$/.test(parts[1])) {
    return { name: "DAILY", edition: Number(parts[1]) };
  }
  if (parts.length === 2 && parts[0] === "room" && /^[A-Za-z0-9]{6}$/.test(parts[1])) {
    return { name: "ROOM", code: parts[1].toUpperCase() };
  }
  return null;
}

export function routeToPath(route: WebRoute): string {
  switch (route.name) {
    case "HOME": return "/";
    case "CLASSIC": return "/classic";
    case "REVERSE": return "/reverse";
    case "CONCEPT": return "/concept";
    case "BOARDS": return "/boards";
    case "PROFILE": return "/profile";
    case "ARCHIVE": return "/archive";
    case "STATS": return "/stats";
    case "ROOM": return route.code ? `/room/${route.code}` : "/room";
    case "DAILY": return route.edition ? `/daily/${route.edition}` : "/daily";
  }
}

export type QueueModeKey = "CLASSIC" | "REVERSE_CAST" | "CINE_CONCEPT" | "SINEFIL";

export function modeToRoute(mode: QueueModeKey): WebRoute {
  if (mode === "REVERSE_CAST") return { name: "REVERSE" };
  if (mode === "CINE_CONCEPT" || mode === "SINEFIL") return { name: "CONCEPT" };
  return { name: "CLASSIC" };
}

export function routeToMode(route: WebRoute): QueueModeKey | null {
  if (route.name === "CLASSIC") return "CLASSIC";
  if (route.name === "REVERSE") return "REVERSE_CAST";
  if (route.name === "CONCEPT") return "CINE_CONCEPT";
  return null;
}

/** Statik üretilecek tüm yollar (optional catch-all slug dizileri). `maxEdition` verilmezse bugünden hesaplanır. */
export function listStaticSlugs(maxEdition: number = currentEdition() + FUTURE_EDITION_BUFFER): { slug: string[] }[] {
  const out: { slug: string[] }[] = [{ slug: [] }];
  for (const key of Object.keys(SIMPLE)) {
    if (key) out.push({ slug: [key] });
  }
  for (let n = 1; n <= maxEdition; n++) out.push({ slug: ["daily", String(n)] });
  return out;
}

export interface RouteMeta {
  title: string;
  description: string;
  /** Breadcrumb adı (HOME için boş). */
  crumb: string;
}

export function getRouteMeta(route: WebRoute): RouteMeta {
  const base = "Crosscut";
  switch (route.name) {
    case "CLASSIC":
      return {
        crumb: "Classic Duel",
        title: `Classic Duel: actor × director movie trivia | ${base}`,
        description: "Play the Classic Duel free in your browser: name a film that fits both an actor and a director clue before the 12-second clock runs out.",
      };
    case "REVERSE":
      return {
        crumb: "Reverse Frame",
        title: `Reverse Frame: name the actor in both films | ${base}`,
        description: "Play Reverse Frame free in your browser: two films, one shared actor. Name the cast member who connects them in 12 seconds.",
      };
    case "CONCEPT":
      return {
        crumb: "Cinephile Concept",
        title: `Cinephile Concept: theme × genre movie trivia | ${base}`,
        description: "Play Cinephile Concept free in your browser: pick the film that fits a theme and a genre clue, then beat the bot.",
      };
    case "BOARDS":
      return {
        crumb: "Boards",
        title: `Movie trivia boards and modes | ${base}`,
        description: "Pick a mode or a featured board and play a free 3×3 movie trivia duel in your browser.",
      };
    case "PROFILE":
      return {
        crumb: "Cinephile Card",
        title: `Your Cinephile Card | ${base}`,
        description: "Your Crosscut record, favorite director and daily streak. Stored on this device, no account needed.",
      };
    case "ARCHIVE":
      return {
        crumb: "Archive",
        title: `Daily Reel archive: play the days you missed | ${base}`,
        description: "Every Daily Reel since launch. Play the days you missed, see which ones you finished, and keep your own streak honest.",
      };
    case "STATS":
      return {
        crumb: "Stats",
        title: `Your stats: streaks, win rate and Cult Score | ${base}`,
        description: "Your Crosscut stats on this device: matches, win rate, current and longest daily streak, average Cult Score.",
      };
    case "ROOM":
      return {
        crumb: "Private room",
        title: `Join a private room | ${base}`,
        description: "Open invite link for a Crosscut private room. Play a friend head to head in the browser, no account needed.",
      };
    case "DAILY":
      return route.edition
        ? {
            crumb: `Daily Reel #${route.edition}`,
            title: `Daily Reel #${route.edition}: one shared movie puzzle | ${base}`,
            description: `Play Daily Reel #${route.edition}, one shared 3×3 movie puzzle, free in your browser. One attempt per edition, no account.`,
          }
        : {
            crumb: "Daily Reel",
            title: `Daily Reel: today's shared movie puzzle | ${base}`,
            description: "Play today's Daily Reel, one shared 3×3 movie puzzle for everyone, free in your browser. One attempt a day, no account.",
          };
    case "HOME":
    default:
      return { crumb: "", title: "", description: "" };
  }
}

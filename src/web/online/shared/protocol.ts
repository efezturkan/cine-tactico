/**
 * Web misafir eşleşmesi: istemci ile sunucu arasındaki sözleşme.
 * Hesap yok: oyuncu tarayıcıda rastgele bir gizli anahtar (pid) üretir; sunucu yalnızca özetini tutar.
 * İstemci hiçbir sonucu belirlemez: hamleyi sunucu `src/core` kurallarıyla doğrular, saat sunucunundur.
 */
import type { GameBoard } from "@/core";
import type { DeckId } from "@/data/decks";
import { containsProfanity } from "../../identity/shared/handle";

export type OnlineMode = "CLASSIC" | "REVERSE_CAST" | "CINE_CONCEPT";
export type QuickQueueMode = OnlineMode | "RANDOM";
/** Oda ayarı: rastgele veya sabit 3 moddan biri, zorluk şeridi ve hamle süresi. */
export type RoomMode = QuickQueueMode;
/** Zorluk şeridi: Popüler Gişe = CAYLAK, Festival = SEYIRCI, Arşiv = SINEFIL. Ters Kadrajda şerit yoktur. */
export type Lane = "CAYLAK" | "SEYIRCI" | "SINEFIL";
/** Hamle süresi saniye; 0 = süresiz. */
export type ClockSeconds = 12 | 30 | 0;
export type RoomPhase = "LOBBY" | "PLAYING" | "POST_MATCH";
export interface SeriesScore {
  X: number;
  O: number;
  draws: number;
}
/** `deck` verilirse mod ve zorluk seçkiden gelir (sunucu zorlar); her maçta seçkiden yeni tohumla taze 3×3 çıkar. */
export interface RoomSettings { mode: RoomMode; lane: Lane; clock: ClockSeconds; deck?: DeckId }
export const DEFAULT_ROOM: RoomSettings = { mode: "CLASSIC", lane: "SEYIRCI", clock: 12 };
export const ROOM_CODE_LEN = 6;
export const REMATCH_TIMEOUT_MS = 20_000;
export const READY_WAIT_HINT_MS = 45_000;
/** Rakip bu kadar süre hiç görünmezse maç hükmen biter. */
export const DISCONNECT_S = 45;
export interface PublicRoom { code: string; name: string; title?: string; mode: RoomMode; lane: Lane; clock: ClockSeconds; deck?: DeckId; ageS: number }
export const ROOM_TITLE_MAX = 24;
const ROOM_LINK_RE = /(https?:|www\.|\.com|\.net|\.org|\.io|\.tr|t\.me|discord\.gg|insta)/i;

/** İsteğe bağlı oda adı süzgeci: en fazla 24 karakter, URL/reklam ve küfür engelli. */
export function cleanRoomTitle(raw: unknown): string {
  const s = String(raw ?? "")
    .replace(/[^A-Za-z0-9\u00C0-\u024F\u0130\u0131 _.\-&!?']/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, ROOM_TITLE_MAX);
  if (s.length < 2) return "";
  if (ROOM_LINK_RE.test(s) || containsProfanity(s)) return "";
  return s;
}
export const SHOT_CLOCK_MS = 12_000;
/** Ağ gecikmesi payı: bu kadar geç gelen cevap kabul edilir */
export const CLOCK_GRACE_MS = 800;
/** Bağlantı sinyali (hb) süresi: sekmesi kapanan oyuncu/kurucu bu kadar sonra "yok" sayılır. İstemci en az bunun yarısı sıklıkta yoklar. */
export const QUEUE_TTL_S = 30;
export const MATCH_TTL_S = 1800;
/**
 * Yoklama aralıkları (ücretsiz Redis kotası: ayda 500K komut). Maç içinde sırası olan oyuncu sık yoklamaz:
 * kendi sırasında 15 sn'de bir nabız, rakibin sırasında 3 sn, Altın Makara'da 1 sn, süre dolunca hemen.
 */
export const POLL_WAIT_MS = 3000;
export const POLL_OWN_TURN_MS = 15_000;
export const POLL_GOLDEN_MS = 1000;
export const POLL_HOST_MS = 4000;
export const POLL_LOBBY_MS = 8000;
/** Hızlı eşleşmede rakip bulunamazsa arama bu kadar sonra bırakılır (botla oyna önerilir). */
export const QUICK_SEARCH_MAX_S = 90;
export const POLL_MS = POLL_WAIT_MS;

/** Güvenli sınırlar: ücretsiz katmanda fatura/çökme olmasın. Env ile (ONLINE_*) değiştirilebilir. */
export interface Limits {
  /** Günde en çok kaç online maç başlar (Redis komut bütçesi: maç başına ~600 komut) */
  dailyMatches: number;
  /** Tek oyuncunun günde başlatabileceği/katılabileceği en çok maç (tek çiftin herkesin kotasını bitirmesini önler) */
  dailyPerPlayer: number;
  /** Aynı anda listelenen en çok açık oda */
  publicRooms: number;
  /** 15 dakikada en çok kaç oda kurulur (özel + açık) */
  roomsPer15Min: number;
}
export const DEFAULT_LIMITS: Limits = { dailyMatches: 400, dailyPerPlayer: 20, publicRooms: 20, roomsPer15Min: 150 };

export type Side = "X" | "O";
export type QueueType = "quick" | "room_private" | "room_public";

/** Tam davet URL'si veya ?oda= / ?room= parametresinden 6 haneli oda kodunu ayıklar. */
export function extractRoomCode(raw: string): string {
  const s = String(raw ?? "").trim();
  const pathMatch = s.match(/\/(?:room|r)\/([A-Za-z0-9]{6})(?:[/?#]|$)/i);
  if (pathMatch) return pathMatch[1].toUpperCase();
  const queryMatch = s.match(/[?&](?:oda|room)=([A-Za-z0-9]{6})(?:&|$)/i);
  if (queryMatch) return queryMatch[1].toUpperCase();
  return s.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, ROOM_CODE_LEN);
}

/** Teldeki hücre: film kimliği (istemci kendi veritabanından film nesnesini geri kurar). */
export interface WireCell {
  by: Side | "NEUTRAL";
  movieId?: string;
  /** Ters Kadraj: yazılan ortak oyuncu (sunucunun eşleştirdiği yazım) */
  actor?: string;
  points?: number;
  rarityScore?: number;
  answerSeconds?: number;
  locked?: boolean;
}

export interface PublicGoldenReel {
  active: boolean;
  startedAt: number;
  deadline: number;
}

/** Maç sonunda yeni açılan başarım basamağı. Ad yalnız açıldığı anda gönderilir (gizli başarımın adı önceden sızmaz). */
export interface PublicAchievementUnlock { id: string; step: number; steps: number; makara: number; tr: string; en: string }

export interface PublicMatchRematch {
  meRequested: boolean;
  oppRequested: boolean;
  expiresAt?: number;
  nextMatchId?: string;
  roomReturnedToLobby?: boolean;
}

export interface PublicMatch {
  id: string;
  mode: OnlineMode;
  queueType?: QueueType;
  roomCode?: string;
  roomIsHost?: boolean;
  seriesScore?: SeriesScore;
  rematch?: PublicMatchRematch;
  board: GameBoard;
  me: Side;
  names: { X: string; O: string };
  /** Takılı kozmetikler (yalnız görünüm; kimliği oyuncu kimliği olan taraflar için). Ham puan asla taşınmaz. */
  cosmetics?: { X?: Record<string, string>; O?: Record<string, string> };
  /** Hızlı eşleşme rövanş zinciri: aynı iki oyuncu arasındaki seri (yalnız rövanşta; bitmiş maç dahil). */
  h2h?: { me: number; opp: number; draws: number };
  /** Taraf avatarları (yalnız görünüm kimliği; bilinmeyen kimlik istemcide varsayılana düşer). */
  avatars?: { X?: string; O?: string };
  /** Biten maçın bu oyuncuya yazılan ödülü (yalnız bitmiş maçta, kimlikli oyuncu için). Ham puan taşımaz. */
  reward?: { xp: number; makara: number; ranked: boolean; ach?: PublicAchievementUnlock[] };
  cells: (WireCell | null)[];
  attempts: Record<number, { X: boolean; O: boolean }>;
  usedMovieIds: string[];
  turn: Side;
  consecutiveMisses: number;
  goldenReel: PublicGoldenReel | null;
  /** Sunucu saatiyle (ms) bu turun bitişi; 0 = süresiz oda */
  deadline: number;
  /** Hamle süresi ms; 0 = süresiz */
  clockMs: number;
  serverNow: number;
  winner: Side | "DRAW" | null;
  winningLine: [number, number, number] | null;
  decidedByFotoFinish: boolean;
  /** Maç bitiş nedeni: "line" | "foto" | "golden_reel" | "stalemate" | "forfeit" | "abandoned" */
  endedBy: string | null;
  scoreX: number;
  scoreO: number;
  version: number;
}

export interface PublicRoomLobby {
  code: string;
  title?: string;
  phase: RoomPhase;
  mode: RoomMode;
  lane: Lane;
  clock: ClockSeconds;
  deck?: DeckId;
  pub: boolean;
  me: Side;
  isHost: boolean;
  hostName: string;
  guestName: string;
  readyX: boolean;
  readyO: boolean;
  seriesScore: SeriesScore;
  matchId?: string;
  waitingSince?: number;
  rematchX?: boolean;
  rematchO?: boolean;
  rematchExpiresAt?: number;
}

export type JoinResponse =
  | { status: "matched"; matchId: string }
  | { status: "waiting"; roomCode?: string; title?: string; isHost?: boolean; seriesScore?: SeriesScore }
  | { status: "lobby"; room: PublicRoomLobby }
  | { status: "post_match"; rematch: PublicMatchRematch; seriesScore: SeriesScore };

export interface MoveResponse {
  ok: boolean;
  /** Kullanıcıya gösterilecek kısa kod: "wrong" | "used" | "taken" | "turn" | "over" | "bad" */
  code?: string;
  match: PublicMatch;
}

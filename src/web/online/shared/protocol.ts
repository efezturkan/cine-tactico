/**
 * Web misafir eşleşmesi: istemci ile sunucu arasındaki sözleşme.
 * Hesap yok: oyuncu tarayıcıda rastgele bir gizli anahtar (pid) üretir; sunucu yalnızca özetini tutar.
 * İstemci hiçbir sonucu belirlemez: hamleyi sunucu `src/core` kurallarıyla doğrular, saat sunucunundur.
 */
import type { GameBoard } from "@/core";

export type OnlineMode = "CLASSIC" | "REVERSE_CAST" | "CINE_CONCEPT";
/** Oda ayarı: yalnızca üç seçenek (mod, zorluk şeridi, hamle süresi). */
export type RoomMode = "CLASSIC" | "REVERSE_CAST";
/** Zorluk şeridi: Popüler Gişe = CAYLAK, Festival = SEYIRCI, Arşiv = SINEFIL. Ters Kadrajda şerit yoktur. */
export type Lane = "CAYLAK" | "SEYIRCI" | "SINEFIL";
/** Hamle süresi saniye; 0 = süresiz. */
export type ClockSeconds = 30 | 60 | 0;
export interface RoomSettings { mode: RoomMode; lane: Lane; clock: ClockSeconds }
export const DEFAULT_ROOM: RoomSettings = { mode: "CLASSIC", lane: "SEYIRCI", clock: 60 };
export const ROOM_CODE_LEN = 6;
/** Rakip bu kadar süre hiç görünmezse maç hükmen biter. */
export const DISCONNECT_S = 45;
export interface PublicRoom { code: string; name: string; mode: RoomMode; lane: Lane; clock: ClockSeconds; ageS: number }
export const SHOT_CLOCK_MS = 12_000;
/** Ağ gecikmesi payı: bu kadar geç gelen cevap kabul edilir */
export const CLOCK_GRACE_MS = 800;
export const QUEUE_TTL_S = 20;
export const MATCH_TTL_S = 1800;
export const POLL_MS = 1000;

export type Side = "X" | "O";

/** Teldeki hücre: film kimliği (istemci kendi veritabanından film nesnesini geri kurar). */
export interface WireCell {
  by: Side | "NEUTRAL";
  movieId?: string;
  /** Ters Kadraj: yazılan ortak oyuncu (sunucunun eşleştirdiği yazım) */
  actor?: string;
  points?: number;
  rarityScore?: number;
  locked?: boolean;
}

export interface PublicMatch {
  id: string;
  mode: OnlineMode;
  board: GameBoard;
  me: Side;
  names: { X: string; O: string };
  cells: (WireCell | null)[];
  attempts: Record<number, { X: boolean; O: boolean }>;
  usedMovieIds: string[];
  turn: Side;
  /** Sunucu saatiyle (ms) bu turun bitişi; 0 = süresiz oda */
  deadline: number;
  /** Hamle süresi ms; 0 = süresiz */
  clockMs: number;
  serverNow: number;
  winner: Side | "DRAW" | null;
  winningLine: [number, number, number] | null;
  decidedByFotoFinish: boolean;
  /** Maç bitiş nedeni: "line" | "foto" | "forfeit" | "abandoned" */
  endedBy: string | null;
  scoreX: number;
  scoreO: number;
  version: number;
}

export type JoinResponse =
  | { status: "matched"; matchId: string }
  | { status: "waiting" };

export interface MoveResponse {
  ok: boolean;
  /** Kullanıcıya gösterilecek kısa kod: "wrong" | "used" | "taken" | "burned" | "turn" | "over" */
  code?: string;
  match: PublicMatch;
}

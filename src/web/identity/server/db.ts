/**
 * Kalıcı Oyuncu Kimliği & İlerleme Veritabanı Katmanı.
 * Standart PostgreSQL 16 SQL (Neon HTTP + istek kapsamlı WebSocket Pool transaction)
 * ve yerel/test için birebir eşdeğer yarış-güvenli `memoryIdentityDb`.
 */
import { neon, Pool } from "@neondatabase/serverless";
import type { AccountTier, IdentityPlayer, IdentityProvider, ProfileVisibility } from "../shared/protocol";
import {
  HANDLE_COOLDOWN_MS,
  generateCuratedHandle,
  generatePublicCode,
} from "../shared/handle";
import { sha256Hex, uuidV7 } from "./session";
import {
  recordMatchProgression, readProgress, mutateProgress, claimOp, buyOp, equipOp, showcaseOp, favoritesOp, swapOp,
  type ProgTx, type MatchProgressionArgs, type MatchProgressionResult, type MutationResult,
} from "./progressionDb";
import { parseResult, type TierCount, type Unlocked, type PlayerProgress, type CosmeticSlot, type LeaderboardCandidate, type ResultKind } from "../../../core/progression";

export interface StoredPlayerRecord {
  player: IdentityPlayer;
  tokenVersion: number;
  deletedAt: string | null;
}

export type CreateSessionResult =
  | { status: "ok"; created: boolean; player: IdentityPlayer; tokenVersion: number }
  | { status: "conflict" };

export type SetHandleResult =
  | { status: "ok"; player: IdentityPlayer }
  | { status: "unauthorized" }
  | { status: "taken" }
  | { status: "cooldown"; retryAfterMs: number };

export type UpdateProfileResult =
  | { status: "ok"; player: IdentityPlayer }
  | { status: "unauthorized" };

export type ImportLegacyResult =
  | { status: "ok"; alreadyImported: boolean; player: IdentityPlayer }
  | { status: "unauthorized" };

export type RecordMatchProgressReason =
  | "awarded"
  | "below_threshold"
  | "pair_cap"
  | "daily_cap"
  | "quick_match"
  | "player_deleted";

export interface RecordMatchProgressResult {
  alreadyRecorded: boolean;
  awarded: boolean;
  reason: RecordMatchProgressReason;
}

export type FindOrBindResult =
  | { status: "linked"; created: boolean; player: IdentityPlayer; tokenVersion: number }
  | { status: "signed_in"; player: IdentityPlayer; tokenVersion: number }
  | { status: "confirm_switch"; existingPlayer: IdentityPlayer };

export interface StoredIdentityRefreshToken {
  provider: "apple" | "google" | "email" | "guest";
  encryptedRefreshToken: string;
}

export interface ModerationReportInput {
  id: string;
  matchId: string;
  mode: string;
  reporterHash: string;
  reportedHash: string;
  reportedName: string;
  reason: string;
  now: number;
  expiresAt: number;
}

export interface IdentityDb {
  getPlayerById(id: string): Promise<StoredPlayerRecord | null>;
  getLinkedProviders(playerId: string): Promise<IdentityProvider[]>;
  isHandleAvailable(canonical: string, excludePlayerId?: string): Promise<boolean>;
  createOrReuseGuestSession(args: {
    nonceHash: string;
    ipHash: string;
    ttlMs: number;
    now: number;
    rnd?: () => number;
  }): Promise<CreateSessionResult>;
  setHandle(args: {
    playerId: string;
    tokenVersion: number;
    handle: string;
    canonical: string;
    now: number;
  }): Promise<SetHandleResult>;
  updateProfile(args: {
    playerId: string;
    tokenVersion: number;
    avatarId?: string;
    favoriteDirector?: string | null;
    profileVisibility?: ProfileVisibility;
    now: number;
  }): Promise<UpdateProfileResult>;
  importLegacyProgress(args: {
    playerId: string;
    tokenVersion: number;
    legacyWins: number;
    legacyMatches: number;
    dailyStreak: number;
    lastStreakDateUtc: string | null;
    currentEdition: number;
    todayUtc: string;
    yesterdayUtc: string;
    now: number;
  }): Promise<ImportLegacyResult>;
  recordMatchProgress(args: {
    matchId: string;
    queueType: "quick" | "room_private" | "room_public";
    utcDay: string;
    winnerId: string | null;
    loserId: string | null;
    validMoves: number;
    durationMs: number;
    endedBy: string;
    now: number;
  }): Promise<RecordMatchProgressResult>;
  /** Sahne: gizli puan, XP, Makara. Sunucu tek kaynaktır; istemciye ham puan verilmez (görünüm katmanı `toProgressView`). */
  getProgress(args: { playerId: string; now: number }): Promise<PlayerProgress>;
  recordMatchProgression(args: MatchProgressionArgs): Promise<MatchProgressionResult>;
  /** Sıralama tablosu adayları: hesap bağlamış (verified), profili herkese açık, silinmemiş ve ilerlemesi olan oyuncular. En çok `cap` satır, gizli puana göre azalan. */
  listLeaderboardCandidates(args: { cap: number }): Promise<LeaderboardCandidate[]>;
  /** Gösterge paneli: son dereceli maç sonuçları, en yeni önce (puan değil, yalnız galibiyet/mağlubiyet/beraberlik). */
  /** Toplu başarım sayımı (kişi bilgisi yok): başarım durumu olan oyuncu sayısı ve başarım/basamak başına oyuncu sayısı. */
  achievementCounts(): Promise<{ players: number; tierCounts: TierCount[] }>;
  listRecentResults(args: { playerId: string; limit: number }): Promise<ResultKind[]>;
  claimQuestReward(args: { playerId: string; tokenVersion: number; questId: string; now: number }): Promise<MutationResult<{ xp: number; makara: number; levelsGained: number[]; achievements: Unlocked[] }>>;
  buyCosmetic(args: { playerId: string; tokenVersion: number; itemId: string; now: number }): Promise<MutationResult<{ achievements: Unlocked[] }>>;
  swapQuest(args: { playerId: string; tokenVersion: number; questId: string; now: number }): Promise<MutationResult<{ newId: string }>>;
  setFavorites(args: { playerId: string; tokenVersion: number; ids: string[]; now: number }): Promise<MutationResult<null>>;
  setShowcase(args: { playerId: string; tokenVersion: number; ids: string[]; now: number }): Promise<MutationResult<null>>;
  equipCosmetic(args: { playerId: string; tokenVersion: number; slot: CosmeticSlot; itemId: string | null; now: number }): Promise<MutationResult<null>>;
  revokeSession(args: { playerId: string; tokenVersion: number; now: number }): Promise<boolean>;
  deleteAccount(args: { playerId: string; tokenVersion: number; now: number }): Promise<boolean>;
  /** Saklama süresi dolan kayıtları siler (gizlilik sözü: şikayet 30 gün, ödül günlüğü 90 gün, kullanılmayan misafir 400 gün). */
  purgeExpired(args: { now: number }): Promise<{ reports: number; nonces: number; awards: number; guests: number }>;
  saveIdentityRefreshToken(args: {
    playerId: string;
    provider: "apple";
    encryptedRefreshToken: string;
  }): Promise<void>;
  getIdentityRefreshTokens(playerId: string, provider?: "apple"): Promise<StoredIdentityRefreshToken[]>;
  recordModerationReport(args: ModerationReportInput): Promise<{ recorded: boolean }>;
  findOrBindIdentity(args: {
    provider: "email" | "apple" | "google";
    providerSubject: string;
    currentPlayerId?: string;
    currentTokenVersion?: number;
    localMatches: number;
    confirmSwitch?: boolean;
    now: number;
    rnd?: () => number;
  }): Promise<FindOrBindResult>;
}

const SEVEN_DAYS_MS = 7 * 86_400_000;

export function makePairKey(a: string, b: string): string {
  return a <= b ? `${a}:${b}` : `${b}:${a}`;
}

interface MemPlayer {
  id: string;
  publicCode: string;
  handle: string;
  handleCanonical: string;
  handleIsCustom: boolean;
  handleChangedAt: number | null;
  tokenVersion: number;
  accountTier: AccountTier;
  avatarId: string;
  favoriteDirector: string | null;
  profileVisibility: ProfileVisibility;
  careerMatches: number;
  careerWins: number;
  legacyMatchesClaimed: number;
  legacyWinsClaimed: number;
  legacyImportedAt: number | null;
  dailyStreak: number;
  lastStreakDateUtc: string | null;
  deletedAt: number | null;
  createdAt: number;
  updatedAt: number;
}

interface MemIdentity {
  id: string;
  playerId: string;
  provider: "guest" | "email" | "google" | "apple";
  providerSubject: string;
  encryptedRefreshToken?: string | null;
  verifiedAt: number | null;
  createdAt: number;
}

interface MemModerationReport extends ModerationReportInput {}

interface MemNonce {
  nonceHash: string;
  playerId: string;
  ipHash: string;
  expiresAt: number;
  createdAt: number;
}

interface MemAudit {
  id: number;
  playerId: string;
  oldHandle: string | null;
  newHandle: string;
  oldCanonical: string | null;
  newCanonical: string;
  reason: "auto_assigned" | "user_change" | "account_deleted";
  createdAt: number;
}

interface MemAward {
  matchId: string;
  utcDay: string;
  queueType: "quick" | "room_private" | "room_public";
  winnerId: string | null;
  loserId: string | null;
  pairKey: string;
  validMoves: number;
  durationMs: number;
  awarded: boolean;
  reason: RecordMatchProgressReason;
  createdAt: number;
}

function memToPublic(p: MemPlayer): IdentityPlayer {
  return {
    id: p.id,
    publicCode: p.publicCode,
    handle: p.handle,
    handleCanonical: p.handleCanonical,
    handleIsCustom: p.handleIsCustom,
    handleChangedAt: p.handleChangedAt ? new Date(p.handleChangedAt).toISOString() : null,
    accountTier: p.accountTier,
    avatarId: p.avatarId,
    favoriteDirector: p.favoriteDirector,
    profileVisibility: p.profileVisibility,
    careerMatches: p.careerMatches,
    careerWins: p.careerWins,
    legacyMatchesClaimed: p.legacyMatchesClaimed,
    legacyWinsClaimed: p.legacyWinsClaimed,
    legacyImportedAt: p.legacyImportedAt ? new Date(p.legacyImportedAt).toISOString() : null,
    dailyStreak: p.dailyStreak,
    lastStreakDateUtc: p.lastStreakDateUtc,
    createdAt: new Date(p.createdAt).toISOString(),
  };
}

export interface MemoryIdentityDebug {
  players: Map<string, MemPlayer>;
  identities: MemIdentity[];
  nonces: Map<string, MemNonce>;
  audits: MemAudit[];
  awards: Map<string, MemAward>;
  reports: MemModerationReport[];
  progress: Map<string, PlayerProgress>;
  progEvents: { matchId: string; playerId: string; utcDay: string; pairKey: string; ranked: boolean; rewarded: boolean; createdAt: number }[];
  ratingEvents: { matchId: string; playerId: string; before: number; after: number; reason: string; createdAt: number }[];
}

/**
 * Yerel geliştirme ve deterministik yarış-koşulu testleri için bellek içi PostgreSQL eşdeğeri.
 * Her mutasyon sıraya alınır (`withTx`) böylece paralel isteklerin yarış davranışı birebir test edilir.
 */
export function memoryIdentityDb(clock: () => number = Date.now): IdentityDb & { _debug: MemoryIdentityDebug } {
  const players = new Map<string, MemPlayer>();
  const identities: MemIdentity[] = [];
  const nonces = new Map<string, MemNonce>();
  const audits: MemAudit[] = [];
  const awards = new Map<string, MemAward>();
  const reports: MemModerationReport[] = [];
  const progress = new Map<string, PlayerProgress>();
  const progEvents: { matchId: string; playerId: string; utcDay: string; pairKey: string; ranked: boolean; rewarded: boolean; createdAt: number }[] = [];
  const ratingEvents: { matchId: string; playerId: string; before: number; after: number; reason: string; createdAt: number }[] = [];
  let auditSeq = 1;
  let txChain = Promise.resolve();

  const withTx = <T>(fn: () => Promise<T> | T): Promise<T> => {
    const run = txChain.then(() => fn());
    txChain = run.then(
      () => undefined,
      () => undefined
    );
    return run;
  };


  const memProgTx: ProgTx = {
    async lockMatch() {},
    async isActive(id, tv) {
      const p = players.get(id);
      return Boolean(p && p.deletedAt === null && (tv === undefined || p.tokenVersion === tv));
    },
    async load(id) {
      const x = progress.get(id);
      return x ? (JSON.parse(JSON.stringify(x)) as PlayerProgress) : null;
    },
    async save(id, x) {
      progress.set(id, JSON.parse(JSON.stringify(x)) as PlayerProgress);
    },
    async hasEvent(matchId) {
      return progEvents.some((e) => e.matchId === matchId);
    },
    async countPair(utcDay, pairKey) {
      const r = new Set<string>();
      const w = new Set<string>();
      for (const e of progEvents) {
        if (e.utcDay !== utcDay || e.pairKey !== pairKey) continue;
        if (e.ranked) r.add(e.matchId);
        if (e.rewarded) w.add(e.matchId);
      }
      return { ranked: r.size, rewarded: w.size };
    },
    async insertEvent(e) {
      progEvents.push({ matchId: e.matchId, playerId: e.playerId, utcDay: e.utcDay, pairKey: e.pairKey, ranked: e.ranked, rewarded: e.rewarded, createdAt: e.now });
    },
    async insertRating(e) {
      ratingEvents.push({ matchId: e.matchId, playerId: e.playerId, before: e.before, after: e.after, reason: e.reason, createdAt: e.now });
    },
  };

  const findByCanonical = (canonical: string, excludeId?: string) => {
    for (const p of Array.from(players.values())) {
      if (p.handleCanonical === canonical && p.id !== excludeId) return p;
    }
    return null;
  };

  const findByPublicCode = (code: string) => {
    for (const p of Array.from(players.values())) {
      if (p.publicCode === code) return p;
    }
    return null;
  };

  return {
    _debug: { players, identities, nonces, audits, awards, reports, progress, progEvents, ratingEvents },

    async getPlayerById(id) {
      const p = players.get(id);
      if (!p) return null;
      return {
        player: memToPublic(p),
        tokenVersion: p.tokenVersion,
        deletedAt: p.deletedAt ? new Date(p.deletedAt).toISOString() : null,
      };
    },

    async getLinkedProviders(playerId) {
      const set = new Set<IdentityProvider>();
      for (const ident of identities) {
        if (ident.playerId === playerId) set.add(ident.provider);
      }
      return Array.from(set);
    },

    async isHandleAvailable(canonical, excludePlayerId) {
      return !findByCanonical(canonical, excludePlayerId);
    },

    async createOrReuseGuestSession({ nonceHash, ipHash, ttlMs, now, rnd = Math.random }) {
      return withTx(async () => {
        // Süresi dolmuş nonce'ları lazy temizle
        for (const [k, n] of Array.from(nonces.entries())) {
          if (n.expiresAt <= now) nonces.delete(k);
        }
        const existing = nonces.get(nonceHash);
        if (existing) {
          if (existing.ipHash !== ipHash) return { status: "conflict" };
          const p = players.get(existing.playerId);
          if (!p || p.deletedAt !== null) return { status: "conflict" };
          return { status: "ok", created: false, player: memToPublic(p), tokenVersion: p.tokenVersion };
        }

        const id = uuidV7(now);
        let handle = "";
        let canonical = "";
        for (let attempt = 0; attempt < 24; attempt++) {
          const candidate = generateCuratedHandle(rnd, attempt);
          const candCanon = candidate.toLowerCase();
          if (!findByCanonical(candCanon)) {
            handle = candidate;
            canonical = candCanon;
            break;
          }
        }
        if (!handle) throw new Error("handle-exhausted");

        let publicCode = "";
        for (let attempt = 0; attempt < 24; attempt++) {
          const c = generatePublicCode(rnd);
          if (!findByPublicCode(c)) {
            publicCode = c;
            break;
          }
        }
        if (!publicCode) throw new Error("code-exhausted");

        const p: MemPlayer = {
          id,
          publicCode,
          handle,
          handleCanonical: canonical,
          handleIsCustom: false,
          handleChangedAt: null,
          tokenVersion: 1,
          accountTier: "guest",
          avatarId: "avatar_director",
          favoriteDirector: null,
          profileVisibility: "public",
          careerMatches: 0,
          careerWins: 0,
          legacyMatchesClaimed: 0,
          legacyWinsClaimed: 0,
          legacyImportedAt: null,
          dailyStreak: 0,
          lastStreakDateUtc: null,
          deletedAt: null,
          createdAt: now,
          updatedAt: now,
        };
        players.set(id, p);
        const guestSubject = await sha256Hex(`guest:${id}:${nonceHash}`);
        identities.push({
          id: uuidV7(now),
          playerId: id,
          provider: "guest",
          providerSubject: guestSubject,
          verifiedAt: null,
          createdAt: now,
        });
        audits.push({
          id: auditSeq++,
          playerId: id,
          oldHandle: null,
          newHandle: handle,
          oldCanonical: null,
          newCanonical: canonical,
          reason: "auto_assigned",
          createdAt: now,
        });
        nonces.set(nonceHash, {
          nonceHash,
          playerId: id,
          ipHash,
          expiresAt: now + ttlMs,
          createdAt: now,
        });
        return { status: "ok", created: true, player: memToPublic(p), tokenVersion: p.tokenVersion };
      });
    },

    async setHandle({ playerId, tokenVersion, handle, canonical, now }) {
      return withTx(() => {
        const p = players.get(playerId);
        if (!p || p.deletedAt !== null || p.tokenVersion !== tokenVersion) {
          return { status: "unauthorized" as const };
        }
        if (p.handleIsCustom && p.handleChangedAt !== null) {
          const elapsed = now - p.handleChangedAt;
          if (elapsed < HANDLE_COOLDOWN_MS && p.handleCanonical !== canonical) {
            return { status: "cooldown" as const, retryAfterMs: HANDLE_COOLDOWN_MS - elapsed };
          }
          if (elapsed < HANDLE_COOLDOWN_MS && p.handle !== handle) {
            return { status: "cooldown" as const, retryAfterMs: HANDLE_COOLDOWN_MS - elapsed };
          }
        }
        if (p.handleIsCustom && p.handle === handle) {
          return { status: "ok" as const, player: memToPublic(p) };
        }
        if (!p.handleIsCustom && p.handle === handle) {
          p.handleIsCustom = true;
          p.updatedAt = now;
          return { status: "ok" as const, player: memToPublic(p) };
        }
        if (findByCanonical(canonical, playerId)) {
          return { status: "taken" as const };
        }
        const oldHandle = p.handle;
        const oldCanonical = p.handleCanonical;
        p.handle = handle;
        p.handleCanonical = canonical;
        p.handleIsCustom = true;
        p.handleChangedAt = now;
        p.updatedAt = now;
        audits.push({
          id: auditSeq++,
          playerId,
          oldHandle,
          newHandle: handle,
          oldCanonical,
          newCanonical: canonical,
          reason: "user_change",
          createdAt: now,
        });
        return { status: "ok" as const, player: memToPublic(p) };
      });
    },

    async updateProfile({ playerId, tokenVersion, avatarId, favoriteDirector, profileVisibility, now }) {
      return withTx(() => {
        const p = players.get(playerId);
        if (!p || p.deletedAt !== null || p.tokenVersion !== tokenVersion) {
          return { status: "unauthorized" as const };
        }
        if (avatarId !== undefined) p.avatarId = avatarId;
        if (favoriteDirector !== undefined) p.favoriteDirector = favoriteDirector;
        if (profileVisibility !== undefined) p.profileVisibility = profileVisibility;
        p.updatedAt = now;
        return { status: "ok" as const, player: memToPublic(p) };
      });
    },

    async importLegacyProgress({
      playerId,
      tokenVersion,
      legacyWins,
      legacyMatches,
      dailyStreak,
      lastStreakDateUtc,
      currentEdition,
      todayUtc,
      yesterdayUtc,
      now,
    }) {
      return withTx(() => {
        const p = players.get(playerId);
        if (!p || p.deletedAt !== null || p.tokenVersion !== tokenVersion) {
          return { status: "unauthorized" as const };
        }
        if (p.legacyImportedAt !== null || now - p.createdAt > SEVEN_DAYS_MS) {
          return { status: "ok" as const, alreadyImported: true, player: memToPublic(p) };
        }
        const clampedWins = Math.min(30, Math.max(0, Math.floor(legacyWins)));
        const clampedMatches = Math.min(100, Math.max(clampedWins, Math.floor(legacyMatches)));
        const dateOk = lastStreakDateUtc === todayUtc || lastStreakDateUtc === yesterdayUtc;
        const validStreak = dateOk ? Math.min(Math.max(1, currentEdition), Math.max(0, Math.floor(dailyStreak))) : 0;

        p.legacyWinsClaimed = clampedWins;
        p.legacyMatchesClaimed = clampedMatches;
        p.legacyImportedAt = now;
        if (validStreak > p.dailyStreak) {
          p.dailyStreak = validStreak;
          p.lastStreakDateUtc = lastStreakDateUtc;
        }
        p.updatedAt = now;
        return { status: "ok" as const, alreadyImported: false, player: memToPublic(p) };
      });
    },

    async recordMatchProgress({ matchId, queueType, utcDay, winnerId, loserId, validMoves, durationMs, endedBy, now }) {
      return withTx(() => {
        const prev = awards.get(matchId);
        if (prev) {
          return { alreadyRecorded: true, awarded: prev.awarded, reason: prev.reason };
        }
        const pairKey = winnerId && loserId ? makePairKey(winnerId, loserId) : "none";
        const save = (awarded: boolean, reason: RecordMatchProgressReason): RecordMatchProgressResult => {
          awards.set(matchId, {
            matchId,
            utcDay,
            queueType,
            winnerId,
            loserId,
            pairKey,
            validMoves,
            durationMs,
            awarded,
            reason,
            createdAt: now,
          });
          return { alreadyRecorded: false, awarded, reason };
        };

        if (!winnerId || !loserId || endedBy === "aborted") {
          return save(false, "below_threshold");
        }

        const winP = players.get(winnerId);
        const loseP = players.get(loserId);
        if (!winP || winP.deletedAt !== null) {
          return save(false, "player_deleted");
        }

        if (validMoves < 3 || durationMs < 20_000) {
          return save(false, "below_threshold");
        }
        let pairCount = 0;
        let dailyCount = 0;
        for (const a of Array.from(awards.values())) {
          if (!a.awarded || a.utcDay !== utcDay) continue;
          if (a.queueType === "room_private" || a.queueType === "room_public") {
            if (a.pairKey === pairKey) pairCount++;
            if (a.winnerId === winnerId) dailyCount++;
          }
        }
        if (pairCount >= 3) return save(false, "pair_cap");
        if (dailyCount >= 10) return save(false, "daily_cap");

        winP.careerMatches += 1;
        winP.careerWins += 1;
        winP.updatedAt = now;
        if (loseP && loseP.deletedAt === null) {
          loseP.careerMatches += 1;
          loseP.updatedAt = now;
        }
        return save(true, "awarded");
      });
    },

    async getProgress({ playerId, now }) {
      return withTx(() => readProgress(memProgTx, playerId, now));
    },
    async achievementCounts() {
      return withTx(() => {
        let counted = 0;
        const m = new Map<string, number>();
        for (const [id, pr] of Array.from(progress.entries())) {
          const rec = players.get(id);
          if (!pr.ach || !rec || rec.deletedAt !== null) continue;
          counted++;
          for (const [aid, tier] of Object.entries(pr.ach.tiers)) if (tier > 0) m.set(`${aid}|${tier}`, (m.get(`${aid}|${tier}`) ?? 0) + 1);
        }
        const tierCounts: TierCount[] = Array.from(m.entries()).map(([k, n]) => { const [id, t] = k.split("|"); return { id, tier: Number(t), n }; });
        return { players: counted, tierCounts };
      });
    },
    async listRecentResults({ playerId, limit }) {
      return withTx(() =>
        ratingEvents
          .filter((e) => e.playerId === playerId)
          .sort((a, b) => b.createdAt - a.createdAt)
          .slice(0, limit)
          .map((e) => parseResult(e.reason))
          .filter((r): r is ResultKind => r !== null)
      );
    },
    async listLeaderboardCandidates({ cap }) {
      return withTx(() => {
        const out: LeaderboardCandidate[] = [];
        for (const p of Array.from(players.values())) {
          const pr = progress.get(p.id);
          if (!pr || p.deletedAt !== null || p.accountTier !== "verified" || p.profileVisibility !== "public") continue;
          out.push({ playerId: p.id, handle: p.handle, publicCode: p.publicCode, avatarId: p.avatarId, progress: pr });
        }
        out.sort((a, b) => b.progress.mmr - a.progress.mmr);
        return out.slice(0, cap);
      });
    },
    async recordMatchProgression(a) {
      return withTx(() => recordMatchProgression(memProgTx, a));
    },
    async claimQuestReward({ playerId, tokenVersion, questId, now }) {
      return withTx(() => mutateProgress(memProgTx, playerId, tokenVersion, now, claimOp(questId, playerId, now)));
    },
    async buyCosmetic({ playerId, tokenVersion, itemId, now }) {
      return withTx(() => mutateProgress(memProgTx, playerId, tokenVersion, now, buyOp(itemId, now)));
    },
    async swapQuest({ playerId, tokenVersion, questId, now }) {
      return withTx(() => mutateProgress(memProgTx, playerId, tokenVersion, now, swapOp(questId, playerId, now)));
    },
    async setFavorites({ playerId, tokenVersion, ids, now }) {
      return withTx(() => mutateProgress(memProgTx, playerId, tokenVersion, now, favoritesOp(ids)));
    },
    async setShowcase({ playerId, tokenVersion, ids, now }) {
      return withTx(() => mutateProgress(memProgTx, playerId, tokenVersion, now, showcaseOp(ids)));
    },
    async equipCosmetic({ playerId, tokenVersion, slot, itemId, now }) {
      return withTx(() => mutateProgress(memProgTx, playerId, tokenVersion, now, equipOp(slot, itemId)));
    },

    async revokeSession({ playerId, tokenVersion, now }) {
      return withTx(() => {
        const p = players.get(playerId);
        if (!p || p.deletedAt !== null || p.tokenVersion !== tokenVersion) return false;
        p.tokenVersion += 1;
        p.updatedAt = now;
        return true;
      });
    },

    async purgeExpired({ now }) {
      return withTx(() => {
        const before = { reports: reports.length, nonces: nonces.size, awards: awards.size };
        for (let i = reports.length - 1; i >= 0; i--) if (reports[i].expiresAt <= now) reports.splice(i, 1);
        for (const [k, n] of Array.from(nonces.entries())) if (n.expiresAt <= now) nonces.delete(k);
        for (const [k, a] of Array.from(awards.entries())) if (a.createdAt < now - 90 * 86_400_000) awards.delete(k);
        for (let i = progEvents.length - 1; i >= 0; i--) if (progEvents[i].createdAt < now - 90 * 86_400_000) progEvents.splice(i, 1);
        for (let i = ratingEvents.length - 1; i >= 0; i--) if (ratingEvents[i].createdAt < now - 90 * 86_400_000) ratingEvents.splice(i, 1);
        let guests = 0;
        for (const [id, p] of Array.from(players.entries())) {
          if (p.deletedAt === null && p.accountTier === "guest" && p.careerMatches === 0 && p.careerWins === 0 && p.updatedAt < now - 400 * 86_400_000) {
            players.delete(id);
            for (let i = identities.length - 1; i >= 0; i--) if (identities[i].playerId === id) identities.splice(i, 1);
            for (let i = audits.length - 1; i >= 0; i--) if (audits[i].playerId === id) audits.splice(i, 1);
            guests++;
          }
        }
        return { reports: before.reports - reports.length, nonces: before.nonces - nonces.size, awards: before.awards - awards.size, guests };
      });
    },

    async deleteAccount({ playerId, tokenVersion, now }) {
      return withTx(() => {
        const p = players.get(playerId);
        if (!p || p.deletedAt !== null || p.tokenVersion !== tokenVersion) return false;
        const anon = `deleted_${playerId.replace(/-/g, "").slice(-12)}`;
        p.deletedAt = now;
        p.tokenVersion += 1;
        p.handle = anon;
        p.handleCanonical = anon;
        p.handleIsCustom = false;
        p.handleChangedAt = null;
        p.publicCode = `DEL-${playerId.replace(/-/g, "").slice(20)}`;
        for (const a of Array.from(awards.values())) {
          if (a.winnerId === playerId) a.winnerId = null;
          if (a.loserId === playerId) a.loserId = null;
          if (a.winnerId === null || a.loserId === null) a.pairKey = "deleted";
        }
        progress.delete(playerId);
        for (let i = progEvents.length - 1; i >= 0; i--) {
          if (progEvents[i].playerId === playerId) progEvents.splice(i, 1);
          else if (progEvents[i].pairKey.includes(playerId)) progEvents[i].pairKey = "deleted";
        }
        for (let i = ratingEvents.length - 1; i >= 0; i--) if (ratingEvents[i].playerId === playerId) ratingEvents.splice(i, 1);
        p.favoriteDirector = null;
        p.avatarId = "avatar_director";
        p.profileVisibility = "private";
        p.accountTier = "guest";
        // Kullanıcıya ait sayaçlar da silinir: geriye yalnızca rastgele kimlik ve zaman damgaları kalır.
        p.careerMatches = 0;
        p.careerWins = 0;
        p.legacyMatchesClaimed = 0;
        p.legacyWinsClaimed = 0;
        p.legacyImportedAt = null;
        p.dailyStreak = 0;
        p.lastStreakDateUtc = null;
        p.updatedAt = now;

        for (let i = identities.length - 1; i >= 0; i--) {
          if (identities[i].playerId === playerId) identities.splice(i, 1);
        }
        for (const [k, n] of Array.from(nonces.entries())) {
          if (n.playerId === playerId) nonces.delete(k);
        }
        // Eski @handle kayıtlarını (kişisel veri içerebilir) hesap silmede temizle
        for (let i = audits.length - 1; i >= 0; i--) {
          if (audits[i].playerId === playerId) audits.splice(i, 1);
        }
        audits.push({
          id: auditSeq++,
          playerId,
          oldHandle: null,
          newHandle: anon,
          oldCanonical: null,
          newCanonical: anon,
          reason: "account_deleted",
          createdAt: now,
        });
        return true;
      });
    },

    async saveIdentityRefreshToken({ playerId, provider, encryptedRefreshToken }) {
      return withTx(() => {
        for (const ident of identities) {
          if (ident.playerId === playerId && ident.provider === provider) {
            ident.encryptedRefreshToken = encryptedRefreshToken;
          }
        }
      });
    },

    async getIdentityRefreshTokens(playerId, provider) {
      return identities
        .filter(
          (i) =>
            i.playerId === playerId &&
            (!provider || i.provider === provider) &&
            typeof i.encryptedRefreshToken === "string" &&
            i.encryptedRefreshToken.length > 0
        )
        .map((i) => ({
          provider: i.provider,
          encryptedRefreshToken: i.encryptedRefreshToken as string,
        }));
    },

    async recordModerationReport(args) {
      return withTx(() => {
        if (reports.some((r) => r.matchId === args.matchId && r.reporterHash === args.reporterHash)) {
          return { recorded: false };
        }
        reports.push({ ...args });
        return { recorded: true };
      });
    },

    async findOrBindIdentity({
      provider,
      providerSubject,
      currentPlayerId,
      currentTokenVersion,
      localMatches,
      confirmSwitch = false,
      now,
      rnd = Math.random,
    }) {
      return withTx(() => {
        const linkedIdent = identities.find(
          (i) => i.provider === provider && i.providerSubject === providerSubject
        );
        if (linkedIdent) {
          const existing = players.get(linkedIdent.playerId);
          if (existing && existing.deletedAt === null) {
            const samePlayer = Boolean(
              currentPlayerId &&
                currentTokenVersion !== undefined &&
                existing.id === currentPlayerId &&
                existing.tokenVersion === currentTokenVersion
            );
            const existingMatches = existing.careerMatches + existing.legacyMatchesClaimed;
            // İstemcinin bildirdiği yerel sayıya güvenme: oturumdaki misafirin sunucudaki ilerlemesi de sayılır.
            const memCur = currentPlayerId ? players.get(currentPlayerId) : undefined;
            const curMatches =
              memCur && memCur.deletedAt === null && memCur.tokenVersion === currentTokenVersion
                ? memCur.careerMatches + memCur.legacyMatchesClaimed
                : 0;
            if (!samePlayer && !confirmSwitch && (localMatches > 0 || curMatches > 0) && existingMatches > 0) {
              return { status: "confirm_switch" as const, existingPlayer: memToPublic(existing) };
            }
            if (existing.accountTier !== "verified") {
              existing.accountTier = "verified";
              existing.updatedAt = now;
            }
            return {
              status: "signed_in" as const,
              player: memToPublic(existing),
              tokenVersion: existing.tokenVersion,
            };
          }
          const idx = identities.indexOf(linkedIdent);
          if (idx >= 0) identities.splice(idx, 1);
        }

        const cur =
          currentPlayerId && currentTokenVersion !== undefined ? players.get(currentPlayerId) : null;
        if (cur && cur.deletedAt === null && cur.tokenVersion === currentTokenVersion) {
          cur.accountTier = "verified";
          cur.updatedAt = now;
          identities.push({
            id: uuidV7(now),
            playerId: cur.id,
            provider,
            providerSubject,
            verifiedAt: now,
            createdAt: now,
          });
          return {
            status: "linked" as const,
            created: false,
            player: memToPublic(cur),
            tokenVersion: cur.tokenVersion,
          };
        }

        const id = uuidV7(now);
        let handle = generateCuratedHandle(rnd, 0);
        for (let attempt = 0; attempt < 24; attempt++) {
          const cand = generateCuratedHandle(rnd, attempt);
          if (!findByCanonical(cand.toLowerCase())) {
            handle = cand;
            break;
          }
        }
        let publicCode = generatePublicCode(rnd);
        for (let attempt = 0; attempt < 16; attempt++) {
          const cand = generatePublicCode(rnd);
          if (!findByPublicCode(cand)) {
            publicCode = cand;
            break;
          }
        }
        const player: MemPlayer = {
          id,
          publicCode,
          handle,
          handleCanonical: handle.toLowerCase(),
          handleIsCustom: false,
          handleChangedAt: null,
          tokenVersion: 1,
          accountTier: "verified",
          avatarId: "avatar_director",
          favoriteDirector: null,
          profileVisibility: "public",
          careerMatches: 0,
          careerWins: 0,
          legacyMatchesClaimed: 0,
          legacyWinsClaimed: 0,
          legacyImportedAt: null,
          dailyStreak: 0,
          lastStreakDateUtc: null,
          deletedAt: null,
          createdAt: now,
          updatedAt: now,
        };
        players.set(id, player);
        identities.push({
          id: uuidV7(now),
          playerId: id,
          provider,
          providerSubject,
          verifiedAt: now,
          createdAt: now,
        });
        audits.push({
          id: auditSeq++,
          playerId: id,
          oldHandle: null,
          newHandle: handle,
          oldCanonical: null,
          newCanonical: handle.toLowerCase(),
          reason: "auto_assigned",
          createdAt: now,
        });
        return {
          status: "linked" as const,
          created: true,
          player: memToPublic(player),
          tokenVersion: player.tokenVersion,
        };
      });
    },
  };
}

function rowToStored(r: Record<string, unknown>): StoredPlayerRecord {
  const iso = (v: unknown): string | null =>
    v instanceof Date ? v.toISOString() : typeof v === "string" ? v : null;
  return {
    tokenVersion: Number(r.token_version ?? 1),
    deletedAt: iso(r.deleted_at),
    player: {
      id: String(r.id),
      publicCode: String(r.public_code),
      handle: String(r.handle),
      handleCanonical: String(r.handle_canonical),
      handleIsCustom: Boolean(r.handle_is_custom),
      handleChangedAt: iso(r.handle_changed_at),
      accountTier: (r.account_tier as AccountTier) || "guest",
      avatarId: String(r.avatar_id || "avatar_director"),
      favoriteDirector: typeof r.favorite_director === "string" ? r.favorite_director : null,
      profileVisibility: (r.profile_visibility as ProfileVisibility) || "public",
      careerMatches: Number(r.career_matches ?? 0),
      careerWins: Number(r.career_wins ?? 0),
      legacyMatchesClaimed: Number(r.legacy_matches_claimed ?? 0),
      legacyWinsClaimed: Number(r.legacy_wins_claimed ?? 0),
      legacyImportedAt: iso(r.legacy_imported_at),
      dailyStreak: Number(r.daily_streak ?? 0),
      lastStreakDateUtc: typeof r.last_streak_date_utc === "string" ? r.last_streak_date_utc : null,
      createdAt: iso(r.created_at) ?? new Date().toISOString(),
    },
  };
}

function isPgUniqueViolation(err: unknown): boolean {
  return Boolean(err && typeof err === "object" && (err as { code?: unknown }).code === "23505");
}

/**
 * Standart PostgreSQL 16 implementasyonu:
 * - Salt-okunur sorgular için stateless HTTP (`neon()`).
 * - Çok adımlı atomik işlemler için istek kapsamlı `Pool` (`try/finally pool.end()`).
 */
export function neonIdentityDb(databaseUrl: string): IdentityDb {
  const sql = neon(databaseUrl);

  async function withPgTx<T>(fn: (q: (text: string, params?: unknown[]) => Promise<{ rows: Record<string, unknown>[]; rowCount: number | null }>) => Promise<T>): Promise<T> {
    const pool = new Pool({ connectionString: databaseUrl, max: 1 });
    const client = await pool.connect();
    try {
      await client.query("BEGIN");
      // Asılı kilit/sorgu tüm işlevi tutmasın (maxDuration 10 sn): işlem başına sert zaman aşımı.
      await client.query("SET LOCAL lock_timeout = '3s'");
      await client.query("SET LOCAL statement_timeout = '5s'");
      const out = await fn((text, params) => client.query(text, params));
      await client.query("COMMIT");
      return out;
    } catch (err) {
      await client.query("ROLLBACK").catch(() => {});
      throw err;
    } finally {
      client.release();
      await pool.end().catch(() => {});
    }
  }


  const pgProgTx = (q: (text: string, params?: unknown[]) => Promise<{ rows: Record<string, unknown>[]; rowCount: number | null }>): ProgTx => ({
    async lockMatch(matchId) {
      await q("SELECT pg_advisory_xact_lock(hashtext($1))", [matchId]);
    },
    async isActive(id, tv) {
      const r = await q("SELECT token_version, deleted_at FROM players WHERE id = $1::uuid", [id]);
      if (!r.rows.length) return false;
      return r.rows[0].deleted_at === null && (tv === undefined || Number(r.rows[0].token_version) === tv);
    },
    async load(id) {
      const r = await q("SELECT state FROM player_progress WHERE player_id = $1::uuid FOR UPDATE", [id]);
      if (!r.rows.length) return null;
      const st = r.rows[0].state;
      return (typeof st === "string" ? JSON.parse(st) : st) as PlayerProgress;
    },
    async save(id, x) {
      await q(
        `INSERT INTO player_progress (player_id, mmr, xp, state, updated_at)
         VALUES ($1::uuid, $2, $3, $4::jsonb, now())
         ON CONFLICT (player_id) DO UPDATE SET mmr = EXCLUDED.mmr, xp = EXCLUDED.xp, state = EXCLUDED.state, updated_at = now()`,
        [id, x.mmr, x.xp, JSON.stringify(x)]
      );
    },
    async hasEvent(matchId) {
      const r = await q("SELECT 1 FROM progression_events WHERE match_id = $1 LIMIT 1", [matchId]);
      return r.rows.length > 0;
    },
    async countPair(utcDay, pairKey) {
      const r = await q(
        `SELECT count(DISTINCT match_id) FILTER (WHERE ranked) AS ranked, count(DISTINCT match_id) FILTER (WHERE rewarded) AS rewarded
         FROM progression_events WHERE utc_day = $1 AND pair_key = $2`,
        [utcDay, pairKey]
      );
      return { ranked: Number(r.rows[0]?.ranked ?? 0), rewarded: Number(r.rows[0]?.rewarded ?? 0) };
    },
    async insertEvent(e) {
      await q(
        `INSERT INTO progression_events (match_id, player_id, utc_day, pair_key, ranked, rewarded, created_at)
         VALUES ($1, $2::uuid, $3, $4, $5, $6, $7::timestamptz) ON CONFLICT DO NOTHING`,
        [e.matchId, e.playerId, e.utcDay, e.pairKey, e.ranked, e.rewarded, new Date(e.now).toISOString()]
      );
    },
    async insertRating(e) {
      await q(
        `INSERT INTO rating_events (match_id, player_id, before_mmr, after_mmr, reason, created_at)
         VALUES ($1, $2::uuid, $3, $4, $5, $6::timestamptz) ON CONFLICT DO NOTHING`,
        [e.matchId, e.playerId, e.before, e.after, e.reason, new Date(e.now).toISOString()]
      );
    },
  });

  return {
    async getPlayerById(id) {
      const rows = (await sql.query("SELECT * FROM players WHERE id = $1 LIMIT 1", [id])) as Record<string, unknown>[];
      return rows.length ? rowToStored(rows[0]) : null;
    },

    async getLinkedProviders(playerId) {
      const rows = (await sql.query(
        "SELECT DISTINCT provider FROM player_identities WHERE player_id = $1::uuid",
        [playerId]
      )) as { provider?: string }[];
      return rows
        .map((r) => r.provider)
        .filter((p): p is IdentityProvider => p === "guest" || p === "email" || p === "google" || p === "apple");
    },

    async isHandleAvailable(canonical, excludePlayerId) {
      const rows = (await sql.query(
        "SELECT 1 FROM players WHERE handle_canonical = $1 AND ($2::uuid IS NULL OR id != $2::uuid) LIMIT 1",
        [canonical, excludePlayerId ?? null]
      )) as Record<string, unknown>[];
      return rows.length === 0;
    },

    async createOrReuseGuestSession({ nonceHash, ipHash, ttlMs, now, rnd = Math.random }) {
      const nowIso = new Date(now).toISOString();
      const expIso = new Date(now + ttlMs).toISOString();
      return withPgTx(async (q) => {
        await q("SELECT pg_advisory_xact_lock(hashtextextended($1, 0))", [`nonce:${nonceHash}`]);
        await q("DELETE FROM session_creation_nonces WHERE expires_at <= $1::timestamptz", [nowIso]);

        const existing = await q(
          `SELECT n.ip_hash, p.*
           FROM session_creation_nonces n
           JOIN players p ON p.id = n.player_id
           WHERE n.nonce_hash = $1
           LIMIT 1`,
          [nonceHash]
        );
        if (existing.rows.length > 0) {
          const r = existing.rows[0];
          if (String(r.ip_hash) !== ipHash || r.deleted_at !== null) {
            return { status: "conflict" as const };
          }
          const s = rowToStored(r);
          return { status: "ok" as const, created: false, player: s.player, tokenVersion: s.tokenVersion };
        }

        const id = uuidV7(now);
        let inserted: StoredPlayerRecord | null = null;
        for (let attempt = 0; attempt < 16; attempt++) {
          const handle = generateCuratedHandle(rnd, attempt);
          const canonical = handle.toLowerCase();
          const publicCode = generatePublicCode(rnd);
          await q("SAVEPOINT sp_player_insert");
          try {
            const ins = await q(
              `INSERT INTO players (id, public_code, handle, handle_canonical, created_at, updated_at)
               VALUES ($1::uuid, $2, $3, $4, $5::timestamptz, $5::timestamptz)
               RETURNING *`,
              [id, publicCode, handle, canonical, nowIso]
            );
            inserted = rowToStored(ins.rows[0]);
            await q("RELEASE SAVEPOINT sp_player_insert");
            break;
          } catch (err) {
            await q("ROLLBACK TO SAVEPOINT sp_player_insert");
            if (isPgUniqueViolation(err)) continue;
            throw err;
          }
        }
        if (!inserted) throw new Error("handle-exhausted");

        const guestSubject = await sha256Hex(`guest:${id}:${nonceHash}`);
        await q(
          `INSERT INTO player_identities (id, player_id, provider, provider_subject, created_at)
           VALUES ($1::uuid, $2::uuid, 'guest', $3, $4::timestamptz)`,
          [uuidV7(now), id, guestSubject, nowIso]
        );
        await q(
          `INSERT INTO handle_audit_log (player_id, old_handle, new_handle, old_canonical, new_canonical, reason, created_at)
           VALUES ($1::uuid, NULL, $2, NULL, $3, 'auto_assigned', $4::timestamptz)`,
          [id, inserted.player.handle, inserted.player.handleCanonical, nowIso]
        );
        await q(
          `INSERT INTO session_creation_nonces (nonce_hash, player_id, ip_hash, expires_at, created_at)
           VALUES ($1, $2::uuid, $3, $4::timestamptz, $5::timestamptz)
           ON CONFLICT (nonce_hash) DO NOTHING`,
          [nonceHash, id, ipHash, expIso, nowIso]
        );
        return { status: "ok" as const, created: true, player: inserted.player, tokenVersion: inserted.tokenVersion };
      });
    },

    async setHandle({ playerId, tokenVersion, handle, canonical, now }) {
      const nowIso = new Date(now).toISOString();
      return withPgTx(async (q) => {
        const res = await q("SELECT * FROM players WHERE id = $1::uuid FOR UPDATE", [playerId]);
        if (res.rows.length === 0) return { status: "unauthorized" as const };
        const cur = rowToStored(res.rows[0]);
        if (cur.deletedAt !== null || cur.tokenVersion !== tokenVersion) {
          return { status: "unauthorized" as const };
        }
        if (cur.player.handleIsCustom && cur.player.handleChangedAt) {
          const elapsed = now - Date.parse(cur.player.handleChangedAt);
          if (elapsed < HANDLE_COOLDOWN_MS && cur.player.handle !== handle) {
            return { status: "cooldown" as const, retryAfterMs: HANDLE_COOLDOWN_MS - elapsed };
          }
        }
        if (cur.player.handleIsCustom && cur.player.handle === handle) {
          return { status: "ok" as const, player: cur.player };
        }
        if (!cur.player.handleIsCustom && cur.player.handle === handle) {
          const upd = await q(
            `UPDATE players
             SET handle_is_custom = true, updated_at = $1::timestamptz
             WHERE id = $2::uuid
             RETURNING *`,
            [nowIso, playerId]
          );
          return { status: "ok" as const, player: rowToStored(upd.rows[0]).player };
        }

        await q("SAVEPOINT sp_handle_upd");
        try {
          const upd = await q(
            `UPDATE players
             SET handle = $1, handle_canonical = $2, handle_is_custom = true, handle_changed_at = $3::timestamptz, updated_at = $3::timestamptz
             WHERE id = $4::uuid
             RETURNING *`,
            [handle, canonical, nowIso, playerId]
          );
          await q("RELEASE SAVEPOINT sp_handle_upd");
          await q(
            `INSERT INTO handle_audit_log (player_id, old_handle, new_handle, old_canonical, new_canonical, reason, created_at)
             VALUES ($1::uuid, $2, $3, $4, $5, 'user_change', $6::timestamptz)`,
            [playerId, cur.player.handle, handle, cur.player.handleCanonical, canonical, nowIso]
          );
          return { status: "ok" as const, player: rowToStored(upd.rows[0]).player };
        } catch (err) {
          await q("ROLLBACK TO SAVEPOINT sp_handle_upd");
          if (isPgUniqueViolation(err)) return { status: "taken" as const };
          throw err;
        }
      });
    },

    async updateProfile({ playerId, tokenVersion, avatarId, favoriteDirector, profileVisibility, now }) {
      const nowIso = new Date(now).toISOString();
      return withPgTx(async (q) => {
        const res = await q("SELECT * FROM players WHERE id = $1::uuid FOR UPDATE", [playerId]);
        if (res.rows.length === 0) return { status: "unauthorized" as const };
        const cur = rowToStored(res.rows[0]);
        if (cur.deletedAt !== null || cur.tokenVersion !== tokenVersion) {
          return { status: "unauthorized" as const };
        }
        const nextAvatar = avatarId !== undefined ? avatarId : cur.player.avatarId;
        const nextDir = favoriteDirector !== undefined ? favoriteDirector : cur.player.favoriteDirector;
        const nextVis = profileVisibility !== undefined ? profileVisibility : cur.player.profileVisibility;
        const upd = await q(
          `UPDATE players
           SET avatar_id = $1, favorite_director = $2, profile_visibility = $3, updated_at = $4::timestamptz
           WHERE id = $5::uuid
           RETURNING *`,
          [nextAvatar, nextDir, nextVis, nowIso, playerId]
        );
        return { status: "ok" as const, player: rowToStored(upd.rows[0]).player };
      });
    },

    async importLegacyProgress({
      playerId,
      tokenVersion,
      legacyWins,
      legacyMatches,
      dailyStreak,
      lastStreakDateUtc,
      currentEdition,
      todayUtc,
      yesterdayUtc,
      now,
    }) {
      const nowIso = new Date(now).toISOString();
      const windowCutoffIso = new Date(now - SEVEN_DAYS_MS).toISOString();
      return withPgTx(async (q) => {
        const res = await q("SELECT * FROM players WHERE id = $1::uuid FOR UPDATE", [playerId]);
        if (res.rows.length === 0) return { status: "unauthorized" as const };
        const cur = rowToStored(res.rows[0]);
        if (cur.deletedAt !== null || cur.tokenVersion !== tokenVersion) {
          return { status: "unauthorized" as const };
        }
        if (cur.player.legacyImportedAt !== null || Date.parse(cur.player.createdAt) < now - SEVEN_DAYS_MS) {
          return { status: "ok" as const, alreadyImported: true, player: cur.player };
        }
        const clampedWins = Math.min(30, Math.max(0, Math.floor(legacyWins)));
        const clampedMatches = Math.min(100, Math.max(clampedWins, Math.floor(legacyMatches)));
        const dateOk = lastStreakDateUtc === todayUtc || lastStreakDateUtc === yesterdayUtc;
        const validStreak = dateOk ? Math.min(Math.max(1, currentEdition), Math.max(0, Math.floor(dailyStreak))) : 0;
        const validDate = dateOk ? lastStreakDateUtc : null;

        const upd = await q(
          `UPDATE players
           SET legacy_wins_claimed = $1,
               legacy_matches_claimed = $2,
               legacy_imported_at = $3::timestamptz,
               daily_streak = GREATEST(daily_streak, $4),
               last_streak_date_utc = CASE WHEN $4 > daily_streak THEN $5 ELSE last_streak_date_utc END,
               updated_at = $3::timestamptz
           WHERE id = $6::uuid
             AND legacy_imported_at IS NULL
             AND created_at >= $7::timestamptz
           RETURNING *`,
          [clampedWins, clampedMatches, nowIso, validStreak, validDate, playerId, windowCutoffIso]
        );
        if (upd.rows.length === 0) {
          return { status: "ok" as const, alreadyImported: true, player: cur.player };
        }
        return { status: "ok" as const, alreadyImported: false, player: rowToStored(upd.rows[0]).player };
      });
    },

    async recordMatchProgress({ matchId, queueType, utcDay, winnerId, loserId, validMoves, durationMs, endedBy, now }) {
      const nowIso = new Date(now).toISOString();
      return withPgTx(async (q) => {
        await q("SELECT pg_advisory_xact_lock(hashtextextended($1, 0))", [`match:${matchId}`]);
        const existing = await q("SELECT awarded, reason FROM room_progress_awards WHERE match_id = $1 LIMIT 1", [matchId]);
        if (existing.rows.length > 0) {
          return {
            alreadyRecorded: true,
            awarded: Boolean(existing.rows[0].awarded),
            reason: existing.rows[0].reason as RecordMatchProgressReason,
          };
        }

        const pairKey = winnerId && loserId ? makePairKey(winnerId, loserId) : "none";
        const insertAward = async (awarded: boolean, reason: RecordMatchProgressReason): Promise<RecordMatchProgressResult> => {
          await q(
            `INSERT INTO room_progress_awards (match_id, utc_day, queue_type, winner_id, loser_id, pair_key, valid_moves, duration_ms, awarded, reason, created_at)
             VALUES ($1, $2, $3, $4::uuid, $5::uuid, $6, $7, $8, $9, $10, $11::timestamptz)`,
            [matchId, utcDay, queueType, winnerId, loserId, pairKey, validMoves, durationMs, awarded, reason, nowIso]
          );
          return { alreadyRecorded: false, awarded, reason };
        };

        if (!winnerId || !loserId || endedBy === "aborted") {
          return insertAward(false, "below_threshold");
        }

        // Sıralı kilit (deadlock önleme): önce çift+gün ve kazanan+gün kilitleri, sonra oyuncu satırları
        const lockKeys = [
          `pair:${utcDay}:${pairKey}`,
          `win:${utcDay}:${winnerId}`,
        ].sort();
        for (const lk of lockKeys) {
          await q("SELECT pg_advisory_xact_lock(hashtextextended($1, 0))", [lk]);
        }

        const playerIdsSorted = Array.from(new Set([winnerId, loserId])).sort();
        const lockedRows = new Map<string, Record<string, unknown>>();
        for (const pid of playerIdsSorted) {
          const pr = await q("SELECT id, deleted_at FROM players WHERE id = $1::uuid FOR UPDATE", [pid]);
          if (pr.rows.length > 0) lockedRows.set(pid, pr.rows[0]);
        }

        const winRow = lockedRows.get(winnerId);
        if (!winRow || winRow.deleted_at !== null) {
          return insertAward(false, "player_deleted");
        }
        const loseRow = lockedRows.get(loserId);

        if (validMoves < 3 || durationMs < 20_000) {
          return insertAward(false, "below_threshold");
        }

        const pairRes = await q(
          `SELECT COUNT(*)::int AS cnt
           FROM room_progress_awards
           WHERE utc_day = $1 AND pair_key = $2 AND awarded = true AND queue_type IN ('quick', 'room_private', 'room_public')`,
          [utcDay, pairKey]
        );
        if (Number(pairRes.rows[0]?.cnt ?? 0) >= 3) {
          return insertAward(false, "pair_cap");
        }

        const dailyRes = await q(
          `SELECT COUNT(*)::int AS cnt
           FROM room_progress_awards
           WHERE utc_day = $1 AND winner_id = $2::uuid AND awarded = true AND queue_type IN ('quick', 'room_private', 'room_public')`,
          [utcDay, winnerId]
        );
        if (Number(dailyRes.rows[0]?.cnt ?? 0) >= 10) {
          return insertAward(false, "daily_cap");
        }

        await q(
          "UPDATE players SET career_matches = career_matches + 1, career_wins = career_wins + 1, updated_at = $2::timestamptz WHERE id = $1::uuid",
          [winnerId, nowIso]
        );
        if (loseRow && loseRow.deleted_at === null) {
          await q(
            "UPDATE players SET career_matches = career_matches + 1, updated_at = $2::timestamptz WHERE id = $1::uuid",
            [loserId, nowIso]
          );
        }
        return insertAward(true, "awarded");
      });
    },

    async getProgress({ playerId, now }) {
      return withPgTx((q) => readProgress(pgProgTx(q), playerId, now));
    },
    async achievementCounts() {
      const [tot, tiers] = (await Promise.all([
        sql.query(`SELECT count(*)::int AS n FROM player_progress pp JOIN players p ON p.id = pp.player_id WHERE p.deleted_at IS NULL AND pp.state ? 'ach'`),
        sql.query(
          `SELECT t.key AS id, t.value::int AS tier, count(*)::int AS n
           FROM player_progress pp
           JOIN players p ON p.id = pp.player_id
           CROSS JOIN LATERAL jsonb_each_text(
             CASE WHEN jsonb_typeof(pp.state->'ach'->'tiers') = 'object' THEN pp.state->'ach'->'tiers' ELSE '{}'::jsonb END
           ) t
           WHERE p.deleted_at IS NULL AND t.value ~ '^[0-9]+$' AND t.value::int > 0
           GROUP BY t.key, t.value::int`
        ),
      ])) as Record<string, unknown>[][];
      return { players: Number(tot[0]?.n ?? 0), tierCounts: tiers.map((r) => ({ id: String(r.id), tier: Number(r.tier), n: Number(r.n) })) };
    },
    async listRecentResults({ playerId, limit }) {
      const rows = (await sql.query(
        `SELECT reason FROM rating_events WHERE player_id = $1::uuid ORDER BY created_at DESC LIMIT $2`,
        [playerId, Math.max(1, Math.min(50, Math.floor(limit)))]
      )) as Record<string, unknown>[];
      return rows.map((r) => parseResult(String(r.reason))).filter((r): r is ResultKind => r !== null);
    },
    async listLeaderboardCandidates({ cap }) {
      const rows = (await sql.query(
        `SELECT p.id, p.handle, p.public_code, p.avatar_id, pp.state
         FROM player_progress pp
         JOIN players p ON p.id = pp.player_id
         WHERE p.deleted_at IS NULL AND p.account_tier = 'verified' AND p.profile_visibility = 'public'
         ORDER BY pp.mmr DESC, pp.xp DESC
         LIMIT $1`,
        [Math.max(1, Math.min(1000, Math.floor(cap)))]
      )) as Record<string, unknown>[];
      return rows.map((r) => ({
        playerId: String(r.id),
        handle: String(r.handle),
        publicCode: String(r.public_code),
        avatarId: String(r.avatar_id || "avatar_director"),
        progress: (typeof r.state === "string" ? JSON.parse(r.state) : r.state) as PlayerProgress,
      }));
    },
    async recordMatchProgression(a) {
      return withPgTx((q) => recordMatchProgression(pgProgTx(q), a));
    },
    async claimQuestReward({ playerId, tokenVersion, questId, now }) {
      return withPgTx((q) => mutateProgress(pgProgTx(q), playerId, tokenVersion, now, claimOp(questId, playerId, now)));
    },
    async buyCosmetic({ playerId, tokenVersion, itemId, now }) {
      return withPgTx((q) => mutateProgress(pgProgTx(q), playerId, tokenVersion, now, buyOp(itemId, now)));
    },
    async swapQuest({ playerId, tokenVersion, questId, now }) {
      return withPgTx((q) => mutateProgress(pgProgTx(q), playerId, tokenVersion, now, swapOp(questId, playerId, now)));
    },
    async setFavorites({ playerId, tokenVersion, ids, now }) {
      return withPgTx((q) => mutateProgress(pgProgTx(q), playerId, tokenVersion, now, favoritesOp(ids)));
    },
    async setShowcase({ playerId, tokenVersion, ids, now }) {
      return withPgTx((q) => mutateProgress(pgProgTx(q), playerId, tokenVersion, now, showcaseOp(ids)));
    },
    async equipCosmetic({ playerId, tokenVersion, slot, itemId, now }) {
      return withPgTx((q) => mutateProgress(pgProgTx(q), playerId, tokenVersion, now, equipOp(slot, itemId)));
    },

    async revokeSession({ playerId, tokenVersion, now }) {
      const nowIso = new Date(now).toISOString();
      const rows = (await sql.query(
        `UPDATE players
         SET token_version = token_version + 1, updated_at = $3::timestamptz
         WHERE id = $1::uuid AND token_version = $2 AND deleted_at IS NULL
         RETURNING id`,
        [playerId, tokenVersion, nowIso]
      )) as Record<string, unknown>[];
      return rows.length > 0;
    },

    async purgeExpired({ now }) {
      const nowIso = new Date(now).toISOString();
      return withPgTx(async (q) => {
        const reports = await q("DELETE FROM moderation_reports WHERE expires_at <= $1::timestamptz", [nowIso]);
        const nonces = await q("DELETE FROM session_creation_nonces WHERE expires_at <= $1::timestamptz", [nowIso]);
        const awards = await q("DELETE FROM room_progress_awards WHERE created_at < $1::timestamptz - interval '90 days'", [nowIso]);
        await q("DELETE FROM progression_events WHERE created_at < $1::timestamptz - interval '90 days'", [nowIso]);
        await q("DELETE FROM rating_events WHERE created_at < $1::timestamptz - interval '90 days'", [nowIso]);
        const stale = await q(
          `SELECT id FROM players
           WHERE deleted_at IS NULL AND account_tier = 'guest' AND career_matches = 0 AND career_wins = 0
             AND updated_at < $1::timestamptz - interval '400 days'
           LIMIT 500`,
          [nowIso]
        );
        const ids = stale.rows.map((r) => String(r.id));
        if (ids.length > 0) {
          await q("DELETE FROM handle_audit_log WHERE player_id = ANY($1::uuid[])", [ids]);
          await q("DELETE FROM players WHERE id = ANY($1::uuid[])", [ids]);
        }
        return { reports: reports.rowCount ?? 0, nonces: nonces.rowCount ?? 0, awards: awards.rowCount ?? 0, guests: ids.length };
      });
    },

    async deleteAccount({ playerId, tokenVersion, now }) {
      const nowIso = new Date(now).toISOString();
      const anon = `deleted_${playerId.replace(/-/g, "").slice(-12)}`;
      return withPgTx(async (q) => {
        const res = await q("SELECT token_version, deleted_at FROM players WHERE id = $1::uuid FOR UPDATE", [playerId]);
        if (res.rows.length === 0) return false;
        const r = res.rows[0];
        if (r.deleted_at !== null || Number(r.token_version) !== tokenVersion) return false;

        await q(
          `UPDATE players
           SET deleted_at = $1::timestamptz,
               token_version = token_version + 1,
               handle = $2,
               handle_canonical = $2,
               handle_is_custom = false,
               handle_changed_at = NULL,
               public_code = 'DEL-' || substr(replace(id::text, '-', ''), 21),
               favorite_director = NULL,
               avatar_id = 'avatar_director',
               profile_visibility = 'private',
               account_tier = 'guest',
               career_matches = 0,
               career_wins = 0,
               legacy_matches_claimed = 0,
               legacy_wins_claimed = 0,
               legacy_imported_at = NULL,
               daily_streak = 0,
               last_streak_date_utc = NULL,
               updated_at = $1::timestamptz
           WHERE id = $3::uuid`,
          [nowIso, anon, playerId]
        );
        await q("DELETE FROM player_identities WHERE player_id = $1::uuid", [playerId]);
        await q("DELETE FROM session_creation_nonces WHERE player_id = $1::uuid", [playerId]);
        await q("DELETE FROM email_auth_challenges WHERE target_player_id = $1::uuid", [playerId]);
        await q("DELETE FROM handle_audit_log WHERE player_id = $1::uuid", [playerId]);
        await q("DELETE FROM player_progress WHERE player_id = $1::uuid", [playerId]);
        await q("DELETE FROM rating_events WHERE player_id = $1::uuid", [playerId]);
        await q("DELETE FROM progression_events WHERE player_id = $1::uuid", [playerId]);
        await q("UPDATE progression_events SET pair_key = 'deleted' WHERE pair_key LIKE '%' || $1 || '%'", [playerId]);
        // Ödül günlüğündeki oyuncu kimlikleri ve çift anahtarı (iki UUID içerir) silinir; satır yalnızca günlük sınır sayımı için kalır.
        await q(
          `UPDATE room_progress_awards
           SET winner_id = CASE WHEN winner_id = $1::uuid THEN NULL ELSE winner_id END,
               loser_id  = CASE WHEN loser_id  = $1::uuid THEN NULL ELSE loser_id  END,
               pair_key  = 'deleted'
           WHERE winner_id = $1::uuid OR loser_id = $1::uuid`,
          [playerId]
        );
        await q(
          `INSERT INTO handle_audit_log (player_id, old_handle, new_handle, old_canonical, new_canonical, reason, created_at)
           VALUES ($1::uuid, NULL, $2, NULL, $2, 'account_deleted', $3::timestamptz)`,
          [playerId, anon, nowIso]
        );
        return true;
      });
    },

    async saveIdentityRefreshToken({ playerId, provider, encryptedRefreshToken }) {
      await sql.query(
        `UPDATE player_identities
         SET encrypted_refresh_token = $3
         WHERE player_id = $1::uuid AND provider = $2`,
        [playerId, provider, encryptedRefreshToken]
      );
    },

    async getIdentityRefreshTokens(playerId, provider) {
      const rows = (await sql.query(
        `SELECT provider, encrypted_refresh_token
         FROM player_identities
         WHERE player_id = $1::uuid
           AND ($2::text IS NULL OR provider = $2)
           AND encrypted_refresh_token IS NOT NULL`,
        [playerId, provider ?? null]
      )) as { provider?: string; encrypted_refresh_token?: string }[];
      return rows
        .filter((r) => typeof r.encrypted_refresh_token === "string" && r.encrypted_refresh_token.length > 0)
        .map((r) => ({
          provider: (r.provider as StoredIdentityRefreshToken["provider"]) || "apple",
          encryptedRefreshToken: r.encrypted_refresh_token as string,
        }));
    },

    async recordModerationReport(args) {
      const nowIso = new Date(args.now).toISOString();
      const expIso = new Date(args.expiresAt).toISOString();
      const rows = (await sql.query(
        `INSERT INTO moderation_reports (id, match_id, mode, reporter_hash, reported_hash, reported_name, reason, created_at, expires_at)
         VALUES ($1::uuid, $2, $3, $4, $5, $6, $7, $8::timestamptz, $9::timestamptz)
         ON CONFLICT (match_id, reporter_hash) DO NOTHING
         RETURNING id`,
        [
          args.id,
          args.matchId,
          args.mode,
          args.reporterHash,
          args.reportedHash,
          args.reportedName,
          args.reason,
          nowIso,
          expIso,
        ]
      )) as Record<string, unknown>[];
      return { recorded: rows.length > 0 };
    },

    async findOrBindIdentity({
      provider,
      providerSubject,
      currentPlayerId,
      currentTokenVersion,
      localMatches,
      confirmSwitch = false,
      now,
      rnd = Math.random,
    }) {
      const nowIso = new Date(now).toISOString();
      return withPgTx(async (q) => {
        await q("SELECT pg_advisory_xact_lock(hashtextextended($1, 0))", [`ident:${provider}:${providerSubject}`]);

        const existingRes = await q(
          `SELECT p.*
           FROM player_identities pi
           JOIN players p ON p.id = pi.player_id
           WHERE pi.provider = $1 AND pi.provider_subject = $2
           LIMIT 1`,
          [provider, providerSubject]
        );
        if (existingRes.rows.length > 0) {
          const r = existingRes.rows[0];
          if (r.deleted_at === null) {
            const stored = rowToStored(r);
            const samePlayer = Boolean(
              currentPlayerId &&
                currentTokenVersion !== undefined &&
                stored.player.id === currentPlayerId &&
                stored.tokenVersion === currentTokenVersion
            );
            const existingMatches = stored.player.careerMatches + stored.player.legacyMatchesClaimed;
            let curMatches = 0;
            if (!samePlayer && currentPlayerId && currentTokenVersion !== undefined) {
              const cm = await q("SELECT * FROM players WHERE id = $1::uuid", [currentPlayerId]);
              if (cm.rows.length > 0 && cm.rows[0].deleted_at === null) {
                const cs = rowToStored(cm.rows[0]);
                if (cs.tokenVersion === currentTokenVersion) {
                  curMatches = cs.player.careerMatches + cs.player.legacyMatchesClaimed;
                }
              }
            }
            if (!samePlayer && !confirmSwitch && (localMatches > 0 || curMatches > 0) && existingMatches > 0) {
              return { status: "confirm_switch" as const, existingPlayer: stored.player };
            }
            if (stored.player.accountTier !== "verified") {
              const upd = await q(
                `UPDATE players SET account_tier = 'verified', updated_at = $2::timestamptz WHERE id = $1::uuid RETURNING *`,
                [stored.player.id, nowIso]
              );
              const refreshed = rowToStored(upd.rows[0]);
              return { status: "signed_in" as const, player: refreshed.player, tokenVersion: refreshed.tokenVersion };
            }
            return { status: "signed_in" as const, player: stored.player, tokenVersion: stored.tokenVersion };
          }
          await q("DELETE FROM player_identities WHERE provider = $1 AND provider_subject = $2", [
            provider,
            providerSubject,
          ]);
        }

        if (currentPlayerId && currentTokenVersion !== undefined) {
          const curRes = await q("SELECT * FROM players WHERE id = $1::uuid FOR UPDATE", [currentPlayerId]);
          if (curRes.rows.length > 0) {
            const cr = curRes.rows[0];
            if (cr.deleted_at === null && Number(cr.token_version) === currentTokenVersion) {
              await q(
                `INSERT INTO player_identities (id, player_id, provider, provider_subject, created_at)
                 VALUES ($1::uuid, $2::uuid, $3, $4, $5::timestamptz)
                 ON CONFLICT (provider, provider_subject) DO NOTHING`,
                [uuidV7(now), currentPlayerId, provider, providerSubject, nowIso]
              );
              const upd = await q(
                `UPDATE players SET account_tier = 'verified', updated_at = $2::timestamptz WHERE id = $1::uuid RETURNING *`,
                [currentPlayerId, nowIso]
              );
              const refreshed = rowToStored(upd.rows[0]);
              return {
                status: "linked" as const,
                created: false,
                player: refreshed.player,
                tokenVersion: refreshed.tokenVersion,
              };
            }
          }
        }

        const id = uuidV7(now);
        let inserted: StoredPlayerRecord | null = null;
        for (let attempt = 0; attempt < 16; attempt++) {
          const handle = generateCuratedHandle(rnd, attempt);
          const canonical = handle.toLowerCase();
          const publicCode = generatePublicCode(rnd);
          await q("SAVEPOINT sp_claim_player_insert");
          try {
            const ins = await q(
              `INSERT INTO players (id, public_code, handle, handle_canonical, account_tier, created_at, updated_at)
               VALUES ($1::uuid, $2, $3, $4, 'verified', $5::timestamptz, $5::timestamptz)
               RETURNING *`,
              [id, publicCode, handle, canonical, nowIso]
            );
            inserted = rowToStored(ins.rows[0]);
            await q("RELEASE SAVEPOINT sp_claim_player_insert");
            break;
          } catch (err) {
            await q("ROLLBACK TO SAVEPOINT sp_claim_player_insert");
            if (isPgUniqueViolation(err)) continue;
            throw err;
          }
        }
        if (!inserted) throw new Error("handle-exhausted");

        await q(
          `INSERT INTO player_identities (id, player_id, provider, provider_subject, created_at)
           VALUES ($1::uuid, $2::uuid, $3, $4, $5::timestamptz)`,
          [uuidV7(now), id, provider, providerSubject, nowIso]
        );
        await q(
          `INSERT INTO handle_audit_log (player_id, old_handle, new_handle, old_canonical, new_canonical, reason, created_at)
           VALUES ($1::uuid, NULL, $2, NULL, $3, 'auto_assigned', $4::timestamptz)`,
          [id, inserted.player.handle, inserted.player.handleCanonical, nowIso]
        );
        return {
          status: "linked" as const,
          created: true,
          player: inserted.player,
          tokenVersion: inserted.tokenVersion,
        };
      });
    },
  };
}

const GLOBAL_DEV_DB_KEY = "__crosscut_dev_identity_db";

export function identityDbFromEnv(env: Record<string, string | undefined>): IdentityDb {
  const url = env.DATABASE_URL;
  if (url && /^postgres(ql)?:\/\//i.test(url)) {
    return neonIdentityDb(url);
  }
  if (env.VERCEL_ENV === "production" || env.VERCEL_ENV === "preview") {
    throw new Error("missing-database-url");
  }
  const g = globalThis as Record<string, unknown>;
  if (!g[GLOBAL_DEV_DB_KEY]) {
    g[GLOBAL_DEV_DB_KEY] = memoryIdentityDb();
  }
  return g[GLOBAL_DEV_DB_KEY] as IdentityDb;
}

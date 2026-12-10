"use client";

import React, { useState, useEffect, useCallback, useRef, useMemo } from "react";
import { HomeScreen, GameSelectScreen, ErrorBoundary, GlobalModals } from "@/components";
import { startDurableStore } from "@/utils/durableStore";
import { WebFooter } from "@/web/components/WebFooter";
import { IosLaunchModal } from "@/web/components/IosLaunchModal";
import { BottomNav } from "@/components/ui/BottomNav";
import { GameView, useGameSession } from "@/features/gameplay";
import { ProfileModal, MatchHistoryModal } from "@/features/profile";
import {
  PRESET_BOARDS,
  createRandomizedBoard,
  getRandomOpponent,
  BotOpponentProfile,
  BOT_OPPONENTS,
  getBoardForMode,
  getDailyBoardForDate,
  getBotSkillForProfile,
} from "@/data/boards";
import {
  GameMode,
  Movie,
  BotDifficulty,
  GameBoard,
  ContentPoolType,
  CellAnswer,
  finishDailyEarly,
} from "@/core";
import {
  UserProfile,
  MatchRecord,
} from "@/types/profile";
import { audio } from "@/utils/audio";
import { haptic } from "@/utils/haptics";
import { readBotRecords, recordBotResult, BotRecordBook } from "@/utils/botRecord";
import { getGlobalDailyDateKey } from "@/utils/dateUtils";
import { applyDailyResultToProfile } from "@/utils/dailyProfile";
import { countDailyFrames } from "@/core";
import { requestSmartStoreReview } from "@/utils/storeReview";
import { profileStreak } from "@/features/profile/streak";
import { DECK_BY_ID, generateDeckBoard, deckOfBoardId, randomSeed, type DeckId } from "@/data/decks";
import { recordDeckResult } from "@/features/decks/mastery";
import { parseStoredProfile, serializeProfile, isNewerSchema, generatePlayerTag, mergeIdentityIntoProfile } from "@/utils/profileStore";
import { saveDailyResult, saveDailyProgress, loadDailyProgress, clearDailyProgress, loadDailyResult, StoredDailyResult } from "@/utils/dailyResult";
import { BRAND_NAME, BRAND_WORDMARK } from "@/config/brand";
import { getRouteMeta, parseRoute, routeToPath, routeToMode, modeToRoute, currentEdition, editionToDateKey } from "@/lib/webRoutes";
import { ArchiveView } from "@/web/components/ArchiveView";
import { StatsView } from "@/web/components/StatsView";
import { WebTopNav, type WebNavSection } from "@/web/components/WebTopNav";
import { useWebDialogs } from "@/web/useWebDialogs";
import { useTabPresence } from "@/web/useTabPresence";
import { OnlineGame, type OnlineStartIntent } from "@/web/online/client/OnlineGame";
import { activeMatch, onOnlineResult } from "@/web/online/client/onlineRecord";
import { pushRecent } from "@/features/profile/recent";
import { APP_VERSION, loadBootstrap } from "@/web/online/client/bootstrap";
import { acceptTerms, evaluateGate, type GateResult } from "@/web/online/client/onlineGate";
import { subscribeInviteLinks } from "@/web/online/client/deepLink";
import { OnlineEntryGate } from "@/web/online/client/OnlineEntryGate";
import { getMe, syncLegacyProgress, updateIdentityProfile } from "@/web/identity/client/identityClient";
import { getSessionToken, isNativeApp } from "@/web/identity/client/secureStorage";
import { AccountClaimCard } from "@/web/identity/client/AccountClaimCard";
import { SahnePanel, SahneGuestHint } from "@/web/identity/client/SahnePanel";
import { LeaderboardPanel } from "@/web/identity/client/LeaderboardPanel";
import { LevelUpHost } from "@/web/identity/client/LevelUpHost";
import { MilestoneHost } from "@/components/MilestoneHost";
import { useAppIconSync } from "@/features/profile/cosmetics/appIcon";
import { effectiveWins, type IdentityPlayer } from "@/web/identity/shared/protocol";
import { wipeAllLocalData } from "@/utils/durableStore";
import { LanguageProvider, useTranslation } from "@/i18n";
import { resolveInitialLocale, LOCALE_STORAGE_KEY } from "@/i18n/LanguageContext";

function WebEffects({ en }: { en: boolean }) {
  useWebDialogs(true);
  useTabPresence(true, en);
  return null;
}

const pickRandomArenaMode = (): "CLASSIC" | "REVERSE_CAST" | "CINE_CONCEPT" => {
  const pool: ("CLASSIC" | "REVERSE_CAST" | "CINE_CONCEPT")[] = [
    "CLASSIC",
    "REVERSE_CAST",
    "CINE_CONCEPT",
  ];
  return pool[Math.floor(Math.random() * pool.length)];
};

const BOARD_PROGRESS_KEY = "crosscut_board_progress_v1";

function markPresetBoardSolved(boardId: string | undefined) {
  if (!boardId || typeof localStorage === "undefined") return;
  try {
    const raw = localStorage.getItem(BOARD_PROGRESS_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    const list: string[] = Array.isArray(parsed)
      ? parsed.filter((x): x is string => typeof x === "string")
      : [];
    if (!list.includes(boardId)) {
      list.push(boardId);
      localStorage.setItem(BOARD_PROGRESS_KEY, JSON.stringify(list));
    }
  } catch {
    // storage disabled
  }
}

const getDailyBoardConfig = (dateKey: string = getGlobalDailyDateKey()): { board: GameBoard; index: number } =>
  getDailyBoardForDate(dateKey);

function CineXoxApp({ initialPath }: { initialPath?: string }) {
  const { dict, locale } = useTranslation();
  const [currentView, setCurrentView] = useState<"HOME" | "GAME_SELECT" | "PROFILE" | "GAME" | "ARCHIVE" | "STATS" | "ONLINE">("HOME");
  const [onlineMatchActive, setOnlineMatchActive] = useState(false);
  // Web arşivi & UTC gece yarısı koruması: oyun başladığı an gün anahtarı sabitlenir (gece yarısı kaymaz).
  const [activeDailyKey, setActiveDailyKey] = useState<string | null>(null);
  const [dailyAnchorTodayKey, setDailyAnchorTodayKey] = useState<string | null>(null);
  const activeDailyDateKeyRef = useRef<string | null>(null);
  const isArchiveDaily =
    activeDailyKey !== null &&
    activeDailyKey !== (dailyAnchorTodayKey ?? getGlobalDailyDateKey());
  const [showMatchHistory, setShowMatchHistory] = useState<boolean>(false);
  const [boardIndex, setBoardIndex] = useState<number>(0);
  const [mode, setMode] = useState<GameMode>("VS_BOT");
  const [contentPool, setContentPool] = useState<ContentPoolType>("FILM");
  const [customShotClock, setCustomShotClock] = useState<number>(12);
  const [movieSearchError, setMovieSearchError] = useState<string | null>(null);
  const [botDifficulty, setBotDifficulty] = useState<BotDifficulty>("MEDIUM");
  const [activeCellIndex, setActiveCellIndex] = useState<number | null>(null);
  const [shakingCellIndex, setShakingCellIndex] = useState<number | null>(null);
  const [muted, setMuted] = useState<boolean>(false);
  const [hintMessage, setHintMessage] = useState<string | null>(null);
  useEffect(() => {
    setMuted(audio.isMuted());
  }, []);

  // Tur 10B: 8. Açılış logo tek seferlik 300 ms fade-in
  // Hidrasyon uyumu: sunucu ve ilk istemci çıktısı aynı olmalı, depolama mount'ta okunur.
  const [showSplash, setShowSplash] = useState<boolean>(false);
  useEffect(() => {
    try {
      const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (!prefersReduced && !sessionStorage.getItem("crosscut_splash_seen")) {
        // Bayrak, perde gösterilmeye karar verildiği anda yazılır: tek korumalı bölge.
        sessionStorage.setItem("crosscut_splash_seen", "1");
        setShowSplash(true);
      }
    } catch {
      // matchMedia veya sessionStorage yoksa (ör. depolama kapalı) açılış perdesi atlanır; oyun etkilenmez.
    }
  }, []);

  useEffect(() => {
    if (showSplash) {
      const timer = setTimeout(() => {
        setShowSplash(false);
      }, 300);
      return () => clearTimeout(timer);
    }
  }, [showSplash]);

  // iOS WebView verisini silerse seri ve Günlük Kadraj sonucu yerel yedekten döner.
  // Yedek kontrolü bitmeden varsayılan profil localStorage'a yazılmaz (yarış/ezme koruması).
  const [durableStoreReady, setDurableStoreReady] = useState<boolean>(false);
  useEffect(() => startDurableStore(() => setDurableStoreReady(true)), []);
  const hintTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const shakeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const submittingCellRef = useRef<number | null>(null);
  const activeFeaturedBoardIndexRef = useRef<number | null>(null);

  const showTransientHint = useCallback((msg: string | null, ms = 2500) => {
    if (hintTimerRef.current) {
      clearTimeout(hintTimerRef.current);
      hintTimerRef.current = null;
    }
    setHintMessage(msg);
    if (msg && ms > 0) {
      hintTimerRef.current = setTimeout(() => {
        setHintMessage(null);
        hintTimerRef.current = null;
      }, ms);
    }
  }, []);

  const triggerCellShake = useCallback((idx: number) => {
    if (shakeTimerRef.current) {
      clearTimeout(shakeTimerRef.current);
      shakeTimerRef.current = null;
    }
    setShakingCellIndex(idx);
    shakeTimerRef.current = setTimeout(() => {
      setShakingCellIndex(null);
      shakeTimerRef.current = null;
    }, 120);
  }, []);

  // Modallar
  const [showDailyShare, setShowDailyShare] = useState<boolean>(false);
  const [dailyDelayReady, setDailyDelayReady] = useState<boolean>(false);
  const [isDailyReviewing, setIsDailyReviewing] = useState<boolean>(false);
  // Bugünkü kadraj zaten oynandıysa: yeni maç yerine kayıtlı sonuç gösterilir (tek şans)
  const [savedDaily, setSavedDaily] = useState<StoredDailyResult | null>(null);
  const [showProfile, setShowProfile] = useState<boolean>(false);
  const [profileInitialTab, setProfileInitialTab] = useState<"CAREER" | "DNA">("CAREER");
  const [showHelp, setShowHelp] = useState<boolean>(false);
  const [showWebSettings, setShowWebSettings] = useState<boolean>(false);
  const [showWebSalonLight, setShowWebSalonLight] = useState<boolean>(false);
  const [onlineMode, setOnlineMode] = useState<"CLASSIC" | "REVERSE_CAST" | "CINE_CONCEPT">("CLASSIC");
  const [onlineIntent, setOnlineIntent] = useState<OnlineStartIntent | undefined>(undefined);
  const [inviteRoom, setInviteRoom] = useState<string | undefined>(undefined);
  // Davet bağlantısı (?oda=KOD): web sürümünde doğrudan o odaya katıl
  useEffect(() => {
    if (process.env.NEXT_PUBLIC_APP_TARGET !== "web") return;
    try {
      const sp = new URLSearchParams(window.location.search);
      const code = (sp.get("oda") || sp.get("room") || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
      if (code.length === 6) {
        setInviteRoom(code);
        setCurrentView("ONLINE");
        window.history.replaceState(null, "", window.location.pathname);
      }
    } catch { /* adres okunamadıysa davet yok sayılır */ }
  }, []);
  const [showMatchFound, setShowMatchFound] = useState<boolean>(false);
  const [showMatchmakingQueue, setShowMatchmakingQueue] = useState<boolean>(false);
  const [queueMode, setQueueMode] = useState<"CLASSIC" | "REVERSE_CAST" | "CINE_CONCEPT" | "SINEFIL" | null>(null);
  const [queueDifficulty, setQueueDifficulty] = useState<"EASY" | "NORMAL" | "HARD">("NORMAL");
  const [showSurrenderConfirm, setShowSurrenderConfirm] = useState<boolean>(false);
  const [pendingSwitchMode, setPendingSwitchMode] = useState<GameMode | null>(null);
  const [pendingBoardIndex, setPendingBoardIndex] = useState<number>(0);
  const [pendingOpponent, setPendingOpponent] = useState<BotOpponentProfile>(() => BOT_OPPONENTS[0]);
  const hasRecordedMatchRef = useRef<boolean>(false);

  // Rakip seçimi: seçilen bot, maç kurulana kadar referansta tutulur
  type PickerTarget =
    | { kind: "MODE"; mode: "CLASSIC" | "REVERSE_CAST" | "CINE_CONCEPT" | "SINEFIL" | "RANDOM" }
    | { kind: "BOARD"; boardIndex: number }
    | { kind: "DECK"; deckId: DeckId };
  const [pickerTarget, setPickerTarget] = useState<PickerTarget | null>(null);
  const chosenBotRef = useRef<BotOpponentProfile | null>(null);
  /** Seçkiden başlayan bot maçında rövanş aynı seçkiden yeni tohumla taze tahta getirir */
  const activeDeckRef = useRef<DeckId | null>(null);
  const [botRecords, setBotRecords] = useState<BotRecordBook>({});
  useEffect(() => {
    setBotRecords(readBotRecords());
  }, []);
  const botSkill = useMemo(() => getBotSkillForProfile(pendingOpponent), [pendingOpponent]);

  // Kullanıcı Profili
  const [profile, setProfile] = useState<UserProfile>({
    username: "Sinefil",
    guestName: "Sinefil",
    avatarId: "avatar_director",
    rankTitle: "Bilet Kontrolörü",
    rankLevel: 1,
    totalMatches: 0,
    wins: 0,
    losses: 0,
    draws: 0,
    highestCombo: 0,
    dailyStreak: 0,
    favoriteGenre: "Sci-Fi",
    favoriteDirector: "",
    favoriteMode: "Klasik 3x3",
    lastFiveMatches: [],
    tasteDna: {
      topDirector: "Christopher Nolan",
      topGenre: "Bilim Kurgu",
      topDecade: "2010 Sonrası",
      cinemaAesthetic: "Karanlık Zihinler & Bilim Kurgu Tutkunu",
      genreBreakdown: [
        { genre: "Bilim Kurgu", percentage: 45 },
        { genre: "Suç & Gerilim", percentage: 35 },
        { genre: "Dram", percentage: 20 },
      ],
    },
  });

  // Kayıtlı profil okunmadan varsayılan profil diske yazılmaz (ilk render'da kayıtlı veriyi ezmesin)
  const [profileHydrated, setProfileHydrated] = useState<boolean>(false);
  const [identityPlayer, setIdentityPlayer] = useState<IdentityPlayer | null>(null);
  useAppIconSync();
  const [googleAuthEnabled, setGoogleAuthEnabled] = useState<boolean>(false);
  const [emailOtpEnabled, setEmailOtpEnabled] = useState<boolean>(false);
  // Online maç sonucu da profildeki "Son 5 düello" listesine yazılır (bot/günlük akışıyla aynı kural)
  useEffect(() => onOnlineResult((o) => setProfile((prev) => ({ ...prev, lastFiveMatches: pushRecent(prev.lastFiveMatches, o) }))), []);
  const [appleAuthEnabled, setAppleAuthEnabled] = useState<boolean>(false);
  const legacySyncTriedRef = useRef(false);

  const syncIdentityToProfile = useCallback((p: IdentityPlayer) => {
    setIdentityPlayer(p);
    setProfile((prev) => mergeIdentityIntoProfile(prev, p));
  }, []);

  const refreshIdentity = useCallback(async () => {
    if (process.env.NEXT_PUBLIC_HAS_ONLINE !== "1") return;
    try {
      const res = await getMe();
      setGoogleAuthEnabled(Boolean(res.googleAuthEnabled));
      setEmailOtpEnabled(Boolean(res.emailOtpEnabled));
      setAppleAuthEnabled(Boolean(res.appleAuthEnabled));
      if (res.authenticated) syncIdentityToProfile(res.player);
      else setIdentityPlayer(null);
    } catch {
      // Çevrimdışı durumda yerel önbellekle kesintisiz devam
    }
  }, [syncIdentityToProfile]);

  useEffect(() => {
    if (process.env.NEXT_PUBLIC_HAS_ONLINE !== "1") return;
    void refreshIdentity();
  }, [refreshIdentity]);

  useEffect(() => {
    if (process.env.NEXT_PUBLIC_HAS_ONLINE !== "1") return;
    if (!identityPlayer || !identityPlayer.accountTier || identityPlayer.legacyImportedAt || !profileHydrated || legacySyncTriedRef.current) return;
    if (profile.wins <= 0 && profile.totalMatches <= 0 && profile.dailyStreak <= 0) return;
    legacySyncTriedRef.current = true;
    void syncLegacyProgress({
      wins: profile.wins,
      matches: profile.totalMatches,
      dailyStreak: profile.dailyStreak,
      lastStreakDateUtc: profile.lastStreakDateUtc ?? null,
    })
      .then((res) => {
        if (res.ok && res.player) syncIdentityToProfile(res.player);
      })
      .catch(() => {});
  }, [identityPlayer, profileHydrated, profile.wins, profile.totalMatches, profile.dailyStreak, profile.lastStreakDateUtc, syncIdentityToProfile]);

  // LocalStorage senkronizasyonu (Çevrimdışı ve Misafir Oyuncu Koruması)
  useEffect(() => {
    try {
      const savedProfile = localStorage.getItem("crosscut_player_profile");
      if (savedProfile) {
        // Bozuk ya da elle değiştirilmiş kayıt oyunu çökertmez; yalnızca doğrulanmış alanlar alınır (v1->v2 dahil)
        const parsedProfile = parseStoredProfile(savedProfile);
        const resolvedName = parsedProfile.guestName || parsedProfile.username;
        setProfile(prev => ({
          ...prev,
          ...parsedProfile,
          ...(resolvedName ? { guestName: resolvedName, username: resolvedName } : {}),
          playerTag: parsedProfile.playerTag || prev.playerTag || generatePlayerTag(),
        }));
      } else {
        // İlk açılış: düzenlenebilir ad + silinemeyen kalıcı #CC-XXXXXX etiketi ayrılır
        const initialLang = resolveInitialLocale(
          localStorage.getItem(LOCALE_STORAGE_KEY),
          typeof navigator !== "undefined"
            ? navigator.languages && navigator.languages.length > 0
              ? navigator.languages
              : navigator.language
            : null
        );
        const defaultName = initialLang === "en" ? "Cinephile" : "Sinefil";
        setProfile(prev => ({
          ...prev,
          username: defaultName,
          guestName: defaultName,
          playerTag: prev.playerTag || generatePlayerTag(),
        }));
      }


      const savedHistory = localStorage.getItem("crosscut_match_history");
      if (savedHistory) {
        const parsedHistory = JSON.parse(savedHistory);
        if (Array.isArray(parsedHistory) && parsedHistory.length > 0) {
          const safeHistory = parsedHistory
            .filter(
              (item): item is MatchRecord =>
                typeof item === "object" &&
                item !== null &&
                !Array.isArray(item) &&
                typeof (item as { id?: unknown }).id === "string" &&
                typeof (item as { board?: { title?: unknown } }).board === "object" &&
                (item as { board?: unknown }).board !== null &&
                typeof (item as { board: { title?: unknown } }).board.title === "string"
            )
            .slice(0, 20);
          if (safeHistory.length > 0) {
            setProfile(prev => ({
              ...prev,
              matchHistory: safeHistory,
            }));
          }
        }
      }
    } catch {
      // ignore
    }
    setProfileHydrated(true);
  }, []);

  useEffect(() => {
    if (!profileHydrated || !durableStoreReady) return;
    try {
      // Daha yeni sürümün kaydı varsa (eski sürüme dönülmüş) üzerine yazılmaz
      if (!isNewerSchema(localStorage.getItem("crosscut_player_profile"))) {
        localStorage.setItem("crosscut_player_profile", serializeProfile(profile));
      }
    } catch {
      // ignore
    }
  }, [profile, profileHydrated, durableStoreReady]);


  const [isGameIntroActive, setIsGameIntroActive] = useState<boolean>(true);

  // Oyun Oturumu (Game Session Hook)
  const {
    board,
    cells,
    currentTurn,
    winner,
    decidedByFotoFinish,
    winningLine,
    secondsRemaining,
    usedMovieIds,
    scoreX,
    scoreO,
    scoreRarityX,
    isGoldenReelActive,
    goldenReelQuestion,
    submitMove,
    submitActorMove,
    resolveGoldenReelAnswer,
    resolveGoldenReelTimeout,
    totalArcadeScore,
    comboStreak,
    lastEarnedPoints,
    consecutiveMisses,
    isBotThinking,
    botStatusMessage,
    resetGame,
    setBoard,
    setClockCell,
  } = useGameSession(
    PRESET_BOARDS[boardIndex],
    mode,
    botDifficulty,
    customShotClock,
    currentView === "GAME" && !showMatchFound && !isGameIntroActive,
    botSkill,
    showSurrenderConfirm
  );

  useEffect(() => {
    document.documentElement.dataset.view =
      (currentView === "ONLINE" && onlineMatchActive) ? "GAME" : currentView;
  }, [currentView, onlineMatchActive]);

  useEffect(() => {
    setClockCell(activeCellIndex);
  }, [activeCellIndex, setClockCell]);

  // Günlük'te oyun canlı olunca (giriş animasyonu bitince) maç başlamış sayılır: çıkış onay ister, hak tükenir
  const isDailyLive = mode === "DAILY_SOLO" && currentView === "GAME" && !isGameIntroActive;
  const isMatchInProgress = winner === null && (cells.some(c => c !== null) || isDailyLive);

  // İlk Gişe açılışında zorunlu rehber duvarı kaldırıldı (oyuncu hemen oynayabilir; Nasıl Oynanır menüden erişilir).

  // Lobiye dönüldüğünde sesleri durdur
  useEffect(() => {
    if (currentView !== "GAME") {
      audio.stopAll();
    }
  }, [currentView]);

  // Maç bittiğinde istatistik güncellemesi
  useEffect(() => {
    if (winner === null) {
      hasRecordedMatchRef.current = false;
      return;
    }

    if (hasRecordedMatchRef.current) return;
    hasRecordedMatchRef.current = true;

    if (mode === "VS_BOT") {
      setBotRecords(recordBotResult(pendingOpponent.name, winner === "X" ? "W" : winner === "O" ? "L" : "D"));
      const deckOfMatch = deckOfBoardId(board.id);
      if (deckOfMatch) {
        recordDeckResult(deckOfMatch.deckId, { matchKey: board.id, won: winner === "X", perfect: winner === "X" && cells.length === 9 && cells.every((c) => c?.answeredBy === "X") });
      }
      if (winner === "X" && activeFeaturedBoardIndexRef.current !== null) {
        const solvedBoard = PRESET_BOARDS[activeFeaturedBoardIndexRef.current];
        if (solvedBoard?.id) markPresetBoardSolved(solvedBoard.id);
      }
    }

    // Günlük Kadraj: rakip yok, maç geçmişine "bot düellosu" yazılmaz; ödül ve seri tek yardımcıda
    if (mode === "DAILY_SOLO") {
      if (isArchiveDaily) return; // arşiv günü: seri ve ödül dokunulmaz
      const key = activeDailyDateKeyRef.current ?? activeDailyKey ?? dailyAnchorTodayKey ?? getGlobalDailyDateKey();
      const frames = countDailyFrames(cells);
      setProfile(prev => applyDailyResultToProfile(prev, winner === "X" ? "X" : "O", cells, key));
      if (winner === "X" && frames >= 5) {
        requestSmartStoreReview({ event: "DAILY_COMPLETE", totalWins: 0, dailyFrames: frames });
      }
      return;
    }

    setProfile(prev => {
      const isWin = winner === "X";
      const outcome: "W" | "L" | "D" = isWin ? "W" : winner === "O" ? "L" : "D";
      const currentLast5 = prev.lastFiveMatches ?? [];
      const updatedLast5 = [...currentLast5, outcome].slice(-5) as ("W" | "L" | "D")[];

      const matchMode: MatchRecord["mode"] = board.boardMode || "CLASSIC";
      // Etiket kayıt anındaki arayüz dilinden gelir (sabit Türkçe değil); mod adları ana ekranla aynı sözlükten
      const modeLabel = board.boardMode === "REVERSE_CAST"
        ? dict.home.modes.reverseTitle
        : board.boardMode === "CINE_CONCEPT"
        ? dict.home.modes.conceptTitle
        : dict.home.modes.classicTitle;

      const newRecord: MatchRecord = {
        id: `match_${Date.now()}`,
        timestamp: Date.now(),
        outcome: isWin ? "VICTORY" : winner === "O" ? "DEFEAT" : "DRAW",
        mode: matchMode,
        modeLabel,
        opponent: {
          name: pendingOpponent.name || "Sinefil Bot",
          avatarId: pendingOpponent.avatarId || "avatar_director",
          rankTitle: pendingOpponent.rankTitle,
        },
        scoreRarity: scoreRarityX,
        totalArcadeScore: totalArcadeScore || (isWin ? 1850 : 920),
        board: { ...board },
        cells: [...cells],
      };

      const updatedHistory = [newRecord, ...(prev.matchHistory || [])].slice(0, 20);
      try {
        localStorage.setItem("crosscut_match_history", JSON.stringify(updatedHistory));
      } catch {
        // ignore
      }

      const updated = {
        ...prev,
        totalMatches: prev.totalMatches + 1,
        wins: isWin ? prev.wins + 1 : prev.wins,
        losses: winner === "O" ? prev.losses + 1 : prev.losses,
        draws: winner === "DRAW" ? prev.draws + 1 : prev.draws,
        highestCombo: Math.max(prev.highestCombo, comboStreak),
        lastFiveMatches: updatedLast5,
        matchHistory: updatedHistory,
      };

      if (isWin && updated.wins >= 3) {
        requestSmartStoreReview({ event: "BOT_WIN", totalWins: updated.wins, dailyFrames: 0 });
      }

      return updated;
    });
  }, [
    winner,
    board,
    cells,
    pendingOpponent,
    scoreRarityX,
    totalArcadeScore,
    mode,
    comboStreak,
    isArchiveDaily,
    activeDailyKey,
    dailyAnchorTodayKey,
    dict.home.modes.classicTitle,
    dict.home.modes.conceptTitle,
    dict.home.modes.reverseTitle,
  ]);

  // Eylemler & Etkileşimler
  const handleCellSelect = (index: number) => {
    // 1. Single Player (VS_BOT): Oyuncu X'tir, Bot O düşünürken hücre seçilemez
    if (mode === "VS_BOT" && currentTurn === "O") return;

    setMovieSearchError(null);
    setActiveCellIndex(index);
  };

  // Sıra değiştiğinde, oyun bittiğinde veya Altın Makara devreye girdiğinde açık arama modalını güvenle kapat
  useEffect(() => {
    setActiveCellIndex(null);
    setMovieSearchError(null);
  }, [currentTurn, winner, isGoldenReelActive]);

  const handleMovieChosen = (movie: Movie) => {
    if (activeCellIndex === null) return;
    if (submittingCellRef.current === activeCellIndex) return;
    if (mode === "VS_BOT" && currentTurn === "O") return;
    const targetIdx = activeCellIndex;
    submittingCellRef.current = targetIdx;
    setActiveCellIndex(null);
    const result = submitMove(targetIdx, movie);
    submittingCellRef.current = null;
    if (result.success) {
      setMovieSearchError(null);
      showTransientHint(null, 0);
    } else {
      audio.playError();
      haptic.wrong();
      triggerCellShake(targetIdx);
      setMovieSearchError(null);
      showTransientHint(result.message || dict.game.msgWrongShot, 2500);
    }
  };

  const handleActorChosen = (actorName: string) => {
    if (activeCellIndex === null) return;
    if (submittingCellRef.current === activeCellIndex) return;
    if (mode === "VS_BOT" && currentTurn === "O") return;
    const targetIdx = activeCellIndex;
    submittingCellRef.current = targetIdx;
    setActiveCellIndex(null);
    const result = submitActorMove(targetIdx, actorName);
    submittingCellRef.current = null;
    if (result.success) {
      setMovieSearchError(null);
      showTransientHint(null, 0);
    } else {
      audio.playError();
      haptic.wrong();
      triggerCellShake(targetIdx);
      setMovieSearchError(null);
      showTransientHint(result.message || dict.game.msgWrongShot, 2500);
    }
  };

  const handleNextBoard = () => {
    if (isMatchInProgress) {
      setPendingSwitchMode(null);
      setShowSurrenderConfirm(true);
      return;
    }
    const deckId = activeDeckRef.current;
    const { board: nextBoard, index: nextIdx } = deckId
      ? { board: generateDeckBoard(deckId, randomSeed()), index: boardIndex }
      : getBoardForMode(queueMode ?? pickRandomArenaMode(), boardIndex, botDifficulty);
    const opp = pendingOpponent; // rövanş: aynı rakip, aranızdaki skor sürer
    setBoardIndex(nextIdx);
    setPendingBoardIndex(nextIdx);
    setPendingOpponent(opp);
    setBoard(nextBoard);
    resetGame(nextBoard);
  };

  const handleRequestExitGame = () => {
    if (isMatchInProgress) {
      setPendingSwitchMode(null);
      setShowSurrenderConfirm(true);
    } else {
      audio.stopAll();
      audio.playSelect();
      setCurrentView("HOME");
    }
  };

  const handleHeaderReset = () => {
    if (isMatchInProgress) {
      setPendingSwitchMode(null);
      setShowSurrenderConfirm(true);
    } else {
      audio.playSelect();
      resetGame();
    }
  };

  const handleSelectDifficulty = (diff: BotDifficulty) => {
    if (botDifficulty === diff) return;
    if (isMatchInProgress) {
      audio.playError();
      setHintMessage(locale === "en" ? "Bot difficulty can't change mid-match. Finish or forfeit first." : "Maç sürerken bot zorluğu değişmez. Önce maçı bitir ya da terk et.");
      setTimeout(() => setHintMessage(null), 3500);
      return;
    }
    audio.playSelect();
    setBotDifficulty(diff);
    const opp = getRandomOpponent(diff, pendingOpponent.name);
    setPendingOpponent(opp);
  };

  const handleSwitchMode = (targetMode: GameMode) => {
    if (mode === targetMode) return;
    if (isMatchInProgress) {
      setPendingSwitchMode(targetMode);
      setShowSurrenderConfirm(true);
      return;
    }
    audio.playSelect();
    setMode(targetMode);
    setCustomShotClock(12);
    if (targetMode === "VS_BOT") {
      const { board: nextBoard, index: nextIdx } = getBoardForMode(queueMode ?? pickRandomArenaMode(), boardIndex, botDifficulty);
      const opp = getRandomOpponent(botDifficulty, pendingOpponent.name);
      setBoardIndex(nextIdx);
      setPendingBoardIndex(nextIdx);
      setPendingOpponent(opp);
      setBoard(nextBoard);
      resetGame(nextBoard);
    } else if (targetMode === "DAILY_SOLO") {
      const { board: dailyBoard, index: dailyIdx } = getDailyBoardConfig(activeDailyKey ?? undefined);
      setBoardIndex(dailyIdx);
      resetGame(dailyBoard);
    } else {
      resetGame();
    }
  };

  const handleConfirmSurrender = () => {
    setShowSurrenderConfirm(false);
    // Maç zaten bittiyse çift mağlubiyet kaydını engelle
    if (winner !== null) {
      showTransientHint(null, 0);
      resetGame();
      setCurrentView("HOME");
      return;
    }
    audio.stopAll();
    audio.playError();
    if (mode === "DAILY_SOLO") {
      // Günlük'te "terk" sonuçtur: aldığın kareler sayılır, bugünün hakkı tükenir (bot düellosu kaydı yok)
      concludeDailyEarly(cells);
      showTransientHint(null, 0);
      resetGame();
      setCurrentView("HOME");
      return;
    }
    if (mode === "VS_BOT") {
      setBotRecords(recordBotResult(pendingOpponent.name, "L"));
    }
    hasRecordedMatchRef.current = true;
    setProfile(prev => {
      const currentLast5 = prev.lastFiveMatches?.length ? prev.lastFiveMatches : [];
      const updatedLast5 = [...currentLast5, "L"].slice(-5) as ("W" | "L" | "D")[];
      const matchMode: MatchRecord["mode"] = board.boardMode || "CLASSIC";
      const modeLabel = board.boardMode === "REVERSE_CAST"
        ? dict.home.modes.reverseTitle
        : board.boardMode === "CINE_CONCEPT"
        ? dict.home.modes.conceptTitle
        : dict.home.modes.classicTitle;
      const surrenderRecord: MatchRecord = {
        id: `match_${Date.now()}`,
        timestamp: Date.now(),
        outcome: "DEFEAT",
        mode: matchMode,
        modeLabel,
        opponent: {
          name: pendingOpponent.name || "Sinefil Bot",
          avatarId: pendingOpponent.avatarId || "avatar_director",
          rankTitle: pendingOpponent.rankTitle,
        },
        scoreRarity: scoreRarityX,
        totalArcadeScore: totalArcadeScore || 0,
        board: { ...board },
        cells: [...cells],
      };
      const updatedHistory = [surrenderRecord, ...(prev.matchHistory || [])].slice(0, 20);
      try {
        localStorage.setItem("crosscut_match_history", JSON.stringify(updatedHistory));
      } catch {
        // ignore
      }
      return {
        ...prev,
        totalMatches: prev.totalMatches + 1,
        losses: prev.losses + 1,
        lastFiveMatches: updatedLast5,
        matchHistory: updatedHistory,
      };
    });
    showTransientHint(null, 0);
    resetGame();

    if (pendingSwitchMode) {
      const targetMode = pendingSwitchMode;
      setPendingSwitchMode(null);
      setMode(targetMode);
      setCustomShotClock(12);
      if (targetMode === "VS_BOT") {
        const { board: nextBoard, index: nextIdx } = getBoardForMode(queueMode ?? pickRandomArenaMode(), boardIndex, botDifficulty);
        const opp = getRandomOpponent(botDifficulty, pendingOpponent.name);
        setBoardIndex(nextIdx);
        setPendingBoardIndex(nextIdx);
        setPendingOpponent(opp);
        setBoard(nextBoard);
        resetGame(nextBoard);
      } else if (targetMode === "DAILY_SOLO") {
        const { board: dailyBoard, index: dailyIdx } = getDailyBoardConfig(activeDailyKey ?? undefined);
        setBoardIndex(dailyIdx);
        resetGame(dailyBoard);
      }
    } else {
      setCurrentView("HOME");
    }
  };

  const handleUpdateProfile = (updated: Partial<UserProfile>) => {
    setProfile(p => {
      const nextName = (updated.guestName ?? updated.username)?.trim().slice(0, 24);
      return {
        ...p,
        ...updated,
        ...(nextName ? { guestName: nextName, username: nextName } : {}),
        playerTag: p.playerTag || updated.playerTag,
      };
    });
    if (process.env.NEXT_PUBLIC_HAS_ONLINE === "1" && identityPlayer) {
      if (updated.avatarId !== undefined || updated.favoriteDirector !== undefined) {
        void updateIdentityProfile({
          ...(updated.avatarId !== undefined ? { avatarId: updated.avatarId } : {}),
          ...(updated.favoriteDirector !== undefined ? { favoriteDirector: updated.favoriteDirector || null } : {}),
        })
          .then((res) => {
            if (res.ok && res.player) syncIdentityToProfile(res.player);
          })
          .catch(() => {});
      }
    }
  };

  // iOS çevrimiçi kapısı: bakım, zorunlu güncelleme ve ilk girişte kullanım koşulları. Web'de koşulsuz geçer.
  const [entryGate, setEntryGate] = useState<{ gate: Exclude<GateResult, { kind: "ok" }>; proceed: () => void } | null>(null);
  const requestOnline = useCallback((go: () => void) => {
    if (process.env.NEXT_PUBLIC_APP_TARGET === "ios-online") {
      void loadBootstrap().then((bootstrap) => {
        const gate = evaluateGate({ gated: true, appVersion: APP_VERSION, bootstrap, store: window.localStorage });
        if (gate.kind === "ok") go();
        else setEntryGate({ gate, proceed: go });
      });
      return;
    }
    go();
  }, []);
  useEffect(() => {
    if (process.env.NEXT_PUBLIC_APP_TARGET === "ios-online") void loadBootstrap();
  }, []);
  // iOS davet bağlantısı (Universal Link): kapı (koşullar, bakım, güncelleme) geçilince o odaya katıl.
  // Devam eden yerel maçı bölmez; çevrimiçi ekrandaysa ekran yeni koda göre yeniden kurulur.
  const currentViewRef = useRef(currentView);
  currentViewRef.current = currentView;
  const [inviteNonce, setInviteNonce] = useState(0);
  useEffect(() => {
    if (process.env.NEXT_PUBLIC_APP_TARGET !== "ios-online") return;
    return subscribeInviteLinks((code) => {
      if (currentViewRef.current === "GAME" || onlineMatchActiveRef.current) return;
      requestOnline(() => {
        setOnlineIntent(undefined);
        setInviteRoom(code);
        setInviteNonce((n) => n + 1);
        setCurrentView("ONLINE");
      });
    });
  }, [requestOnline]);

  const handleToggleMute = () => {
    const isMuted = audio.toggleMute();
    setMuted(isMuted);
  };

  const resolvePickerMode = (categoryOrMode: string): "CLASSIC" | "REVERSE_CAST" | "CINE_CONCEPT" | "SINEFIL" =>
    categoryOrMode === "REVERSE_CAST" || categoryOrMode === "CINE_CONCEPT" || categoryOrMode === "SINEFIL"
      ? categoryOrMode
      : "CLASSIC";

  // Ana ekrandan düello: önce rakip seçilir (zorluk burada belirlenir)
  const handleStartFromHome = (
    categoryOrMode: string,
    _diff: "EASY" | "NORMAL" | "HARD",
    pool: ContentPoolType = "FILM"
  ) => {
    audio.playSelect();
    setContentPool(pool);
    setPickerTarget({ kind: "MODE", mode: resolvePickerMode(categoryOrMode) });
  };

  const handleDirectStartMode = (
    modeType: "CLASSIC" | "REVERSE_CAST" | "CINE_CONCEPT" | "SINEFIL"
  ) => {
    audio.playSelect();
    setPickerTarget({ kind: "MODE", mode: modeType });
  };

  const launchBotDuelDirect = useCallback(
    (
      modeType: "CLASSIC" | "REVERSE_CAST" | "CINE_CONCEPT" | "SINEFIL",
      bot: BotOpponentProfile
    ) => {
      activeFeaturedBoardIndexRef.current = null;
      activeDeckRef.current = null;
      const uiDiff: "EASY" | "NORMAL" | "HARD" = bot.difficulty === "MEDIUM" ? "NORMAL" : bot.difficulty;
      setQueueDifficulty(uiDiff);
      setBotDifficulty(bot.difficulty);
      const result = getBoardForMode(modeType, boardIndex, bot.difficulty);
      setPendingBoardIndex(result.index);
      setPendingOpponent(bot);
      setBoardIndex(result.index);
      setBoard(result.board);
      showTransientHint(null, 0);
      resetGame(result.board);
      setMode("VS_BOT");
      setCustomShotClock(12);
      setShowMatchmakingQueue(false);
      if (process.env.NEXT_PUBLIC_APP_TARGET === "web") {
        setShowMatchFound(true);
      } else {
        setShowMatchFound(false);
        setIsGameIntroActive(true);
        setCurrentView("GAME");
      }
    },
    [boardIndex, resetGame, setBoard, showTransientHint]
  );

  const handlePickOpponent = (bot: BotOpponentProfile) => {
    const target = pickerTarget;
    setPickerTarget(null);
    if (!target) return;
    chosenBotRef.current = bot;
    const uiDiff: "EASY" | "NORMAL" | "HARD" =
      bot.difficulty === "MEDIUM" ? "NORMAL" : bot.difficulty;
    setBotDifficulty(bot.difficulty);

    if (target.kind === "MODE") {
      // Offline bot maçında sahte "Seans Hazırlanıyor" kuyruğu açılmaz; doğrudan rakiple maça girilir
      launchBotDuelDirect(target.mode === "RANDOM" ? pickRandomArenaMode() : target.mode, bot);
      return;
    }

    if (target.kind === "DECK") {
      // Seçki: her maçta yeni tohumla taze 3×3; eşleşme kuyruğu atlanır
      activeFeaturedBoardIndexRef.current = null;
      activeDeckRef.current = target.deckId;
      const deckDef = DECK_BY_ID.get(target.deckId);
      if (deckDef) setQueueMode(deckDef.mode);
      const deckBoard = generateDeckBoard(target.deckId, randomSeed());
      setBoardIndex(0);
      setBoard(deckBoard);
      showTransientHint(null, 0);
      resetGame(deckBoard);
      setMode("VS_BOT");
      setCustomShotClock(12);
      setPendingBoardIndex(0);
      setPendingOpponent(bot);
      chosenBotRef.current = null;
      if (process.env.NEXT_PUBLIC_APP_TARGET === "web") {
        setShowMatchFound(true);
      } else {
        setShowMatchFound(false);
        setIsGameIntroActive(true);
        setCurrentView("GAME");
      }
      return;
    }

    // Öne çıkan tahta: eşleşme kuyruğu atlanır
    activeDeckRef.current = null;
    activeFeaturedBoardIndexRef.current = target.boardIndex;
    const presetBoard = PRESET_BOARDS[target.boardIndex];
    if (presetBoard?.boardMode) {
      setQueueMode(presetBoard.boardMode);
    }
    const randomized = createRandomizedBoard(presetBoard);
    setBoardIndex(target.boardIndex);
    setBoard(randomized);
    showTransientHint(null, 0);
    resetGame(randomized);
    setMode("VS_BOT");
    setCustomShotClock(12);
    setPendingBoardIndex(target.boardIndex);
    setPendingOpponent(bot);
    chosenBotRef.current = null;
    if (process.env.NEXT_PUBLIC_APP_TARGET === "web") {
      setShowMatchFound(true);
    } else {
      setShowMatchFound(false);
      setIsGameIntroActive(true);
      setCurrentView("GAME");
    }
  };

  const handleOpenDailyFromHome = (edition?: number) => {
    audio.playSelect();
    activeDeckRef.current = null;
    // Bugün, /daily/N veya arşivden geçmiş bir günlük tahta
    const todayKey = getGlobalDailyDateKey();
    const key = typeof edition === "number" && edition >= 1 && edition <= currentEdition() ? editionToDateKey(edition) : todayKey;
    setDailyAnchorTodayKey(todayKey);
    setActiveDailyKey(key);
    activeDailyDateKeyRef.current = key;
    let played: StoredDailyResult | null = null;
    try {
      played = loadDailyResult(localStorage, key);
    } catch {
      // Depolama yoksa bugünün kadrajı oynanmamış sayılır
    }
    if (played) {
      setSavedDaily(played);
      setShowDailyShare(true);
      return;
    }
    let unfinished: (CellAnswer | null)[] | null = null;
    try {
      unfinished = loadDailyProgress(localStorage, key);
    } catch {
      // ignore
    }
    if (unfinished) {
      concludeDailyEarly(unfinished, key);
      return;
    }
    setMode("DAILY_SOLO");
    const { board: dailyBoard, index: dailyIdx } = getDailyBoardConfig(key);
    setBoardIndex(dailyIdx);
    setBoard(dailyBoard);
    resetGame(dailyBoard);
    setIsGameIntroActive(true);
    setCurrentView("GAME");
  };

  const executeMatchSetup = (
    modeType: "CLASSIC" | "REVERSE_CAST" | "CINE_CONCEPT" | "SINEFIL",
    diff: "EASY" | "NORMAL" | "HARD"
  ) => {
    const difficultyMap: Record<"EASY" | "NORMAL" | "HARD", BotDifficulty> = {
      EASY: "EASY",
      NORMAL: "MEDIUM",
      HARD: "HARD",
    };
    const targetDiff = difficultyMap[diff];
    setBotDifficulty(targetDiff);
    activeDeckRef.current = null;

    const result = getBoardForMode(modeType, boardIndex, targetDiff);
    const targetIdx = result.index;
    const nextBoard = result.board;
    // Seçilen bot burada sıfırlanmaz: kuyruk modalı dev (StrictMode) ortamında onMatchFound'u iki kez
    // çağırabilir ve ikinci çağrı rastgele bota düşerdi. Bir sonraki seçim ref'i zaten üzerine yazar.
    const opp = chosenBotRef.current ?? getRandomOpponent(targetDiff, pendingOpponent.name);

    setPendingBoardIndex(targetIdx);
    setPendingOpponent(opp);
    setBoardIndex(targetIdx);
    setBoard(nextBoard);
    resetGame(nextBoard);
    setMode("VS_BOT");
    setCustomShotClock(12);

    setShowMatchmakingQueue(false);
    setShowMatchFound(true);
  };

  const handleQueueMatchFound = () => {
    executeMatchSetup(queueMode ?? pickRandomArenaMode(), queueDifficulty);
  };

  const handleQueuePlayWithAiImmediately = () => {
    executeMatchSetup(queueMode ?? pickRandomArenaMode(), queueDifficulty);
  };

  const handleMatchFoundCountdownComplete = () => {
    setShowMatchFound(false);
    setIsGameIntroActive(true);
    setCurrentView("GAME");
  };

  // Günlük bitince 400ms nefes payından sonra sonucu kaydet ve paylaşım kartını aç
  useEffect(() => {
    if (mode === "DAILY_SOLO" && winner !== null) {
      if (winner !== "DRAW") {
        try {
          saveDailyResult(localStorage, activeDailyDateKeyRef.current ?? activeDailyKey ?? dailyAnchorTodayKey ?? getGlobalDailyDateKey(), winner, cells);
          clearDailyProgress(localStorage);
        } catch {
          // ignore
        }
      }
      const t = setTimeout(() => setDailyDelayReady(true), 400);
      return () => clearTimeout(t);
    }
    setDailyDelayReady(false);
    setIsDailyReviewing(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, winner, cells]);

  // Günlük yarıda bitirilir (terk ya da uygulama kapanıp açılınca): kayıtlı kareler sonuç sayılır, tahta yeniden oynanamaz
  const concludeDailyEarly = (finalCells: (CellAnswer | null)[], forKey?: string) => {
    const anchorToday = dailyAnchorTodayKey ?? getGlobalDailyDateKey();
    const key = forKey ?? activeDailyDateKeyRef.current ?? activeDailyKey ?? anchorToday;
    const r = finishDailyEarly(finalCells);
    try {
      saveDailyResult(localStorage, key, r.winner, finalCells);
      clearDailyProgress(localStorage);
    } catch {
      // ignore
    }
    if (key === anchorToday) setProfile(prev => applyDailyResultToProfile(prev, r.winner, finalCells, key));
    setSavedDaily({ dateKey: key, winner: r.winner, cells: [...finalCells] });
    setShowDailyShare(true);
  };

  // Günlük açıkken ilerleme kaydedilir: başlamak hakkı tüketir, kapanma/yenileme ikinci şans vermez
  useEffect(() => {
    // Giriş animasyonu sırasında hak tüketilmez; oyun canlı olunca başlar
    if (mode !== "DAILY_SOLO" || currentView !== "GAME" || winner !== null || isGameIntroActive) return;
    try {
      saveDailyProgress(localStorage, activeDailyDateKeyRef.current ?? activeDailyKey ?? dailyAnchorTodayKey ?? getGlobalDailyDateKey(), cells);
    } catch {
      // ignore
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, currentView, winner, cells, isGameIntroActive]);

  // Sonuç penceresi kapanınca: biten günlük maçtan Gişe'ye dön (aksi halde pencere açık kalırdı)
  const handleCloseDailyShare = () => {
    setShowDailyShare(false);
    setDailyDelayReady(false);
    setIsDailyReviewing(false);
    setSavedDaily(null);
    const wasArchive = isArchiveDaily;
    if (mode === "DAILY_SOLO" && winner !== null) {
      audio.stopAll();
      resetGame();
      setCurrentView(wasArchive ? "ARCHIVE" : "HOME");
    }
    setActiveDailyKey(null);
    setDailyAnchorTodayKey(null);
    activeDailyDateKeyRef.current = null;
  };

  // Ortak Modallar Props
  const isFinishedDailyLive = mode === "DAILY_SOLO" && winner !== null;
  const effectiveDailyShareOpen = showDailyShare || (isFinishedDailyLive && dailyDelayReady && !isDailyReviewing);
  const globalModalsProps = {
    showMatchmakingQueue,
    showMatchFound,
    showDailyShare: effectiveDailyShareOpen,
    dailyReviewable: isFinishedDailyLive && !savedDaily,
    onReviewDailyKadraj: () => setIsDailyReviewing(true),
    showProfile,
    profileInitialTab,
    showHelp,
    profile,
    queueMode: queueMode ?? (board.boardMode || "CLASSIC"),
    queueDifficulty,
    botRecords,
    showOpponentPicker: pickerTarget !== null,
    onPickOpponent: handlePickOpponent,
    onCloseOpponentPicker: () => setPickerTarget(null),
    contentPool,
    pendingOpponent,
    board,
    cells,
    totalArcadeScore,
    mode,
    winner,
    muted,
    onCloseMatchmakingQueue: () => setShowMatchmakingQueue(false),
    onQueueMatchFound: handleQueueMatchFound,
    onQueuePlayWithAiImmediately: handleQueuePlayWithAiImmediately,
    onMatchFoundCountdownComplete: handleMatchFoundCountdownComplete,
    dailyCells: savedDaily ? savedDaily.cells : cells,
    dailyWinner: savedDaily ? savedDaily.winner : winner,
    dailyEdition: isArchiveDaily && activeDailyKey
      ? Math.max(1, currentEdition() - Math.round((Date.parse(`${getGlobalDailyDateKey()}T00:00:00Z`) - Date.parse(`${activeDailyKey}T00:00:00Z`)) / 86_400_000))
      : undefined,
    onCloseDailyShare: handleCloseDailyShare,
    onOpenArchive: () => {
      handleCloseDailyShare();
      setCurrentView("ARCHIVE");
    },
    onCloseProfile: () => setShowProfile(false),
    onUpdateProfile: handleUpdateProfile,
    onToggleMute: handleToggleMute,
    onCloseHelp: () => setShowHelp(false),
    onOpenHelp: () => setShowHelp(true),
    showWebSettings,
    onCloseWebSettings: () => setShowWebSettings(false),
    showWebSalonLight,
    onOpenWebSalonLight: () => setShowWebSalonLight(true),
    onOpenAccountData: () => {
      setProfileInitialTab("CAREER");
      setCurrentView("PROFILE");
    },
    onCloseWebSalonLight: () => {
      setShowWebSalonLight(false);
      setShowWebSettings(true);
    },
  };

  // ── Web: URL ↔ ekran senkronu (derin bağlantı, geri/ileri, yenileme). iOS hedefinde ölü koddur, ayıklanır. ──
  const routeAppliedRef = useRef(false);
  const fromPopRef = useRef(false);
  const lastPathRef = useRef<string>("/");
  const onlineMatchActiveRef = useRef(false);
  const onlineRequestExitRef = useRef<() => void>(() => {});
  const latestRef = useRef({
    currentView,
    exitGame: () => {},
    openDaily: (_ed?: number) => {},
  });
  latestRef.current = {
    currentView,
    exitGame: handleRequestExitGame,
    openDaily: handleOpenDailyFromHome,
  };

  // 1) İlk yüklemede yolu uygula (profil okunduktan sonra)
  useEffect(() => {
    if (process.env.NEXT_PUBLIC_APP_TARGET !== "web" || routeAppliedRef.current) return;
    if (!profileHydrated || !durableStoreReady) return;
    routeAppliedRef.current = true;
    const actualPath = window.location.pathname;
    lastPathRef.current = actualPath;
    if (actualPath.startsWith("/room/")) {
      const roomRoute = parseRoute(actualPath);
      setInviteRoom(roomRoute?.name === "ROOM" && roomRoute.code ? roomRoute.code : "__INVALID__");
      setCurrentView("ONLINE");
      return;
    }
    const route = parseRoute(actualPath) ?? (initialPath ? parseRoute(initialPath) : null);
    if (!route) {
      window.history.replaceState(null, "", "/");
      return;
    }
    const m = routeToMode(route);
    if (m) setQueueMode(m);
    else if (route.name === "BOARDS") setCurrentView("GAME_SELECT");
    else if (route.name === "PROFILE") {
      setProfileInitialTab("CAREER");
      setCurrentView("PROFILE");
    } else if (route.name === "DAILY") {
      // /daily/N: geçmiş ya da bugünün numarası oynanır; gelecek numara arşive düşer
      if (!route.edition || route.edition <= currentEdition()) handleOpenDailyFromHome(route.edition);
      else {
        window.history.replaceState(null, "", "/archive");
        setCurrentView("ARCHIVE");
      }
    } else if (route.name === "ROOM") {
      const code = route.code ?? parseRoute(actualPath)?.code;
      if (code) setInviteRoom(code);
      setCurrentView("ONLINE");
    } else if (route.name === "ARCHIVE") setCurrentView("ARCHIVE");
    else if (route.name === "STATS") setCurrentView("STATS");
    else if (route.name === "HOME" && activeMatch.get()) {
      setOnlineIntent(undefined);
      setCurrentView("ONLINE");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profileHydrated, durableStoreReady, initialPath]);

  // 2) Ekran değişince adresi güncelle
  useEffect(() => {
    if (process.env.NEXT_PUBLIC_APP_TARGET !== "web" || !routeAppliedRef.current) return;
    const cur = window.location.pathname;
    const modePaths = ["/", "/classic", "/reverse", "/concept"];
    let next: string;
    if (currentView === "GAME_SELECT") next = "/boards";
    else if (currentView === "PROFILE") next = "/profile";
    else if (currentView === "ARCHIVE") next = "/archive";
    else if (currentView === "STATS") next = "/stats";
    else if (currentView === "ONLINE") {
      next = cur.startsWith("/room")
        ? cur
        : inviteRoom && inviteRoom !== "__INVALID__"
        ? `/room/${inviteRoom}`
        : "/room";
    } else if (currentView === "GAME") {
      next = mode === "DAILY_SOLO"
        ? isArchiveDaily && activeDailyKey
          ? `/daily/${currentEdition() - Math.round((Date.parse(`${getGlobalDailyDateKey()}T00:00:00Z`) - Date.parse(`${activeDailyKey}T00:00:00Z`)) / 86_400_000)}`
          : "/daily"
        : modePaths.includes(cur) ? cur : queueMode ? routeToPath(modeToRoute(queueMode)) : "/";
    } else if (showDailyShare && cur.startsWith("/daily")) {
      next = cur;
    } else next = modePaths.includes(cur) ? cur : "/";
    if (next !== cur) {
      if (fromPopRef.current) window.history.replaceState(null, "", next);
      else window.history.pushState(null, "", next);
    }
    fromPopRef.current = false;
    lastPathRef.current = next;
    // Sekme başlığı uygulama içi geçişte de rotayla eşleşsin (arka plandaki "seni bekliyor" başlığına dokunma)
    const nextRoute = parseRoute(next);
    if (nextRoute && !document.hidden) document.title = getRouteMeta(nextRoute).title;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentView, mode, inviteRoom, showDailyShare]);

  // 3) Geri/ileri tuşu
  useEffect(() => {
    if (process.env.NEXT_PUBLIC_APP_TARGET !== "web") return;
    const onPop = () => {
      if (latestRef.current.currentView === "GAME") {
        // Maç sürerken geri tuşu: adresi geri koy, çıkış onayını sor
        window.history.pushState(null, "", lastPathRef.current);
        latestRef.current.exitGame();
        return;
      }
      if (latestRef.current.currentView === "ONLINE" && onlineMatchActiveRef.current) {
        window.history.pushState(null, "", lastPathRef.current);
        onlineRequestExitRef.current();
        return;
      }
      const actualPath = window.location.pathname;
      if (actualPath.startsWith("/room/")) {
        const roomRoute = parseRoute(actualPath);
        fromPopRef.current = true;
        setInviteRoom(roomRoute?.name === "ROOM" && roomRoute.code ? roomRoute.code : "__INVALID__");
        setCurrentView("ONLINE");
        return;
      }
      const route = parseRoute(actualPath) ?? { name: "HOME" as const };
      fromPopRef.current = true;
      const m = routeToMode(route);
      if (m) {
        setQueueMode(m);
        setCurrentView("HOME");
      } else if (route.name === "BOARDS") setCurrentView("GAME_SELECT");
      else if (route.name === "PROFILE") setCurrentView("PROFILE");
      else if (route.name === "ARCHIVE") setCurrentView("ARCHIVE");
      else if (route.name === "STATS") setCurrentView("STATS");
      else if (route.name === "DAILY") {
        if (!route.edition || route.edition <= currentEdition()) {
          latestRef.current.openDaily(route.edition);
        } else {
          setCurrentView("ARCHIVE");
        }
      } else if (route.name === "ROOM") {
        setInviteRoom(route.code);
        setCurrentView("ONLINE");
      } else {
        setShowDailyShare(false);
        setQueueMode(null);
        setCurrentView("HOME");
      }
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  const webEffects = (
    <>
      {process.env.NEXT_PUBLIC_APP_TARGET === "web" ? (
        <>
          <WebEffects en={locale === "en"} />
          {!showSplash && currentView !== "GAME" ? <IosLaunchModal en={locale === "en"} matchesPlayed={profile.totalMatches} /> : null}
        </>
      ) : null}
      {process.env.NEXT_PUBLIC_APP_TARGET === "ios-online" && entryGate ? (
        <OnlineEntryGate
          gate={entryGate.gate}
          isEn={locale === "en"}
          termsUrl="/terms"
          privacyUrl="/privacy"
          onAccept={() => {
            if (!acceptTerms(window.localStorage)) return;
            const { proceed } = entryGate;
            setEntryGate(null);
            proceed();
          }}
          onClose={() => setEntryGate(null)}
        />
      ) : null}
    </>
  );
  const renderDesktopNav = (active: WebNavSection) =>
    process.env.NEXT_PUBLIC_APP_TARGET === "web" ? (
      <WebTopNav
        active={active}
        onHome={() => setCurrentView("HOME")}
        onBoards={() => setCurrentView("GAME_SELECT")}
        onOnline={() => {
          setInviteRoom(undefined);
          setOnlineIntent(undefined);
          setCurrentView("ONLINE");
        }}
        onProfile={() => {
          setProfileInitialTab("CAREER");
          setCurrentView("PROFILE");
        }}
        profile={profile}
        displayHandle={process.env.NEXT_PUBLIC_APP_TARGET === "web" && identityPlayer ? `@${identityPlayer.handle}` : undefined}
        muted={muted}
        onToggleMute={handleToggleMute}
        onOpenHowToPlay={() => setShowHelp(true)}
        onOpenSettings={() => setShowWebSettings(true)}
        onOpenSalonLight={() => setShowWebSalonLight(true)}
      />
    ) : null;

  if (showSplash) {
    return (
      <>
        {webEffects}
        <div className="fixed inset-0 z-50 bg-canvas flex flex-col items-center justify-center select-none animate-in fade-in duration-300">
          <h1 className="font-serif text-3xl sm:text-4xl font-bold text-fg tracking-wider">
            {BRAND_NAME}
          </h1>
        </div>
      </>
    );
  }

  // 1. HOME SCREEN VIEW
  if (currentView === "HOME") {
    const homeInner = (
      <>
        {webEffects}
        <HomeScreen
          profile={profile}
          selectedMode={queueMode === "SINEFIL" ? "CINE_CONCEPT" : queueMode}
          activeOpponent={pendingOpponent}
          onSelectMode={(m) => {
            setQueueMode(m);
            if (process.env.NEXT_PUBLIC_APP_TARGET === "web" && routeAppliedRef.current) {
              const p = m ? routeToPath(modeToRoute(m)) : "/";
              window.history.replaceState(null, "", p);
              lastPathRef.current = p;
            }
          }}
          onStartGame={handleStartFromHome}
          onDirectStartMode={handleDirectStartMode}
          onInstantStartDuel={(m) => {
            audio.playSelect();
            launchBotDuelDirect(m, pendingOpponent);
          }}
          onOpenOpponentPicker={() => {
            audio.playSelect();
            setPickerTarget({ kind: "MODE", mode: queueMode ?? "RANDOM" });
          }}
          onOpenProfileModal={() => {
            audio.playSelect();
            setProfileInitialTab("CAREER");
            setCurrentView("PROFILE");
          }}
          onOpenDaily={handleOpenDailyFromHome}
          onOpenArchive={process.env.NEXT_PUBLIC_APP_TARGET === "web" ? () => setCurrentView("ARCHIVE") : undefined}
          onOpenOnline={process.env.NEXT_PUBLIC_HAS_ONLINE === "1" ? () => {
            audio.playSelect();
            requestOnline(() => {
              setInviteRoom(undefined);
              setOnlineIntent(undefined);
              setCurrentView("ONLINE");
            });
          } : undefined}
          onStartOnline={process.env.NEXT_PUBLIC_HAS_ONLINE === "1" ? (intent) => {
            audio.playSelect();
            requestOnline(() => {
              setInviteRoom(undefined);
              setOnlineIntent(intent);
              setOnlineMode(intent.kind === "quick" && intent.mode && intent.mode !== "RANDOM" ? intent.mode : "CLASSIC");
              setCurrentView("ONLINE");
            });
          } : undefined}
          onOpenGameModesHub={() => {
            audio.playSelect();
            setCurrentView("GAME_SELECT");
          }}
          onOpenDna={() => {
            audio.playSelect();
            setProfileInitialTab("DNA");
            setCurrentView("PROFILE");
          }}
          onOpenHowToPlay={() => {
            audio.playSelect();
            setShowHelp(true);
          }}
          onOpenGameSelect={() => {
            audio.playSelect();
            setCurrentView("GAME_SELECT");
          }}
          muted={muted}
          onToggleMute={handleToggleMute}
        />
        <GlobalModals {...globalModalsProps} />
      </>
    );

    const levelUp = process.env.NEXT_PUBLIC_HAS_ONLINE === "1" && identityPlayer
      ? <LevelUpHost playerId={identityPlayer.id} isEn={locale === "en"} resumeKey="HOME" />
      : null;
    const milestones = <MilestoneHost ready={profileHydrated} isEn={locale === "en"} stats={{ matches: profile.totalMatches, wins: profile.wins, streak: profileStreak(profile), combo: profile.highestCombo }} />;

    if (process.env.NEXT_PUBLIC_APP_TARGET === "web") {
      return (
        <div className="h-app overflow-y-auto overscroll-contain w-full bg-night flex flex-col items-center overflow-x-hidden tab-fade-in">
          {homeInner}
          {levelUp}
          {milestones}
        </div>
      );
    }

    return (
      <main className="w-full min-h-app bg-night flex flex-col items-center overflow-x-hidden tab-fade-in">
        {homeInner}
        {levelUp}
        {milestones}
      </main>
    );
  }

  // 2. GAME SELECT SCREEN VIEW
  if (currentView === "GAME_SELECT") {
    return (
      <div className={`relative ${process.env.NEXT_PUBLIC_APP_TARGET === "web" ? "h-app overflow-y-auto overscroll-contain" : "min-h-app"} bg-night flex flex-col items-center tab-fade-in`}>
        {webEffects}
        {renderDesktopNav("BOARDS")}
        <GameSelectScreen
          onBack={() => setCurrentView("HOME")}
          onStartMode={handleDirectStartMode}
          onOpenDaily={handleOpenDailyFromHome}
          onPlayDeck={(deckId) => {
            audio.playSelect();
            setPickerTarget({ kind: "DECK", deckId });
          }}
          onInviteDeck={process.env.NEXT_PUBLIC_HAS_ONLINE === "1" ? (deckId) => {
            audio.playSelect();
            const def = DECK_BY_ID.get(deckId);
            if (!def) return;
            requestOnline(() => {
              setInviteRoom(undefined);
              setOnlineIntent({ kind: "create", cfg: { mode: def.mode, lane: def.lane, clock: 12, deck: deckId }, pub: false });
              setCurrentView("ONLINE");
            });
          } : undefined}
          onOpenOnline={process.env.NEXT_PUBLIC_HAS_ONLINE === "1" ? () => {
            audio.playSelect();
            requestOnline(() => {
              setInviteRoom(undefined);
              setOnlineIntent(undefined);
              setCurrentView("ONLINE");
            });
          } : undefined}
          onOpenProfileModal={() => {
            audio.playSelect();
            setProfileInitialTab("CAREER");
            setCurrentView("PROFILE");
          }}
          onOpenHowToPlay={() => {
            audio.playSelect();
            setShowHelp(true);
          }}
        />
        <WebFooter compact className="w-full mt-auto shrink-0 max-lg:pb-20" />
        <GlobalModals {...globalModalsProps} />
      </div>
    );
  }

  // 5. GÜNLÜK ARŞİV ve İSTATİSTİK (Web + iOS ortak çevrimdışı modül)
  if (currentView === "ARCHIVE") {
    return (
      <>
        {webEffects}
        <ArchiveView
          onBack={() => setCurrentView("HOME")}
          onPlay={handleOpenDailyFromHome}
          desktopNav={renderDesktopNav("ARCHIVE")}
        />
        <GlobalModals {...globalModalsProps} />
      </>
    );
  }
  if (currentView === "STATS") {
    return (
      <>
        {webEffects}
        <StatsView
          profile={profile}
          onBack={() => setCurrentView("HOME")}
          onPlayDaily={() => handleOpenDailyFromHome()}
          desktopNav={renderDesktopNav("STATS")}
        />
        <GlobalModals {...globalModalsProps} />
      </>
    );
  }

  // 4. PROFILE (SİNEFİL KARTI) SCREEN VIEW
  if (currentView === "PROFILE") {
    return (
      <div className={`relative ${process.env.NEXT_PUBLIC_APP_TARGET === "web" ? "h-app overflow-y-auto overscroll-contain" : "min-h-app"} bg-canvas flex flex-col items-center tab-fade-in w-full`}>
        {webEffects}
        {renderDesktopNav("PROFILE")}
        <main className="w-full flex-[1_0_auto] flex flex-col items-center">
          <ProfileModal
            isPage={true}
            profile={profile}
            onUpdateProfile={handleUpdateProfile}
            onOpenArchive={() => setShowMatchHistory(true)}
            onOpenDailyArchive={() => setCurrentView("ARCHIVE")}
            onOpenWebStats={() => setCurrentView("STATS")}
            isMuted={muted}
            onToggleMute={handleToggleMute}
            initialTab={profileInitialTab}
            effectiveWinsOverride={process.env.NEXT_PUBLIC_HAS_ONLINE === "1" && identityPlayer ? effectiveWins(identityPlayer) : undefined}
            webIdentitySlot={
              process.env.NEXT_PUBLIC_HAS_ONLINE === "1" ? (
                <>
                {identityPlayer ? <SahnePanel isEn={locale === "en"} streak={profileStreak(profile)} avatarId={profile.avatarId} name={profile.guestName || profile.username} /> : <SahneGuestHint isEn={locale === "en"} />}
                <LeaderboardPanel isEn={locale === "en"} signedIn={identityPlayer?.accountTier === "verified"} visibility={identityPlayer?.profileVisibility} />
                <AccountClaimCard
                  isEn={locale === "en"}
                  player={identityPlayer}
                  localMatches={profile.totalMatches}
                  googleAuthEnabled={googleAuthEnabled}
                  emailOtpEnabled={emailOtpEnabled}
                  appleAuthEnabled={appleAuthEnabled}
                  onRefreshIdentity={() => {
                    void refreshIdentity();
                  }}
                  onPlayerLinked={(p, claimMode) => {
                    if (claimMode === "switched") {
                      setProfile((prev) => ({
                        ...prev,
                        username: p.handle,
                        guestName: p.handle,
                        playerTag: p.publicCode,
                        avatarId: p.avatarId || prev.avatarId,
                        favoriteDirector: p.favoriteDirector || prev.favoriteDirector,
                        totalMatches: p.careerMatches + p.legacyMatchesClaimed,
                        wins: p.careerWins + p.legacyWinsClaimed,
                        losses: Math.max(0, (p.careerMatches + p.legacyMatchesClaimed) - (p.careerWins + p.legacyWinsClaimed)),
                        dailyStreak: p.dailyStreak || 0,
                        lastStreakDateUtc: p.lastStreakDateUtc || undefined,
                        lastFiveMatches: [],
                      }));
                    } else {
                      syncIdentityToProfile(p);
                    }
                    setIdentityPlayer(p);
                  }}
                  onSignedOut={() => {
                    setIdentityPlayer(null);
                    setProfile((prev) => ({
                      ...prev,
                      username: prev.guestName || (locale === "en" ? "Cinephile" : "Sinefil"),
                    }));
                  }}
                  onAccountDeleted={wipeAllLocalData}
                />
                </>
              ) : undefined
            }
          />
        </main>
        <WebFooter compact className="w-full mt-auto shrink-0 max-lg:pb-20" />
        <BottomNav
          activeTab="PROFILE"
          onSelectTab={(tab) => {
            if (tab === "HOME") setCurrentView("HOME");
            else if (tab === "GAME_SELECT") setCurrentView("GAME_SELECT");
            else if (tab === "ONLINE" && process.env.NEXT_PUBLIC_HAS_ONLINE === "1") {
              requestOnline(() => {
                setInviteRoom(undefined);
                setOnlineIntent(undefined);
                setCurrentView("ONLINE");
              });
            }
          }}
        />
        <MatchHistoryModal
          isOpen={showMatchHistory}
          onClose={() => setShowMatchHistory(false)}
          profile={profile}
        />
        <GlobalModals {...globalModalsProps} showProfile={false} />
      </div>
    );
  }

  if (process.env.NEXT_PUBLIC_HAS_ONLINE === "1" && currentView === "ONLINE") {
    return (
      <>
        {webEffects}
        <OnlineGame
          key={inviteNonce}
          profile={profile}
          mode={onlineMode}
          initialRoom={inviteRoom}
          initialIntent={onlineIntent}
          muted={muted}
          onToggleMute={handleToggleMute}
          onMatchActiveChange={(active) => {
            onlineMatchActiveRef.current = active;
            setOnlineMatchActive(active);
          }}
          onRegisterRequestExit={(fn) => { onlineRequestExitRef.current = fn; }}
          desktopNav={renderDesktopNav("ONLINE")}
          identityPlayer={identityPlayer}
          onIdentityUpdated={syncIdentityToProfile}
          onRefreshIdentity={refreshIdentity}
          mobileBottomNav={
            <BottomNav
              activeTab="ONLINE"
              onSelectTab={(tab) => {
                if (tab === "HOME") setCurrentView("HOME");
                else if (tab === "GAME_SELECT") setCurrentView("GAME_SELECT");
                else if (tab === "PROFILE") {
                  setProfileInitialTab("CAREER");
                  setCurrentView("PROFILE");
                }
              }}
            />
          }
          onExit={() => {
            onlineMatchActiveRef.current = false;
            setOnlineMatchActive(false);
            setInviteRoom(undefined);
            setOnlineIntent(undefined);
            setCurrentView("HOME");
          }}
          onPlayBot={() => {
            onlineMatchActiveRef.current = false;
            setOnlineMatchActive(false);
            const rawMode = onlineIntent?.kind === "quick" && onlineIntent.mode ? onlineIntent.mode : onlineMode;
            const m = rawMode === "RANDOM" ? pickRandomArenaMode() : rawMode;
            const mediumBots = BOT_OPPONENTS.filter((b) => b.difficulty === "MEDIUM");
            const bot = mediumBots.length > 0
              ? mediumBots[Math.floor(Math.random() * mediumBots.length)]
              : pendingOpponent;
            setInviteRoom(undefined);
            setOnlineIntent(undefined);
            setCurrentView("HOME");
            launchBotDuelDirect(m, bot);
          }}
          onOpenProfile={() => setShowProfile(true)}
          onOpenHelp={() => setShowHelp(true)}
          onRename={(n) => { if (n.trim()) handleUpdateProfile({ username: n }); }}
        />
        <GlobalModals {...globalModalsProps} />
      </>
    );
  }

  // 3. GAMEPLAY SCREEN VIEW
  return (
    <>
      {webEffects}
      <GameView
        board={board}
        boardIndex={boardIndex}
        cells={cells}
        currentTurn={currentTurn}
        winner={winner}
        winningLine={winningLine}
        decidedByFotoFinish={decidedByFotoFinish}
        consecutiveMisses={consecutiveMisses}
        secondsRemaining={secondsRemaining}
        customShotClock={customShotClock}
        isBotThinking={isBotThinking}
        botStatusMessage={botStatusMessage}
        scoreX={scoreX}
        scoreO={scoreO}
        comboStreak={comboStreak}
        lastEarnedPoints={lastEarnedPoints}
        totalArcadeScore={totalArcadeScore}
        mode={mode}
        botDifficulty={botDifficulty}
        profile={profile}
        muted={muted}
        hintMessage={hintMessage}
        activeCellIndex={activeCellIndex}
        movieSearchError={movieSearchError}
        usedMovieIds={usedMovieIds}
        contentPool={contentPool}
        isGoldenReelActive={isGoldenReelActive}
        goldenReelQuestion={goldenReelQuestion}
        showSurrenderConfirm={showSurrenderConfirm}
        pendingSwitchMode={pendingSwitchMode}
        pendingOpponent={pendingOpponent}
        pendingBoardIndex={pendingBoardIndex}
        isIntroActive={isGameIntroActive}
        onCompleteIntro={() => setIsGameIntroActive(false)}
        shakingCellIndex={shakingCellIndex}
        externalReviewMode={isDailyReviewing}
        onReturnToDailyShare={() => setIsDailyReviewing(false)}
        onToggleMute={handleToggleMute}
        onHeaderReset={handleHeaderReset}
        onRequestExitGame={handleRequestExitGame}
        onOpenProfile={() => {
          audio.playSelect();
          setShowProfile(true);
        }}
        onOpenHelp={() => {
          audio.playSelect();
          setShowHelp(true);
        }}
        onOpenDailyShare={() => {
          audio.playSelect();
          setShowDailyShare(true);
        }}
        onSwitchMode={handleSwitchMode}
        onSelectDifficulty={handleSelectDifficulty}
        onNextBoard={handleNextBoard}
        onCellSelect={handleCellSelect}
        onCloseSearchModal={() => {
          setMovieSearchError(null);
          setActiveCellIndex(null);
        }}
        onMovieChosen={handleMovieChosen}
        onActorChosen={handleActorChosen}
        onResolveGoldenReelAnswer={resolveGoldenReelAnswer}
        onResolveGoldenReelTimeout={resolveGoldenReelTimeout}
        onPlayAgain={() => {
          showTransientHint(null, 0);
          const featuredIdx = activeFeaturedBoardIndexRef.current;
          const deckId = activeDeckRef.current;
          const { board: nextBoard, index: nextIdx } =
            deckId
              ? { board: generateDeckBoard(deckId, randomSeed()), index: boardIndex }
              : featuredIdx !== null && PRESET_BOARDS[featuredIdx]
              ? { board: createRandomizedBoard(PRESET_BOARDS[featuredIdx]), index: featuredIdx }
              : getBoardForMode(queueMode ?? pickRandomArenaMode(), boardIndex, botDifficulty);
          const opp = pendingOpponent; // rövanş: aynı rakip, aranızdaki skor sürer
          setPendingBoardIndex(nextIdx);
          setPendingOpponent(opp);
          setBoardIndex(nextIdx);
          setBoard(nextBoard);
          resetGame(nextBoard);
          setIsGameIntroActive(true);
        }}
        onBackToHome={() => {
          audio.stopAll();
          audio.playSelect();
          activeFeaturedBoardIndexRef.current = null;
          activeDeckRef.current = null;
          showTransientHint(null, 0);
          setIsGameIntroActive(false);
          resetGame();
          setCurrentView("HOME");
        }}
        onCancelSurrender={() => {
          setPendingSwitchMode(null);
          setShowSurrenderConfirm(false);
        }}
        onConfirmSurrender={handleConfirmSurrender}
      />
      <GlobalModals {...globalModalsProps} />
    </>
  );
}

export default function CineXoxPage({ initialPath }: { initialPath?: string }) {
  return (
    <ErrorBoundary>
      <LanguageProvider>
        <CineXoxApp initialPath={initialPath} />
      </LanguageProvider>
    </ErrorBoundary>
  );
}

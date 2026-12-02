"use client";

import React, { useState, useEffect, useCallback, useRef, useMemo } from "react";
import { HomeScreen, GameSelectScreen, ErrorBoundary, GlobalModals } from "@/components";
import { startDurableStore } from "@/utils/durableStore";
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
import { hasSeenGuide } from "@/utils/guideStorage";
import { readBotRecords, recordBotResult, BotRecordBook } from "@/utils/botRecord";
import { getGlobalDailyDateKey } from "@/utils/dateUtils";
import { applyDailyResultToProfile } from "@/utils/dailyProfile";
import { parseStoredProfile, serializeProfile, isNewerSchema } from "@/utils/profileStore";
import { saveDailyResult, saveDailyProgress, loadDailyProgress, clearDailyProgress, loadDailyResult, StoredDailyResult } from "@/utils/dailyResult";
import { BRAND_NAME } from "@/config/brand";
import { parseRoute, routeToPath, routeToMode, modeToRoute, currentEdition, editionToDateKey } from "@/lib/webRoutes";
import { ArchiveView } from "@/web/components/ArchiveView";
import { StatsView } from "@/web/components/StatsView";
import { useWebDialogs } from "@/web/useWebDialogs";
import { useTabPresence } from "@/web/useTabPresence";
import { OnlineGame } from "@/web/online/client/OnlineGame";
import { LanguageProvider, useTranslation } from "@/i18n";
import { resolveInitialLocale, LOCALE_STORAGE_KEY } from "@/i18n/LanguageContext";

const getDailyBoardConfig = (dateKey: string = getGlobalDailyDateKey()): { board: GameBoard; index: number } =>
  getDailyBoardForDate(dateKey);

function CineXoxApp({ initialPath }: { initialPath?: string }) {
  const { dict, locale } = useTranslation();
  const [currentView, setCurrentView] = useState<"HOME" | "GAME_SELECT" | "PROFILE" | "GAME" | "ARCHIVE" | "STATS" | "ONLINE">("HOME");
  // Web arşivi: oynanan günün anahtarı (null = bugün). Arşiv günleri seriyi etkilemez.
  const [activeDailyKey, setActiveDailyKey] = useState<string | null>(null);
  const isArchiveDaily = activeDailyKey !== null && activeDailyKey !== getGlobalDailyDateKey();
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
  // Bugünkü kadraj zaten oynandıysa: yeni maç yerine kayıtlı sonuç gösterilir (tek şans)
  const [savedDaily, setSavedDaily] = useState<StoredDailyResult | null>(null);
  const [showProfile, setShowProfile] = useState<boolean>(false);
  const [profileInitialTab, setProfileInitialTab] = useState<"CAREER" | "DNA">("CAREER");
  const [showHelp, setShowHelp] = useState<boolean>(false);
  const [onlineMode, setOnlineMode] = useState<"CLASSIC" | "CINE_CONCEPT">("CLASSIC");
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
  const [queueMode, setQueueMode] = useState<"CLASSIC" | "REVERSE_CAST" | "CINE_CONCEPT" | "SINEFIL">("CLASSIC");
  const [queueDifficulty, setQueueDifficulty] = useState<"EASY" | "NORMAL" | "HARD">("NORMAL");
  const [showSurrenderConfirm, setShowSurrenderConfirm] = useState<boolean>(false);
  const [pendingSwitchMode, setPendingSwitchMode] = useState<GameMode | null>(null);
  const [pendingBoardIndex, setPendingBoardIndex] = useState<number>(0);
  const [pendingOpponent, setPendingOpponent] = useState<BotOpponentProfile>(() => BOT_OPPONENTS[0]);
  const hasRecordedMatchRef = useRef<boolean>(false);

  // Rakip seçimi: seçilen bot, maç kurulana kadar referansta tutulur
  type PickerTarget =
    | { kind: "MODE"; mode: "CLASSIC" | "REVERSE_CAST" | "CINE_CONCEPT" | "SINEFIL" }
    | { kind: "BOARD"; boardIndex: number };
  const [pickerTarget, setPickerTarget] = useState<PickerTarget | null>(null);
  const chosenBotRef = useRef<BotOpponentProfile | null>(null);
  const [botRecords, setBotRecords] = useState<BotRecordBook>({});
  useEffect(() => {
    setBotRecords(readBotRecords());
  }, []);
  const botSkill = useMemo(() => getBotSkillForProfile(pendingOpponent), [pendingOpponent]);

  // Kullanıcı Profili
  const [profile, setProfile] = useState<UserProfile>({
    username: "Sinefil #3095",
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
      topGenre: "Bilim Kurgu (Sci-Fi)",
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

  // LocalStorage senkronizasyonu (Çevrimdışı ve Misafir Oyuncu Koruması)
  useEffect(() => {
    try {
      const savedProfile = localStorage.getItem("crosscut_player_profile");
      if (savedProfile) {
        // Bozuk ya da elle değiştirilmiş kayıt oyunu çökertmez; yalnızca doğrulanmış alanlar alınır
        const parsedProfile = parseStoredProfile(savedProfile);
        setProfile(prev => ({
          ...prev,
          ...parsedProfile,
        }));
      } else {
        // İlk açılış: herkes aynı "#3095" adıyla başlamasın; dil tercihine göre adlandırılır
        const suffix = 1000 + Math.floor(Math.random() * 9000);
        const initialLang = resolveInitialLocale(
          localStorage.getItem(LOCALE_STORAGE_KEY),
          typeof navigator !== "undefined"
            ? navigator.languages && navigator.languages.length > 0
              ? navigator.languages
              : navigator.language
            : null
        );
        const defaultHandle = initialLang === "en" ? `Cinephile #${suffix}` : `Sinefil #${suffix}`;
        setProfile(prev => ({ ...prev, username: defaultHandle }));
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
                typeof (item as { id?: unknown }).id === "string"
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
    document.documentElement.dataset.view = currentView;
  }, [currentView]);

  useEffect(() => {
    setClockCell(activeCellIndex);
  }, [activeCellIndex, setClockCell]);

  // Günlük'te oyun canlı olunca (giriş animasyonu bitince) maç başlamış sayılır: çıkış onay ister, hak tükenir
  const isDailyLive = mode === "DAILY_SOLO" && currentView === "GAME" && !isGameIntroActive;
  const isMatchInProgress = winner === null && (cells.some(c => c !== null) || isDailyLive);

  // İlk Gişe açılışında tek seferlik rehber kartı
  useEffect(() => {
    if (typeof window === "undefined") return;
    if (!hasSeenGuide()) {
      setShowHelp(true);
    }
  }, []);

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
    }

    // Günlük Kadraj: rakip yok, maç geçmişine "bot düellosu" yazılmaz; ödül ve seri tek yardımcıda
    if (mode === "DAILY_SOLO") {
      if (isArchiveDaily) return; // arşiv günü: seri ve ödül dokunulmaz
      const key = getGlobalDailyDateKey();
      setProfile(prev => applyDailyResultToProfile(prev, winner === "X" ? "X" : "O", cells, key));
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
    const { board: nextBoard, index: nextIdx } = getBoardForMode(queueMode, boardIndex, botDifficulty);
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
      const { board: nextBoard, index: nextIdx } = getBoardForMode(queueMode, boardIndex, botDifficulty);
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
    setProfile(prev => {
      const currentLast5 = prev.lastFiveMatches?.length ? prev.lastFiveMatches : [];
      const updatedLast5 = [...currentLast5, "L"].slice(-5) as ("W" | "L" | "D")[];
      return {
        ...prev,
        totalMatches: prev.totalMatches + 1,
        losses: prev.losses + 1,
        lastFiveMatches: updatedLast5,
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
        const { board: nextBoard, index: nextIdx } = getBoardForMode(queueMode, boardIndex, botDifficulty);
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
    setProfile(p => ({ ...p, ...updated }));
  };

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

  const handlePickOpponent = (bot: BotOpponentProfile) => {
    const target = pickerTarget;
    setPickerTarget(null);
    if (!target) return;
    chosenBotRef.current = bot;
    const uiDiff: "EASY" | "NORMAL" | "HARD" =
      bot.difficulty === "MEDIUM" ? "NORMAL" : bot.difficulty;
    setBotDifficulty(bot.difficulty);

    if (target.kind === "MODE") {
      activeFeaturedBoardIndexRef.current = null;
      setQueueMode(target.mode);
      setQueueDifficulty(uiDiff);
      setShowMatchmakingQueue(true);
      return;
    }

    // Öne çıkan tahta: eşleşme kuyruğu atlanır, doğrudan "Rakip bulundu"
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
    setShowMatchFound(true);
  };

  const handleOpenDailyFromHome = (edition?: number) => {
    audio.playSelect();
    // Web: /daily/N ya da arşivden geçmiş bir gün; bugün ya da geçersiz numara bugüne düşer
    const todayKey = getGlobalDailyDateKey();
    const key = (process.env.NEXT_PUBLIC_APP_TARGET === "web") && typeof edition === "number" && edition >= 1 && edition <= currentEdition() ? editionToDateKey(edition) : todayKey;
    setActiveDailyKey(key === todayKey ? null : key);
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
    executeMatchSetup(queueMode, queueDifficulty);
  };

  const handleQueuePlayWithAiImmediately = () => {
    executeMatchSetup(queueMode, queueDifficulty);
  };

  const handleMatchFoundCountdownComplete = () => {
    setShowMatchFound(false);
    setIsGameIntroActive(true);
    setCurrentView("GAME");
  };

  // Günlük bitince sonucu kaydet: yeniden açılışta ikinci şans verilmez
  useEffect(() => {
    if (mode === "DAILY_SOLO" && winner !== null && winner !== "DRAW") {
      try {
        saveDailyResult(localStorage, activeDailyKey ?? getGlobalDailyDateKey(), winner, cells);
        clearDailyProgress(localStorage);
      } catch {
        // ignore
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, winner, cells]);

  // Günlük yarıda bitirilir (terk ya da uygulama kapanıp açılınca): kayıtlı kareler sonuç sayılır, tahta yeniden oynanamaz
  const concludeDailyEarly = (finalCells: (CellAnswer | null)[], forKey?: string) => {
    const key = forKey ?? activeDailyKey ?? getGlobalDailyDateKey();
    const r = finishDailyEarly(finalCells);
    try {
      saveDailyResult(localStorage, key, r.winner, finalCells);
      clearDailyProgress(localStorage);
    } catch {
      // ignore
    }
    if (key === getGlobalDailyDateKey()) setProfile(prev => applyDailyResultToProfile(prev, r.winner, finalCells, key));
    setSavedDaily({ dateKey: key, winner: r.winner, cells: [...finalCells] });
    setShowDailyShare(true);
  };

  // Günlük açıkken ilerleme kaydedilir: başlamak hakkı tüketir, kapanma/yenileme ikinci şans vermez
  useEffect(() => {
    // Giriş animasyonu sırasında hak tüketilmez; oyun canlı olunca başlar
    if (mode !== "DAILY_SOLO" || currentView !== "GAME" || winner !== null || isGameIntroActive) return;
    try {
      saveDailyProgress(localStorage, activeDailyKey ?? getGlobalDailyDateKey(), cells);
    } catch {
      // ignore
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, currentView, winner, cells, isGameIntroActive]);

  // Sonuç penceresi kapanınca: biten günlük maçtan Gişe'ye dön (aksi halde pencere açık kalırdı)
  const handleCloseDailyShare = () => {
    setShowDailyShare(false);
    setSavedDaily(null);
    const wasArchive = activeDailyKey !== null;
    if (mode === "DAILY_SOLO" && winner !== null) {
      audio.stopAll();
      resetGame();
      setCurrentView((process.env.NEXT_PUBLIC_APP_TARGET === "web") && wasArchive ? "ARCHIVE" : "HOME");
    }
    setActiveDailyKey(null);
  };

  // Ortak Modallar Props
  const globalModalsProps = {
    showMatchmakingQueue,
    showMatchFound,
    showDailyShare,
    showProfile,
    profileInitialTab,
    showHelp,
    profile,
    queueMode,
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
    dailyEdition: activeDailyKey ? Math.max(1, currentEdition() - Math.round((Date.parse(`${getGlobalDailyDateKey()}T00:00:00Z`) - Date.parse(`${activeDailyKey}T00:00:00Z`)) / 86_400_000)) : undefined,
    onCloseDailyShare: handleCloseDailyShare,
    onCloseProfile: () => setShowProfile(false),
    onUpdateProfile: handleUpdateProfile,
    onToggleMute: handleToggleMute,
    onCloseHelp: () => setShowHelp(false),
  };

  // Tur 10B: 8. Açılış logo tek seferlik 300 ms fade-in, sonra Gişe
  useWebDialogs((process.env.NEXT_PUBLIC_APP_TARGET === "web"));
  useTabPresence((process.env.NEXT_PUBLIC_APP_TARGET === "web"), locale === "en");

  // ── Web: URL ↔ ekran senkronu (derin bağlantı, geri/ileri, yenileme). iOS hedefinde ölü koddur, ayıklanır. ──
  const routeAppliedRef = useRef(false);
  const fromPopRef = useRef(false);
  const lastPathRef = useRef<string>("/");
  const latestRef = useRef({ currentView, exitGame: () => {} });
  latestRef.current = { currentView, exitGame: handleRequestExitGame };

  // 1) İlk yüklemede yolu uygula (profil okunduktan sonra)
  useEffect(() => {
    if (!(process.env.NEXT_PUBLIC_APP_TARGET === "web") || routeAppliedRef.current) return;
    if (!profileHydrated || !durableStoreReady) return;
    routeAppliedRef.current = true;
    lastPathRef.current = window.location.pathname;
    const route = parseRoute(initialPath ?? window.location.pathname);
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
      // /room/[KOD]: davet bağlantısı, doğrudan odaya katıl; kodsuz /room online lobiyi açar
      // Statik sayfa kodsuz /room'dur (Vercel /room/:code adresini buraya yeniden yazar): kodu adres çubuğundan oku
      const code = route.code ?? parseRoute(window.location.pathname)?.code;
      if (code) setInviteRoom(code);
      setCurrentView("ONLINE");
    } else if (route.name === "ARCHIVE") setCurrentView("ARCHIVE");
    else if (route.name === "STATS") setCurrentView("STATS");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profileHydrated, durableStoreReady, initialPath]);

  // 2) Ekran değişince adresi güncelle
  useEffect(() => {
    if (!(process.env.NEXT_PUBLIC_APP_TARGET === "web") || !routeAppliedRef.current) return;
    const cur = window.location.pathname;
    const modePaths = ["/", "/classic", "/reverse", "/concept"];
    let next: string;
    if (currentView === "GAME_SELECT") next = "/boards";
    else if (currentView === "PROFILE") next = "/profile";
    else if (currentView === "ARCHIVE") next = "/archive";
    else if (currentView === "STATS") next = "/stats";
    else if (currentView === "GAME") {
      next = mode === "DAILY_SOLO"
        ? activeDailyKey
          ? `/daily/${currentEdition() - Math.round((Date.parse(`${getGlobalDailyDateKey()}T00:00:00Z`) - Date.parse(`${activeDailyKey}T00:00:00Z`)) / 86_400_000)}`
          : "/daily"
        : modePaths.includes(cur) ? cur : routeToPath(modeToRoute(queueMode));
    } else next = modePaths.includes(cur) ? cur : "/";
    if (next !== cur) {
      if (fromPopRef.current) window.history.replaceState(null, "", next);
      else window.history.pushState(null, "", next);
    }
    fromPopRef.current = false;
    lastPathRef.current = next;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentView, mode]);

  // 3) Geri/ileri tuşu
  useEffect(() => {
    if (!(process.env.NEXT_PUBLIC_APP_TARGET === "web")) return;
    const onPop = () => {
      if (latestRef.current.currentView === "GAME") {
        // Maç sürerken geri tuşu: adresi geri koy, çıkış onayını sor
        window.history.pushState(null, "", lastPathRef.current);
        latestRef.current.exitGame();
        return;
      }
      const route = parseRoute(window.location.pathname) ?? { name: "HOME" as const };
      fromPopRef.current = true;
      const m = routeToMode(route);
      if (m) {
        setQueueMode(m);
        setCurrentView("HOME");
      } else if (route.name === "BOARDS") setCurrentView("GAME_SELECT");
      else if (route.name === "PROFILE") setCurrentView("PROFILE");
      else if (route.name === "ARCHIVE") setCurrentView("ARCHIVE");
      else if (route.name === "STATS") setCurrentView("STATS");
      else setCurrentView("HOME");
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  if (showSplash) {
    return (
      <div className="fixed inset-0 z-50 bg-[#0B0D12] flex flex-col items-center justify-center select-none animate-in fade-in duration-300">
        <span className="text-[10px] font-mono font-bold tracking-[0.25em] text-[#D9A441] uppercase mb-1">
          35MM · 24 FPS
        </span>
        <h1 className="font-serif text-3xl sm:text-4xl font-bold text-[#E8E6E1] tracking-wider">
          {BRAND_NAME}
        </h1>
      </div>
    );
  }

  // 1. HOME SCREEN VIEW
  if (currentView === "HOME") {
    return (
      <main className="w-full min-h-app bg-night flex flex-col items-center overflow-x-hidden tab-fade-in">
        <HomeScreen
          profile={profile}
          selectedMode={queueMode === "SINEFIL" ? "CINE_CONCEPT" : queueMode}
          onSelectMode={(m) => {
            setQueueMode(m);
            if ((process.env.NEXT_PUBLIC_APP_TARGET === "web") && routeAppliedRef.current) {
              const p = routeToPath(modeToRoute(m));
              window.history.replaceState(null, "", p);
              lastPathRef.current = p;
            }
          }}
          onStartGame={handleStartFromHome}
          onDirectStartMode={handleDirectStartMode}
          onOpenProfileModal={() => {
            audio.playSelect();
            setProfileInitialTab("CAREER");
            setCurrentView("PROFILE");
          }}
          onOpenDaily={handleOpenDailyFromHome}
          onOpenArchive={() => setCurrentView("ARCHIVE")}
          onOpenStats={() => setCurrentView("STATS")}
          onPlayOnline={(process.env.NEXT_PUBLIC_APP_TARGET === "web") ? () => {
            audio.playSelect();
            setInviteRoom(undefined);
            setOnlineMode(queueMode === "CINE_CONCEPT" || queueMode === "SINEFIL" ? "CINE_CONCEPT" : "CLASSIC");
            setCurrentView("ONLINE");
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
      </main>
    );
  }

  // 2. GAME SELECT SCREEN VIEW
  if (currentView === "GAME_SELECT") {
    return (
      <main className={`${(process.env.NEXT_PUBLIC_APP_TARGET === "web") ? "h-app overflow-y-auto overscroll-contain" : "min-h-app"} bg-night flex flex-col items-center tab-fade-in`}>
        <GameSelectScreen
          onBack={() => setCurrentView("HOME")}
          onStartMode={handleDirectStartMode}
          onOpenDaily={handleOpenDailyFromHome}
          onSelectBoard={(boardIdx) => {
            audio.playSelect();
            setPickerTarget({ kind: "BOARD", boardIndex: boardIdx });
          }}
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
        <GlobalModals {...globalModalsProps} />
      </main>
    );
  }

  // 5. WEB: ARŞİV ve İSTATİSTİK (iOS paketinde ölü koddur)
  if ((process.env.NEXT_PUBLIC_APP_TARGET === "web") && currentView === "ARCHIVE") {
    return (
      <>
        <ArchiveView
          onBack={() => setCurrentView("HOME")}
          onGo={(to) => setCurrentView(to)}
          onPlay={handleOpenDailyFromHome}
        />
        <GlobalModals {...globalModalsProps} />
      </>
    );
  }
  if ((process.env.NEXT_PUBLIC_APP_TARGET === "web") && currentView === "STATS") {
    return (
      <>
        <StatsView profile={profile} onBack={() => setCurrentView("HOME")} onGo={(to) => setCurrentView(to)} />
        <GlobalModals {...globalModalsProps} />
      </>
    );
  }

  // 4. PROFILE (SİNEFİL KARTI) SCREEN VIEW
  if (currentView === "PROFILE") {
    return (
      <main className={`${(process.env.NEXT_PUBLIC_APP_TARGET === "web") ? "h-app overflow-y-auto overscroll-contain" : "min-h-app"} bg-[#0B0D12] flex flex-col items-center tab-fade-in`}>
        <ProfileModal
          isPage={true}
          profile={profile}
          onUpdateProfile={handleUpdateProfile}
          onOpenArchive={() => setShowMatchHistory(true)}
          isMuted={muted}
          onToggleMute={handleToggleMute}
          initialTab={profileInitialTab}
        />
        <BottomNav
          activeTab="PROFILE"
          onSelectTab={(tab) => {
            if (tab === "HOME") setCurrentView("HOME");
            else if (tab === "GAME_SELECT") setCurrentView("GAME_SELECT");
          }}
        />
        <MatchHistoryModal
          isOpen={showMatchHistory}
          onClose={() => setShowMatchHistory(false)}
          profile={profile}
        />
        <GlobalModals {...globalModalsProps} showProfile={false} />
      </main>
    );
  }

  if ((process.env.NEXT_PUBLIC_APP_TARGET === "web") && currentView === "ONLINE") {
    return (
      <>
        <OnlineGame
          profile={profile}
          mode={onlineMode}
          initialRoom={inviteRoom}
          muted={muted}
          onToggleMute={handleToggleMute}
          onExit={() => { setInviteRoom(undefined); setCurrentView("HOME"); }}
          onPlayBot={() => {
            setCurrentView("HOME");
            handleDirectStartMode(onlineMode);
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
      <GameView
        board={board}
        boardIndex={boardIndex}
        cells={cells}
        currentTurn={currentTurn}
        winner={winner}
        winningLine={winningLine}
        decidedByFotoFinish={decidedByFotoFinish}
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
          const { board: nextBoard, index: nextIdx } =
            featuredIdx !== null && PRESET_BOARDS[featuredIdx]
              ? { board: createRandomizedBoard(PRESET_BOARDS[featuredIdx]), index: featuredIdx }
              : getBoardForMode(queueMode, boardIndex, botDifficulty);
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

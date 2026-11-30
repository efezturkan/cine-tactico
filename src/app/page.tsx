"use client";

import React, { useState, useEffect, useCallback, useRef, useMemo } from "react";
import { HomeScreen, GameSelectScreen, ErrorBoundary, GlobalModals } from "@/components";
import { startDurableStore } from "@/utils/durableStore";
import { BottomNav } from "@/components/ui/BottomNav";
import { GameView, useGameSession } from "@/features/gameplay";
import { useRealtimeMatch, CustomRoomModal } from "@/features/multiplayer";
import { ProfileModal, MatchHistoryModal } from "@/features/profile";
import {
  createRealtimeRoom,
  joinRealtimeRoom,
  syncProfileToSupabase,
  finishRealtimeGame,
  archiveMatchSession,
  isSupabaseConfigured,
  ensureAnonymousSession,
} from "@/backend";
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
  CustomRoomSettings,
  GameBoard,
  ContentPoolType,
  PlayerSymbol,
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
import { LanguageProvider, useTranslation } from "@/i18n";
import { resolveInitialLocale, LOCALE_STORAGE_KEY } from "@/i18n/LanguageContext";

const getDailyBoardConfig = (): { board: GameBoard; index: number } =>
  getDailyBoardForDate(getGlobalDailyDateKey());

function CineXoxApp() {
  const { dict, locale } = useTranslation();
  const [currentView, setCurrentView] = useState<"HOME" | "GAME_SELECT" | "CUSTOM_ROOM" | "PROFILE" | "GAME">("HOME");
  const [showMatchHistory, setShowMatchHistory] = useState<boolean>(false);
  const [boardIndex, setBoardIndex] = useState<number>(0);
  const [mode, setMode] = useState<GameMode>("VS_BOT");
  const [contentPool, setContentPool] = useState<ContentPoolType>("FILM");
  const [customRoomCode, setCustomRoomCode] = useState<string | null>(null);
  const [isHost, setIsHost] = useState<boolean>(false);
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
      if (!prefersReduced && !sessionStorage.getItem("cinexox_splash_seen")) {
        // Bayrak, perde gösterilmeye karar verildiği anda yazılır: tek korumalı bölge.
        sessionStorage.setItem("cinexox_splash_seen", "1");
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
  const [showCustomLobby, setShowCustomLobby] = useState<boolean>(false);
  const [showQuests, setShowQuests] = useState<boolean>(false);
  const [showProfile, setShowProfile] = useState<boolean>(false);
  const [profileInitialTab, setProfileInitialTab] = useState<"CAREER" | "DNA">("CAREER");
  const [showHelp, setShowHelp] = useState<boolean>(false);
  const [showShop, setShowShop] = useState<boolean>(false);
  const [showMatchFound, setShowMatchFound] = useState<boolean>(false);
  const [showMatchmakingQueue, setShowMatchmakingQueue] = useState<boolean>(false);
  const [queueMode, setQueueMode] = useState<"CLASSIC" | "REVERSE_CAST" | "CINE_CONCEPT" | "SINEFIL">("CLASSIC");
  const [queueDifficulty, setQueueDifficulty] = useState<"EASY" | "NORMAL" | "HARD">("NORMAL");
  const [showLeaderboard, setShowLeaderboard] = useState<boolean>(false);
  const [showNotifications, setShowNotifications] = useState<boolean>(false);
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
    streakProtected: false,
    favoriteGenre: "Sci-Fi",
    favoriteDirector: "",
    favoriteMode: "Klasik 3x3",
    lastFiveMatches: [],
    reelsBalance: 350,
    diamondsBalance: 45,
    powerups: {
      freezeTime: 2,
      directorHint: 2,
      bombRetake: 1,
      doublePoints: 1,
    },
    unlockedAvatars: ["avatar_director", "avatar_actor"],
    isPro: false,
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

  const [claimedDaily, setClaimedDaily] = useState<boolean>(false);
  useEffect(() => {
    try {
      const todayDate = getGlobalDailyDateKey();
      setClaimedDaily(
        localStorage.getItem("cinexox_last_streak_date") === todayDate ||
          localStorage.getItem("cinexox_last_streak_utc") === todayDate
      );
    } catch {
      // Depolama yoksa bugünün serisi alınmamış sayılır
    }
  }, []);
  const [claimedQuestIds, setClaimedQuestIds] = useState<string[]>([]);
  // Kayıtlı profil okunmadan varsayılan profil diske yazılmaz (ilk render'da kayıtlı veriyi ezmesin)
  const [profileHydrated, setProfileHydrated] = useState<boolean>(false);

  // LocalStorage senkronizasyonu (Çevrimdışı ve Misafir Oyuncu Koruması)
  useEffect(() => {
    try {
      const savedProfile = localStorage.getItem("cinexox_player_profile");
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


      const savedHistory = localStorage.getItem("cinexox_match_history");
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
      if (!isNewerSchema(localStorage.getItem("cinexox_player_profile"))) {
        localStorage.setItem("cinexox_player_profile", serializeProfile(profile));
      }
    } catch {
      // ignore
    }
  }, [profile, profileHydrated, durableStoreReady]);

  // Otomatik anonim oyuncu kimliği başlatma / mevcut oturumu yükleme
  useEffect(() => {
    if (isSupabaseConfigured) {
      ensureAnonymousSession().then(state => {
        if (state.profile) {
          setProfile(prev => ({
            ...prev,
            username: state.profile?.username || prev.username,
            avatarId: state.profile?.avatar_id || prev.avatarId,
            wins: state.profile?.wins ?? prev.wins,
            losses: state.profile?.losses ?? prev.losses,
            draws: state.profile?.draws ?? prev.draws,
            reelsBalance: state.profile?.reels_balance ?? prev.reelsBalance,
          }));
        }
      });
    }
  }, []);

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
    scoreRarityO,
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

  // URL Davet Linki ile Odaya Katılım (?room=TRNY-XXXX) & İlk Gişe Açılış Rehberi
  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    if (params.get("view") === "game" || params.get("play") === "1") {
      setCurrentView("GAME");
    }
    const roomParam = params.get("room");
    if (roomParam && isSupabaseConfigured) {
      const clean = roomParam.trim().toUpperCase();
      joinRealtimeRoom(clean, profile).then(res => {
        if (res.success && res.room) {
          setIsHost(false);
          setCustomRoomCode(clean);
          setMode("ONLINE_ROOM");
          setBoard(res.room.board_data);
          resetGame(res.room.board_data);
          setCurrentView("GAME");
        }
      });
    } else {
      // Tur 10C: 1 & 3. Davet linkiyle gelmeyenlerde, ilk Gişe açılışında tek seferlik rehber kartı
      if (!hasSeenGuide()) {
        setShowHelp(true);
      }
    }
    // Bilinçli olarak yalnızca mount'ta çalışır: URL ?room daveti tek sefer işlenmeli.
    // profile/resetGame/setBoard eklenirse profil her değiştiğinde odaya yeniden katılım tetiklenir.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Supabase Gerçek Zamanlı Çok Oyunculu Senkronizasyonu
  const handleRemoteMove = useCallback(
    (cellIndex: number, movie: Movie, playerSymbol: PlayerSymbol) => {
      submitMove(cellIndex, movie, playerSymbol);
    },
    [submitMove]
  );

  const { broadcastMove } = useRealtimeMatch({
    roomCode: mode === "ONLINE_ROOM" ? customRoomCode : null,
    userProfile: profile,
    isHost,
    onRemoteMoveReceived: handleRemoteMove,
  });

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
      const key = getGlobalDailyDateKey();
      setProfile(prev => applyDailyResultToProfile(prev, winner === "X" ? "X" : "O", cells, key));
      return;
    }

    setProfile(prev => {
      const isWin = winner === "X";
      const outcome: "W" | "L" | "D" = isWin ? "W" : winner === "O" ? "L" : "D";
      const currentLast5 = prev.lastFiveMatches ?? [];
      const updatedLast5 = [...currentLast5, outcome].slice(-5) as ("W" | "L" | "D")[];

      const matchMode: MatchRecord["mode"] = board.boardMode || (mode === "ONLINE_ROOM" ? "ONLINE_ROOM" : "CLASSIC");
      // Etiket kayıt anındaki arayüz dilinden gelir (sabit Türkçe değil); mod adları ana ekranla aynı sözlükten
      const modeLabel = board.boardMode === "REVERSE_CAST"
        ? dict.home.modes.reverseTitle
        : board.boardMode === "CINE_CONCEPT"
        ? dict.home.modes.conceptTitle
        : mode === "ONLINE_ROOM"
        ? (locale === "en" ? "Live Online Duel" : "Canlı Çevrimiçi Düello")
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
        trophyDelta: isWin ? 25 : winner === "DRAW" ? 10 : 8,
        scoreRarity: scoreRarityX,
        totalArcadeScore: totalArcadeScore || (isWin ? 1850 : 920),
        board: { ...board },
        cells: [...cells],
      };

      const updatedHistory = [newRecord, ...(prev.matchHistory || [])].slice(0, 20);
      try {
        localStorage.setItem("cinexox_match_history", JSON.stringify(updatedHistory));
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

      if (isSupabaseConfigured) {
        syncProfileToSupabase(updated);
        archiveMatchSession({
          room_code: customRoomCode || undefined,
          outcome: winner === "X" ? "VICTORY_X" : winner === "O" ? "VICTORY_O" : "DRAW",
          game_mode: mode,
          board_id: board.id,
          board_title: board.title,
          moves_count: cells.filter((c) => c !== null).length,
          score_rarity_x: scoreRarityX,
          score_rarity_o: 0,
          total_arcade_score: totalArcadeScore,
          final_cells: cells,
        });
        if (mode === "ONLINE_ROOM" && customRoomCode) {
          finishRealtimeGame(customRoomCode, winner);
        }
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
    customRoomCode,
    comboStreak,
    dict.home.modes.classicTitle,
    dict.home.modes.conceptTitle,
    dict.home.modes.reverseTitle,
    locale,
  ]);

  // Eylemler & Etkileşimler
  const handleCellSelect = (index: number) => {
    // 1. Single Player (VS_BOT): Oyuncu X'tir, Bot O düşünürken hücre seçilemez
    if (mode === "VS_BOT" && currentTurn === "O") return;

    // 2. Multiplayer (ONLINE_ROOM): Host X'tir, Guest O'dur. Sıra oyuncuda değilse seçilemez
    if (mode === "ONLINE_ROOM") {
      const mySymbol: PlayerSymbol = isHost ? "X" : "O";
      if (currentTurn !== mySymbol) return;
    }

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
    if (mode === "ONLINE_ROOM") {
      const mySymbol: PlayerSymbol = isHost ? "X" : "O";
      if (currentTurn !== mySymbol) return;
    }
    const targetIdx = activeCellIndex;
    submittingCellRef.current = targetIdx;
    setActiveCellIndex(null);
    const result = submitMove(targetIdx, movie);
    submittingCellRef.current = null;
    if (result.success) {
      setMovieSearchError(null);
      showTransientHint(null, 0);
      if (mode === "ONLINE_ROOM" && customRoomCode) {
        broadcastMove(targetIdx, movie, currentTurn);
      }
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
    if (mode === "ONLINE_ROOM") {
      const mySymbol: PlayerSymbol = isHost ? "X" : "O";
      if (currentTurn !== mySymbol) return;
    }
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
      setIsHost(false);
      setCustomRoomCode(null);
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
      const { board: dailyBoard, index: dailyIdx } = getDailyBoardConfig();
      setBoardIndex(dailyIdx);
      resetGame(dailyBoard);
    } else if (targetMode === "ONLINE_ROOM") {
      setShowCustomLobby(true);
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
        const { board: dailyBoard, index: dailyIdx } = getDailyBoardConfig();
        setBoardIndex(dailyIdx);
        resetGame(dailyBoard);
      } else if (targetMode === "ONLINE_ROOM") {
        setShowCustomLobby(true);
      }
    } else {
      setIsHost(false);
      setCustomRoomCode(null);
      setCurrentView("HOME");
    }
  };

  const handleCreateCustomRoom = (settings: CustomRoomSettings, optionalBoard?: GameBoard) => {
    setIsHost(true);
    setCustomRoomCode(settings.roomCode);
    setCustomShotClock(settings.shotClockSeconds);
    setMode("ONLINE_ROOM");
    const activeBoard = optionalBoard || PRESET_BOARDS[boardIndex];
    setBoard(activeBoard);
    resetGame(activeBoard);

    if (isSupabaseConfigured) {
      createRealtimeRoom(settings.roomCode, profile, activeBoard, settings);
    }
    setShowCustomLobby(false);
    setCurrentView("GAME");
  };

  const handleJoinCustomRoom = (roomCode: string, settings: CustomRoomSettings, boardData: GameBoard) => {
    setIsHost(false);
    setCustomRoomCode(roomCode);
    setCustomShotClock(settings.shotClockSeconds);
    setMode("ONLINE_ROOM");
    setBoard(boardData);
    resetGame(boardData);
    setShowCustomLobby(false);
    setCurrentView("GAME");
  };

  const handleClaimDailyReward = (amount: number) => {
    const todayDate = getGlobalDailyDateKey();
    try {
      localStorage.setItem("cinexox_last_streak_date", todayDate);
      localStorage.setItem("cinexox_last_streak_utc", todayDate);
    } catch {
      // ignore
    }
    setProfile(p => ({
      ...p,
      reelsBalance: p.reelsBalance + amount,
      lastStreakDateUtc: todayDate,
    }));
    setClaimedDaily(true);
  };

  const handleClaimQuest = (qId: string, reels: number) => {
    audio.playPowerup();
    setClaimedQuestIds(p => [...p, qId]);
    setProfile(p => ({
      ...p,
      reelsBalance: p.reelsBalance + reels,
    }));
  };

  const handleBuyAvatar = (avatarId: string, costReels: number) => {
    setProfile(p => ({
      ...p,
      reelsBalance: Math.max(0, p.reelsBalance - costReels),
      avatarId,
      unlockedAvatars: [...(p.unlockedAvatars || ["avatar_director", "avatar_actor"]), avatarId],
    }));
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

  const handleOpenDailyFromHome = () => {
    audio.playSelect();
    let played: StoredDailyResult | null = null;
    try {
      played = loadDailyResult(localStorage, getGlobalDailyDateKey());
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
      unfinished = loadDailyProgress(localStorage, getGlobalDailyDateKey());
    } catch {
      // ignore
    }
    if (unfinished) {
      concludeDailyEarly(unfinished);
      return;
    }
    setMode("DAILY_SOLO");
    const { board: dailyBoard, index: dailyIdx } = getDailyBoardConfig();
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
        saveDailyResult(localStorage, getGlobalDailyDateKey(), winner, cells);
        clearDailyProgress(localStorage);
      } catch {
        // ignore
      }
    }
  }, [mode, winner, cells]);

  // Günlük yarıda bitirilir (terk ya da uygulama kapanıp açılınca): kayıtlı kareler sonuç sayılır, tahta yeniden oynanamaz
  const concludeDailyEarly = (finalCells: (CellAnswer | null)[]) => {
    const key = getGlobalDailyDateKey();
    const r = finishDailyEarly(finalCells);
    try {
      saveDailyResult(localStorage, key, r.winner, finalCells);
      clearDailyProgress(localStorage);
    } catch {
      // ignore
    }
    setProfile(prev => applyDailyResultToProfile(prev, r.winner, finalCells, key));
    setSavedDaily({ dateKey: key, winner: r.winner, cells: [...finalCells] });
    setShowDailyShare(true);
  };

  // Günlük açıkken ilerleme kaydedilir: başlamak hakkı tüketir, kapanma/yenileme ikinci şans vermez
  useEffect(() => {
    // Giriş animasyonu sırasında hak tüketilmez; oyun canlı olunca başlar
    if (mode !== "DAILY_SOLO" || currentView !== "GAME" || winner !== null || isGameIntroActive) return;
    try {
      saveDailyProgress(localStorage, getGlobalDailyDateKey(), cells);
    } catch {
      // ignore
    }
  }, [mode, currentView, winner, cells, isGameIntroActive]);

  // Sonuç penceresi kapanınca: biten günlük maçtan Gişe'ye dön (aksi halde pencere açık kalırdı)
  const handleCloseDailyShare = () => {
    setShowDailyShare(false);
    setSavedDaily(null);
    if (mode === "DAILY_SOLO" && winner !== null) {
      audio.stopAll();
      resetGame();
      setCurrentView("HOME");
    }
  };

  // Ortak Modallar Props
  const globalModalsProps = {
    showMatchmakingQueue,
    showMatchFound,
    showDailyShare,
    showCustomLobby,
    showQuests,
    showShop,
    showProfile,
    profileInitialTab,
    showHelp,
    showLeaderboard,
    showNotifications,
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
    claimedDaily,
    claimedQuestIds,
    onCloseMatchmakingQueue: () => setShowMatchmakingQueue(false),
    onQueueMatchFound: handleQueueMatchFound,
    onQueuePlayWithAiImmediately: handleQueuePlayWithAiImmediately,
    onMatchFoundCountdownComplete: handleMatchFoundCountdownComplete,
    dailyCells: savedDaily ? savedDaily.cells : cells,
    dailyWinner: savedDaily ? savedDaily.winner : winner,
    onCloseDailyShare: handleCloseDailyShare,
    onCloseCustomLobby: () => setShowCustomLobby(false),
    onCreateCustomRoom: handleCreateCustomRoom,
    onJoinCustomRoom: handleJoinCustomRoom,
    onCloseQuests: () => setShowQuests(false),
    onClaimDailyReward: handleClaimDailyReward,
    onClaimQuest: handleClaimQuest,
    onCloseShop: () => setShowShop(false),
    onSelectAvatar: (avatarId: string) => handleUpdateProfile({ avatarId }),
    onBuyAvatar: handleBuyAvatar,
    onCloseProfile: () => setShowProfile(false),
    onUpdateProfile: handleUpdateProfile,
    onToggleMute: handleToggleMute,
    onCloseHelp: () => setShowHelp(false),
    onCloseLeaderboard: () => setShowLeaderboard(false),
    onCloseNotifications: () => setShowNotifications(false),
  };

  // Tur 10B: 8. Açılış logo tek seferlik 300 ms fade-in, sonra Gişe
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
          onSelectMode={(m) => setQueueMode(m)}
          onStartGame={handleStartFromHome}
          onDirectStartMode={handleDirectStartMode}
          onOpenProfileModal={() => {
            audio.playSelect();
            setProfileInitialTab("CAREER");
            setCurrentView("PROFILE");
          }}
          onOpenCustomLobby={() => {
            audio.playSelect();
            setCurrentView("CUSTOM_ROOM");
          }}
          onOpenDaily={handleOpenDailyFromHome}
          onOpenLeaderboard={() => {
            audio.playSelect();
            setShowLeaderboard(true);
          }}
          onOpenShop={() => {
            audio.playSelect();
            setShowShop(true);
          }}
          onOpenQuests={() => {
            audio.playSelect();
            setShowQuests(true);
          }}
          onOpenGameModesHub={() => {
            audio.playSelect();
            setCurrentView("GAME_SELECT");
          }}
          onOpenDna={() => {
            audio.playSelect();
            setProfileInitialTab("DNA");
            setCurrentView("PROFILE");
          }}
          onOpenNotifications={() => {
            audio.playSelect();
            setShowNotifications(true);
          }}
          onOpenHelp={() => {
            audio.playSelect();
            setShowHelp(true);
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
      <main className="min-h-app bg-night flex flex-col items-center tab-fade-in">
        <GameSelectScreen
          onBack={() => setCurrentView("HOME")}
          onStartMode={handleDirectStartMode}
          onOpenDaily={handleOpenDailyFromHome}
          onSelectBoard={(boardIdx) => {
            audio.playSelect();
            setPickerTarget({ kind: "BOARD", boardIndex: boardIdx });
          }}
          onOpenCustomLobby={() => {
            audio.playSelect();
            setCurrentView("CUSTOM_ROOM");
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

  // 3. CUSTOM ROOM (ÖZEL GÖSTERİM) SCREEN VIEW
  if (currentView === "CUSTOM_ROOM") {
    return (
      <main className="min-h-app bg-[#0B0D12] flex flex-col items-center tab-fade-in">
        <CustomRoomModal
          isPage={true}
          onCreateRoom={handleCreateCustomRoom}
          onJoinRoom={handleJoinCustomRoom}
        />
        <BottomNav
          activeTab="CUSTOM_ROOM"
          onSelectTab={(tab) => {
            if (tab === "HOME") setCurrentView("HOME");
            else if (tab === "GAME_SELECT") setCurrentView("GAME_SELECT");
            else if (tab === "PROFILE") {
              setProfileInitialTab("CAREER");
              setCurrentView("PROFILE");
            }
          }}
        />
        <GlobalModals {...globalModalsProps} showCustomLobby={false} />
      </main>
    );
  }

  // 4. PROFILE (SİNEFİL KARTI) SCREEN VIEW
  if (currentView === "PROFILE") {
    return (
      <main className="min-h-app bg-[#0B0D12] flex flex-col items-center tab-fade-in">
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
            else if (tab === "CUSTOM_ROOM") setCurrentView("CUSTOM_ROOM");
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
        scoreRarityX={scoreRarityX}
        scoreRarityO={scoreRarityO}
        comboStreak={comboStreak}
        lastEarnedPoints={lastEarnedPoints}
        totalArcadeScore={totalArcadeScore}
        mode={mode}
        botDifficulty={botDifficulty}
        customRoomCode={customRoomCode}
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
        onOpenQuests={() => {
          audio.playSelect();
          setShowQuests(true);
        }}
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

export default function CineXoxPage() {
  return (
    <ErrorBoundary>
      <LanguageProvider>
        <CineXoxApp />
      </LanguageProvider>
    </ErrorBoundary>
  );
}

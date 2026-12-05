"use client";

import React, { useState, useEffect, useRef, useCallback, useMemo } from "react";
import {
  GameBoard,
  CellAnswer,
  PlayerSymbol,
  GameMode,
  BotDifficulty,
  ContentPoolType,
  Movie,
  getUsedActors,
} from "@/core";
import { UserProfile } from "@/types/profile";
import { BotOpponentProfile } from "@/data/boards";
import { XoxBoard } from "./XoxBoard";
import { MovieSearchModal } from "./MovieSearchModal";
import { ActorSearchModal } from "./ActorSearchModal";
import { GoldenReelModal } from "./GoldenReelModal";
import { PostGameAnalysisModal } from "./PostGameAnalysisModal";
import { ReviewAnswersSheet } from "./ReviewAnswersSheet";
import { ClapperCountdown, IntroPhase } from "./ClapperCountdown";
import { X, Film, ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { useTranslation } from "@/i18n";
import { CriterionInfoCard } from "@/web/components/CriterionInfoCard";
import type { Criterion } from "@/core";

export interface GameViewProps {
  board: GameBoard;
  boardIndex: number;
  cells: (CellAnswer | null)[];
  currentTurn: PlayerSymbol;
  winner: PlayerSymbol | "DRAW" | null;
  winningLine: [number, number, number] | null;
  decidedByFotoFinish?: boolean;
  /** Option A: art arda boş/hatalı tur sayısı (4+ olunca uyarı gösterilir) */
  consecutiveMisses?: number;
  /** Negatif değer = süresiz oda (sayaç ve çubuk gizlenir). */
  secondsRemaining: number;
  customShotClock: number;
  isBotThinking: boolean;
  botStatusMessage: string;
  scoreX: number;
  scoreO: number;
  comboStreak: number;
  lastEarnedPoints: number;
  totalArcadeScore: number;
  mode: GameMode;
  botDifficulty: BotDifficulty;
  profile: UserProfile;
  muted: boolean;
  hintMessage: string | null;
  activeCellIndex: number | null;
  movieSearchError: string | null;
  usedMovieIds: string[];
  contentPool: ContentPoolType;
  isSubmitting?: boolean;
  isGoldenReelActive: boolean;
  goldenReelQuestion: string;
  goldenReelSecondsOverride?: number;
  showSurrenderConfirm: boolean;
  pendingSwitchMode: GameMode | null;
  pendingOpponent: BotOpponentProfile;
  pendingBoardIndex: number;
  isIntroActive?: boolean;
  onCompleteIntro?: () => void;
  shakingCellIndex?: number | null;
  playAgainLabel?: string;
  externalReviewMode?: boolean;
  onReturnToDailyShare?: () => void;
  onlinePostMatchSlot?: React.ReactNode;

  onToggleMute: () => void;
  onHeaderReset: () => void;
  onRequestExitGame: () => void;
  onOpenProfile: () => void;
  onOpenHelp: () => void;
  onOpenDailyShare: () => void;
  onSwitchMode: (newMode: GameMode) => void;
  onSelectDifficulty: (diff: BotDifficulty) => void;
  onNextBoard: () => void;
  onCellSelect: (index: number) => void;
  onCloseSearchModal: () => void;
  onMovieChosen: (movie: Movie) => void;
  onActorChosen: (actor: string) => void;
  onResolveGoldenReelAnswer: (
    movie: Movie,
    playerSymbol: PlayerSymbol
  ) => { success: boolean; message?: string } | Promise<{ success: boolean; message?: string }>;
  onResolveGoldenReelTimeout: () => void;
  onPlayAgain: () => void;
  onBackToHome: () => void;
  onCancelSurrender: () => void;
  onConfirmSurrender: () => void;
}

// Tur 10C: Mod ipuçları oturum içi bellek koruması
const modeHintSeenMemory = { ters: false, konsept: false };

export function GameView(props: GameViewProps) {
  const { t, tBoardTitle, tBotName, locale, dict } = useTranslation();
  const isEn = locale === "en";

  const [showClapper, setShowClapper] = useState(props.isIntroActive ?? true);
  const [introPhase, setIntroPhase] = useState<IntroPhase>("3");
  const [delayedWinner, setDelayedWinner] = useState<PlayerSymbol | "DRAW" | null>(null);
  const [modeHint, setModeHint] = useState<string | null>(null);
  const [modeHintVisible, setModeHintVisible] = useState(false);
  const modeHintKeyRef = useRef<"ters" | "konsept" | null>(null);

  // Review Mode (Kadraj İnceleme) State
  const [isReviewMode, setIsReviewMode] = useState<boolean>(false);
  const [showPostGameModal, setShowPostGameModal] = useState<boolean>(true);
  const [selectedReviewCellIndex, setSelectedReviewCellIndex] = useState<number | null>(null);
  const [infoCrit, setInfoCrit] = useState<Criterion | null>(null);

  // Tur 10B + Seçenek A: "KESTİK!" 3'lü kare kilidi tamamlandıktan sonra sonuç kartı nefes payıyla gelir
  useEffect(() => {
    if (props.winner !== null) {
      const delayMs = props.winningLine ? 620 : 420;
      const timer = setTimeout(() => {
        setDelayedWinner(props.winner);
      }, delayMs);
      return () => clearTimeout(timer);
    } else {
      setDelayedWinner(null);
      setIsReviewMode(false);
      setShowPostGameModal(true);
      setSelectedReviewCellIndex(null);
    }
  }, [props.winner, props.winningLine]);

  useEffect(() => {
    if (props.externalReviewMode) {
      setIsReviewMode(true);
      setShowPostGameModal(false);
      setSelectedReviewCellIndex(null);
    } else if (props.mode === "DAILY_SOLO") {
      setIsReviewMode(false);
    }
  }, [props.externalReviewMode, props.mode]);

  const handleEnterReviewMode = () => {
    setIsReviewMode(true);
    setShowPostGameModal(false);
    setSelectedReviewCellIndex(null);
  };

  const { mode: gameModeProp, onReturnToDailyShare: returnToDailyShareProp } = props;
  const handleReturnToResult = useCallback(() => {
    if (gameModeProp === "DAILY_SOLO" && returnToDailyShareProp) {
      setIsReviewMode(false);
      setSelectedReviewCellIndex(null);
      returnToDailyShareProp();
      return;
    }
    setIsReviewMode(false);
    setShowPostGameModal(true);
    setSelectedReviewCellIndex(null);
  }, [gameModeProp, returnToDailyShareProp]);

  // Mod ipuçları (Ters Kadraj: crosscut_ipucu_ters, Sinefil Konsept: crosscut_ipucu_konsept).
  // İpucu klaket kapanınca durum satırında görünür; "görüldü" yalnızca gerçekten gösterilince yazılır
  // (klaket ekranı kapattığı için eskiden okunmadan görüldü oluyordu).
  useEffect(() => {
    const key = props.board.boardMode === "REVERSE_CAST" ? "ters" : props.board.boardMode === "CINE_CONCEPT" ? "konsept" : null;
    modeHintKeyRef.current = key;
    if (!key) {
      setModeHint(null);
      return;
    }
    let seen = modeHintSeenMemory[key];
    if (!seen && typeof window !== "undefined") {
      try {
        seen = localStorage.getItem(`crosscut_ipucu_${key}`) === "görüldü";
      } catch {
        /* depolama kapalı: yalnızca oturum belleği geçerli */
      }
    }
    setModeHint(seen ? null : key === "ters" ? dict.game.hintReverse : dict.game.hintConcept);
  }, [props.board.boardMode, dict.game.hintConcept, dict.game.hintReverse]);

  useEffect(() => {
    const key = modeHintKeyRef.current;
    if (showClapper || !modeHint || !key) return;
    modeHintSeenMemory[key] = true;
    try {
      localStorage.setItem(`crosscut_ipucu_${key}`, "görüldü");
    } catch {
      /* depolama kapalı */
    }
    setModeHintVisible(true);
    const timer = setTimeout(() => setModeHintVisible(false), 6000);
    return () => clearTimeout(timer);
  }, [showClapper, modeHint]);

  useEffect(() => {
    if (props.isIntroActive) {
      setShowClapper(true);
      setIntroPhase("3");
    }
  }, [props.isIntroActive]);

  const handleIntroImpact = () => {
    if (props.onCompleteIntro) {
      props.onCompleteIntro();
    }
  };

  const handleIntroComplete = () => {
    setShowClapper(false);
    setIntroPhase(null);
  };

  const {
    activeCellIndex,
    showSurrenderConfirm,
    isGoldenReelActive,
    onRequestExitGame,
    onCellSelect,
    cells: boardCells,
    winner: matchWinner,
    mode: gameMode,
    currentTurn: activeTurn,
  } = props;
  const isPostGameModalVisible = gameMode !== "DAILY_SOLO" && showPostGameModal && delayedWinner !== null;
  useEffect(() => {
    if (process.env.NEXT_PUBLIC_APP_TARGET !== "web") return;
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.isComposing) return;
      if (e.key === "Escape") {
        if (infoCrit) {
          e.preventDefault();
          setInfoCrit(null);
          return;
        }
        if (showClapper) return;
        if (activeCellIndex !== null || showSurrenderConfirm || isGoldenReelActive || isPostGameModalVisible) return;
        if (document.querySelector('[role="dialog"], [aria-modal="true"]')) return;
        e.preventDefault();
        if (isReviewMode) handleReturnToResult();
        else onRequestExitGame();
        return;
      }
      // 1-9 rakamları masaüstünde boş kareyi doğrudan açar
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key < "1" || e.key > "9") return;
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.tagName === "SELECT" || target.isContentEditable)) return;
      if (showClapper || infoCrit || isReviewMode || matchWinner !== null) return;
      if (activeCellIndex !== null || showSurrenderConfirm || isGoldenReelActive || isPostGameModalVisible) return;
      if (gameMode === "VS_BOT" && activeTurn === "O") return;
      if (document.querySelector('[role="dialog"], [aria-modal="true"]')) return;
      const idx = Number(e.key) - 1;
      if (!boardCells[idx]) {
        e.preventDefault();
        onCellSelect(idx);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [
    infoCrit,
    showClapper,
    activeCellIndex,
    showSurrenderConfirm,
    isGoldenReelActive,
    isPostGameModalVisible,
    isReviewMode,
    handleReturnToResult,
    onRequestExitGame,
    onCellSelect,
    boardCells,
    matchWinner,
    gameMode,
    activeTurn,
  ]);

  const isIntro = showClapper;
  const onCellSelectRef = useRef(onCellSelect);
  onCellSelectRef.current = onCellSelect;
  const boardCellsRef = useRef(boardCells);
  boardCellsRef.current = boardCells;
  const handleBoardCellClick = useCallback(
    (index: number) => {
      if (isIntro) return;
      if (isReviewMode) {
        // Review Mode: Dolu karelere dokunulamaz, yalnızca boş kareler seçilir
        if (!boardCellsRef.current[index]) {
          setSelectedReviewCellIndex(index);
        }
        return;
      }
      onCellSelectRef.current(index);
    },
    [isIntro, isReviewMode]
  );
  const handleOpenCriterionInfo = useCallback((c: Criterion) => {
    setInfoCrit(c);
  }, []);

  const isPlayerTurn = props.currentTurn === "X";
  const usedActors = useMemo(() => getUsedActors(props.cells), [props.cells]);

  // 2.5 Metin kısaltma: displayTitle (kısa ad)
  // Önce TAM başlık çevrilir, sonra ":" öncesi kısa ad alınır (çeviri tablosu tam başlıklarla anahtarlı;
  // eskiden kısa ad çevrilmeye çalışılıyor ve İngilizce arayüzde "Epik Bilim Kurgu" Türkçe kalıyordu)
  const MODE_PREFIXES = new Set([
    "klasik düello",
    "classic duel",
    "ters kadraj",
    "reverse frame",
    "sinefil konsept",
    "cinephile concept",
  ]);
  const fullTitle = tBoardTitle(props.board.title);
  const displayTitle = (() => {
    const colonIdx = fullTitle.indexOf(":");
    if (colonIdx === -1) return fullTitle;
    const head = fullTitle.slice(0, colonIdx).trim();
    const tail = fullTitle.slice(colonIdx + 1).trim();
    return MODE_PREFIXES.has(head.toLowerCase()) && tail ? tail : head;
  })();
  const filledCount = props.cells.filter((c) => c !== null).length;
  const xCount = props.cells.filter((c) => c?.answeredBy === "X").length;
  const oCount = props.cells.filter((c) => c?.answeredBy === "O").length;
  const infoModeTitle =
    props.mode === "DAILY_SOLO"
      ? (isEn ? "Daily Reel" : "Günün Kadrajı")
      : props.board.boardMode === "REVERSE_CAST"
      ? (isEn ? "Reverse Frame" : "Ters Kadraj")
      : props.board.boardMode === "CINE_CONCEPT"
      ? (isEn ? "Cinephile Concept" : "Sinefil Konsept")
      : (isEn ? "Classic Duel" : "Klasik Düello");
  const infoRuleLine =
    props.mode === "DAILY_SOLO"
      ? (isEn ? "Claim 5 cells in 9 moves." : "9 hakta en az 5 kare al.")
      : props.board.boardMode === "REVERSE_CAST"
      ? (isEn ? "Name the shared actor. Most cells wins." : "İki filmin ortak oyuncusunu yaz. Çok kare kazanır.")
      : (isEn ? "Three in a row wins the duel." : "Satır, sütun ya da çaprazda 3 kare kazanır.");

  return (
    <div
      className={`game-root${(process.env.NEXT_PUBLIC_APP_TARGET === "web") ? " game-fit" : ""} h-app text-[#E8E6E1] flex flex-col font-sans select-none antialiased transition-colors duration-500 relative overflow-hidden`}
      style={{
        backgroundColor: "var(--salon-bg, #0B0D12)",
        // Kadraj genişliği: web'de max 560px keskin sahne; yükseklikten taşmaz
        ["--game-arena-size" as string]:
          process.env.NEXT_PUBLIC_APP_TARGET === "web"
            ? "min(96vw, max(300px, calc(var(--app-h) - 230px)), 560px)"
            : "min(96vw, max(300px, calc(var(--app-h) - 230px)), 640px)",
      }}
    >
      {/* Klaket & Geri Sayım Overlay (Doğal akış) */}
      {isIntro && (
        <ClapperCountdown
          onImpact={handleIntroImpact}
          onComplete={handleIntroComplete}
          onPhaseChange={setIntroPhase}
          isMuted={props.muted}
          skippable={process.env.NEXT_PUBLIC_APP_TARGET === "web"}
          skipLabel={process.env.NEXT_PUBLIC_APP_TARGET === "web" ? (isEn ? "Press Enter or click to skip" : "Atlamak için tıkla veya Enter'a bas") : ""}
          modeBadge={
            props.mode === "DAILY_SOLO"
              ? dict.home.dailyBoardTitle
              : props.board.boardMode === "REVERSE_CAST"
              ? dict.home.modes.reverseTitle
              : props.board.boardMode === "CINE_CONCEPT"
              ? dict.home.modes.conceptTitle
              : dict.home.modes.classicTitle
          }
          modeHint={
            props.mode === "DAILY_SOLO"
              ? dict.home.dailyBoardSub
              : props.board.boardMode === "REVERSE_CAST"
              ? (isEn ? "Find the actor in both films" : "İki filmin ortak oyuncusunu bul")
              : props.board.boardMode === "CINE_CONCEPT"
              ? (isEn ? "Match the theme & genre film" : "Tema ve türe uyan filmi bul")
              : (isEn ? "Name a film matching row & column" : "Satır ve sütunu sağlayan filmi bul")
          }
        />
      )}

      {/* ── 2.7 CSS Perforasyon Kenar Şeritleri (DOM düğümleri yerine CSS deseni) ─── */}
      <div className="hidden md:block absolute left-0 top-0 bottom-0 w-3 film-sprockets-left pointer-events-none z-10 opacity-30" />
      <div className="hidden md:block absolute right-0 top-0 bottom-0 w-3 film-sprockets-right pointer-events-none z-10 opacity-30" />

      {/* ── 6C.3 Merkezi Oyun Arenası (Web masaüstünde ortalanmış 560px kadraj + sağ bilgi paneli) ─── */}
      <div className="w-full flex-1 flex flex-col lg:flex-row items-center justify-center lg:gap-8 min-h-0 px-2 sm:px-4 relative z-20">
      <div
        className="w-full flex-1 lg:flex-none flex flex-col items-center mx-auto lg:mx-0 pt-2 min-h-0"
        style={{ maxWidth: "var(--game-arena-size)" }}
      >
        {/* ── 1. ÜST BAR: SOL REC | ORTA DISPLAYTITLE | SAĞ X BUTONU ─── */}
        <header className="w-full px-1 pt-1 pb-1 grid grid-cols-[56px_minmax(0,1fr)_56px] items-center z-30 relative select-none shrink-0">
          {/* Sol: REC işareti. Statik ve küçük (yanıp sönmez); sağdaki 44 px çıkış düğmesiyle aynı genişlikte sütun, başlığı ortada tutar */}
          <div className="flex items-center gap-1.5 justify-self-start" aria-hidden="true">
            <span
              className={`w-2 h-2 rounded-full ${props.winner === null ? "bg-[#E5484D]" : "bg-[#8A8F9A]/40"}`}
            />
            <span className="font-mono text-[10px] font-bold text-[#8A8F9A] uppercase tracking-wider">REC</span>
          </div>

          {/* Orta: kısa ad. Klaket sürerken gizlenir; 320 px'te iki satıra iner, çıkış düğmesine binmez */}
          <h1
            aria-hidden={isIntro || undefined}
            className={`font-serif font-bold text-[13px] min-[360px]:text-sm sm:text-base md:text-lg text-[#E8E6E1] text-center leading-tight line-clamp-2 px-1 transition-opacity duration-150 ${
              isIntro ? "opacity-0" : "opacity-100"
            }`}
          >
            {displayTitle}
          </h1>

          {/* Sağ: 44×44 Bevelsiz Simge Butonu (X) */}
          <div className="flex items-center justify-self-end">
            <Button
              variant="icon"
              onClick={props.onRequestExitGame}
              title={props.mode === "DAILY_SOLO" ? (isEn ? "End today's reel" : "Kadrajı bitir") : isEn ? "Leave duel" : "Düellodan Çık"}
            >
              <X className="w-4 h-4" />
            </Button>
          </div>
        </header>

        {/* ── 2. OYUNCU ŞERİDİ: SOLDA SEN | SAĞDA RAKİP (Dengeli satır ritmi, taşma yok) ─── */}
        <div className="game-strip w-full flex items-center justify-between px-2 py-1 select-none shrink-0 text-xs gap-3">
          {/* SEN (X) */}
          <div
            className={`flex items-center gap-1.5 min-w-0 flex-1 justify-start transition-opacity ${
              isPlayerTurn ? "opacity-100 font-bold" : "opacity-60"
            }`}
          >
            <span className="w-4 h-4 rounded bg-[#D9A441]/20 border border-[#D9A441]/50 text-[#D9A441] font-sans font-bold flex items-center justify-center text-[10px] leading-none shrink-0">
              X
            </span>
            <span className="text-[#D9A441] tracking-[0.06em] uppercase text-[11px] truncate">
              {props.profile?.username || (isEn ? "YOU" : "SEN")}
            </span>
          </div>

          {/* RAKİP (O): Günlük kadrajda rakip yok, tek başına oynanır */}
          {props.mode === "DAILY_SOLO" ? (
            <div className="flex-1" aria-hidden="true" />
          ) : (
          <div
            className={`flex items-center gap-1.5 min-w-0 flex-1 justify-end text-right transition-opacity ${
              !isPlayerTurn ? "opacity-100 font-bold" : "opacity-60"
            }`}
          >
            <span className="text-[#4FA3C7] tracking-[0.06em] uppercase text-[11px] truncate">
              {props.pendingOpponent?.name ? tBotName(props.pendingOpponent.name) : isEn ? "Opponent" : "Rakip"}
            </span>
            <span className="w-4 h-4 rounded bg-[#4FA3C7]/20 border border-[#4FA3C7]/50 text-[#4FA3C7] font-sans font-bold flex items-center justify-center text-[10px] leading-none shrink-0">
              O
            </span>
          </div>
          )}
        </div>

        {/* ── 3. SAHNE: sayaç + kadraj + süre çubuğu + durum tek blok; kalan boşlukta optik dikey merkezde ─── */}
        <div
          className={`w-full flex-1 min-h-0 flex flex-col items-center justify-center ${
            process.env.NEXT_PUBLIC_APP_TARGET === "web" ? "pb-[2vh]" : "pb-[3vh]"
          }`}
        >
        <main className="w-full flex flex-col items-center min-w-0">
          {/* ── SAYAÇ / İNCELEME BAŞLIĞI: eşit 14px iç boşluk + harf aralığı telafisi (-mr-[0.18em]) ─── */}
          <div className="w-full flex items-center justify-center mb-1.5 shrink-0 min-h-[26px]">
            {isReviewMode ? (
              <div className="flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#D9A441]/10 border border-[#D9A441]/30 text-[#D9A441] font-mono text-[10px] sm:text-xs font-bold tracking-wider animate-in fade-in duration-150">
                <span className="w-1.5 h-1.5 rounded-full bg-[#D9A441]" />
                <span>{t("game.reviewModeHeader")}</span>
              </div>
            ) : props.winner === null ? (
              <div
                className={`inline-flex items-center justify-center tabular-nums font-mono text-xs sm:text-sm font-bold px-3.5 py-0.5 rounded-md border transition duration-300 ${
                  props.secondsRemaining >= 0 && props.secondsRemaining <= 3
                    ? "text-[#E5484D] border-[#E5484D]/40 bg-[#E5484D]/15 animate-pulse shadow-[0_0_12px_rgba(229,72,77,0.3)]"
                    : "text-[#D9A441] border-[#D9A441]/25 bg-[#14171D] shadow-[0_0_8px_rgba(217,164,65,0.08)]"
                }`}
              >
                <span className="tracking-[0.18em] -mr-[0.18em]">
                  {props.secondsRemaining < 0 ? "\u221E" : `00:${Math.max(0, Math.ceil(props.secondsRemaining)).toString().padStart(2, "0")}`}
                </span>
              </div>
            ) : null}
          </div>

          <XoxBoard
            board={props.board}
            cells={props.cells}
            winningLine={props.winningLine}
            decidedByFotoFinish={props.decidedByFotoFinish}
            currentTurn={props.currentTurn}
            winner={props.winner}
            onCellClick={handleBoardCellClick}
            onCriterionInfo={!isIntro ? handleOpenCriterionInfo : undefined}
            isIntro={isIntro}
            introPhase={isIntro ? introPhase : null}
            shakingCellIndex={props.shakingCellIndex}
            isReviewMode={isReviewMode}
            selectedReviewCellIndex={selectedReviewCellIndex}
          />
          {infoCrit && <CriterionInfoCard crit={infoCrit} onClose={() => setInfoCrit(null)} />}
        </main>

        {/* ── 4. ALTA: 12 SANİYE SÜRE ÇUBUĞU + HAMLE SENDE VEYA İNCELEME MODU AKSİYONLARI ─── */}
        {/* Sabit asgari yükseklik: inceleme moduna geçişte kadraj kaymaz */}
        <div className="w-full flex flex-col items-center gap-1.5 px-3 pt-3 select-none shrink-0 min-h-[96px] justify-start">
          {isReviewMode ? (
            <div className="w-full flex flex-col items-center gap-1.5 select-none animate-in fade-in duration-150">
              <span className="text-[11px] text-[#8A8F9A] font-sans">
                {props.cells.some(c => c === null) ? t("game.reviewTapBlankCellHint") : (isEn ? "Review the board and the answers" : "Kadrajı ve yazılan adları incele")}
              </span>
              <div className="flex items-stretch gap-2 w-full max-w-sm justify-center">
                <Button
                  variant="secondary"
                  data-testid="review-mode-back-to-result-btn"
                  onClick={handleReturnToResult}
                  className="flex-1 min-w-0 !h-auto min-h-[44px] !px-2 border border-[#D9A441]/40 text-[#D9A441] hover:bg-[#D9A441]/10 text-xs py-1.5 leading-tight"
                >
                  <ArrowLeft className="w-3.5 h-3.5 mr-1 shrink-0" />
                  <span className="min-w-0 text-center">{t("game.backToResult")}</span>
                </Button>
                <Button
                  variant="secondary"
                  data-testid="review-mode-back-to-home-btn"
                  onClick={props.onBackToHome}
                  className="flex-1 min-w-0 !h-auto min-h-[44px] !px-2 border border-white/10 text-[#E8E6E1] text-xs py-1.5 leading-tight"
                >
                  <X className="w-3.5 h-3.5 mr-1 shrink-0 text-[#8A8F9A]" />
                  <span className="min-w-0 text-center">{t("game.backToHome")}</span>
                </Button>
              </div>
            </div>
          ) : (
            <>
              {/* İnce Süre Çubuğu (Son 3 saniyede kırmızıya döner) */}
              {props.winner === null && props.secondsRemaining >= 0 && (
                <div className="w-full max-w-sm h-1 bg-[#181B22] rounded-full overflow-hidden border border-white/5">
                  <div
                    className={`h-full transition-all duration-1000 ease-linear rounded-full ${
                      props.secondsRemaining <= 3 ? "bg-[#E5484D]" : "bg-[#D9A441]"
                    }`}
                    style={{
                      width: `${Math.max(
                        0,
                        Math.min(100, (props.secondsRemaining / (props.customShotClock || 12)) * 100)
                      )}%`,
                    }}
                  />
                </div>
              )}

              {/* Durum Metni */}
              {props.winner !== null ? (
                delayedWinner !== null && showPostGameModal ? null : props.winner === "DRAW" ? (
                  <div className="flex flex-col items-center text-center">
                    <span className="font-serif text-base font-bold text-[#D9A441] tracking-wider">
                      {isEn ? "Tied duel" : "Berabere"}
                    </span>
                  </div>
                ) : (
                  <span className="font-serif text-base sm:text-lg font-bold text-[#D9A441] tracking-wider">
                    {props.winner === "X"
                      ? isEn
                        ? "Scene's yours!"
                        : "Sahne senin!"
                      : isEn
                      ? "Not this take."
                      : "Bu çekim olmadı."}
                  </span>
                )
              ) : props.hintMessage ? (
                <p
                  role="status"
                  aria-live="polite"
                  data-testid="game-hint-message"
                  className="text-xs font-sans font-semibold tracking-wide text-[#E5484D] text-center px-3 animate-in fade-in duration-150"
                >
                  {props.hintMessage}
                </p>
              ) : modeHintVisible && modeHint ? (
                <p
                  role="status"
                  aria-live="polite"
                  data-testid="game-mode-hint"
                  className="text-xs font-sans font-semibold tracking-wide text-[#D9A441] text-center px-3 animate-in fade-in duration-150"
                >
                  {modeHint}
                </p>
              ) : (
                <p
                  className={`text-xs font-sans font-semibold tracking-wider ${
                    isPlayerTurn ? "text-[#D9A441]" : "text-[#4FA3C7]"
                  }`}
                >
                  {props.isGoldenReelActive
                    ? isEn
                      ? "Golden Reel · both of you answer"
                      : "Altın Makara · ilk doğru cevap kazanır"
                    : isPlayerTurn
                    ? isEn
                      ? "Your turn"
                      : "Hamle sende"
                    : isEn
                    ? "Opponent's turn"
                    : "Rakip hamlede"}
                </p>
              )}
              {props.mode !== "DAILY_SOLO" &&
                props.winner === null &&
                !props.isGoldenReelActive &&
                (props.consecutiveMisses ?? 0) >= 4 && (
                  <p
                    data-testid="stalemate-warning-pill"
                    className="text-[11px] font-mono text-[#E5484D] bg-[#E5484D]/10 border border-[#E5484D]/30 rounded-full px-2.5 py-0.5 mt-0.5"
                  >
                    {isEn
                      ? `${props.consecutiveMisses} misses in a row · duel ends at 6`
                      : `Art arda ${props.consecutiveMisses} boş hamle · 6'da biter`}
                  </p>
                )}
            </>
          )}
        </div>
        </div>
      </div>

      {/* Web Masaüstü Sağ Bilgi Paneli (iOS paketinde ayıklanır) */}
      {(process.env.NEXT_PUBLIC_APP_TARGET === "web") && (
        <aside
          aria-label={isEn ? "Match info" : "Düello bilgisi"}
          data-testid="desktop-game-info-panel"
          className="hidden lg:flex flex-col w-[240px] shrink-0 rounded-2xl bg-[#14171D] border border-white/10 p-4 gap-3.5 text-left"
        >
          <div>
            <p className="text-[10px] font-mono font-bold uppercase tracking-widest text-[#D9A441]">
              {infoModeTitle}
            </p>
            <p className="font-serif text-base font-bold text-[#F1EEE7] mt-1 leading-snug">
              {displayTitle}
            </p>
          </div>
          <div className="grid grid-cols-2 gap-2 text-center">
            <div className="rounded-xl bg-[#181B22] border border-white/5 py-2.5 px-2">
              <span className="block text-[10px] font-bold uppercase text-[#8A8F9A]">{isEn ? "You (X)" : "Sen (X)"}</span>
              <span className="block text-lg font-mono font-bold text-[#D9A441] tabular-nums">{xCount}</span>
            </div>
            <div className="rounded-xl bg-[#181B22] border border-white/5 py-2.5 px-2">
              <span className="block text-[10px] font-bold uppercase text-[#8A8F9A]">
                {props.mode === "DAILY_SOLO" ? (isEn ? "Filled" : "Dolu") : (isEn ? "Opp (O)" : "Rakip (O)")}
              </span>
              <span className="block text-lg font-mono font-bold text-[#4FA3C7] tabular-nums">
                {props.mode === "DAILY_SOLO" ? `${filledCount}/9` : oCount}
              </span>
            </div>
          </div>
          <p className="text-xs text-[#A5A8B0] leading-relaxed">{infoRuleLine}</p>
          <div className="pt-2.5 border-t border-white/10 space-y-1.5 text-[11px] text-[#8A8F9A]">
            <p>{isEn ? "Click any clue header for details." : "İpucuna tıklayarak kural kartını aç."}</p>
            <p className="font-mono text-[10px] text-[#8A8F9A]/90">
              {isEn ? "1-9 cell · ←↑↓→ · Enter · ESC" : "1-9 kare · ←↑↓→ · Enter · ESC"}
            </p>
          </div>
        </aside>
      )}
      </div>

      {/* Film Arama / Ortak Oyuncu Arama (Alt Sheet - Review Modunda Asla Açılmaz) */}
      {!isReviewMode && props.activeCellIndex !== null && props.board.boardMode === "REVERSE_CAST" ? (
        <ActorSearchModal
          isOpen={props.activeCellIndex !== null}
          onClose={props.onCloseSearchModal}
          rowCrit={props.board.rows[Math.floor(props.activeCellIndex / 3)]}
          colCrit={props.board.cols[props.activeCellIndex % 3]}
          usedActors={usedActors}
          isSubmitting={props.isSubmitting}
          onSelectActor={props.onActorChosen}
          secondsRemaining={props.secondsRemaining < 0 ? undefined : props.secondsRemaining}
          shotClock={props.customShotClock || 12}
          errorMessage={props.movieSearchError}
        />
      ) : !isReviewMode && props.activeCellIndex !== null ? (
        <MovieSearchModal
          isOpen={props.activeCellIndex !== null}
          onClose={props.onCloseSearchModal}
          rowCrit={props.board.rows[Math.floor(props.activeCellIndex / 3)]}
          colCrit={props.board.cols[props.activeCellIndex % 3]}
          usedMovieIds={props.usedMovieIds}
          isSubmitting={props.isSubmitting}
          onSelectMovie={props.onMovieChosen}
          contentPool={props.contentPool}
          errorMessage={props.movieSearchError}
          targetOccupant={props.cells[props.activeCellIndex]}
          secondsRemaining={props.secondsRemaining < 0 ? undefined : props.secondsRemaining}
          shotClock={props.customShotClock || 12}
        />
      ) : null}

      {/* Kadraj İnceleme Modu: Boş Hücre Alternatif Cevaplar Alt Sheet'i */}
      <ReviewAnswersSheet
        isOpen={isReviewMode && selectedReviewCellIndex !== null}
        onClose={() => setSelectedReviewCellIndex(null)}
        board={props.board}
        cellIndex={selectedReviewCellIndex}
        contentPool={props.contentPool}
      />

      {/* Altın Makara (Sudden Death) Modalı */}
      <GoldenReelModal
        isOpen={props.isGoldenReelActive}
        question={props.goldenReelQuestion}
        currentTurn={props.currentTurn}
        usedMovieIds={props.usedMovieIds}
        secondsOverride={props.goldenReelSecondsOverride}
        onSubmitAnswer={props.onResolveGoldenReelAnswer}
        onTimeout={props.onResolveGoldenReelTimeout}
      />

      {/* Post Game Analysis (Sonuç Ekranı - İnceleme Modunda ve DailyShareModal açıkken gizlenir) */}
      <PostGameAnalysisModal
        winner={props.mode === "DAILY_SOLO" ? null : showPostGameModal ? delayedWinner : null}
        board={props.board}
        cells={props.cells}
        decidedByFotoFinish={props.decidedByFotoFinish}
        profile={props.profile}
        opponentName={props.mode === "DAILY_SOLO" ? undefined : props.pendingOpponent?.name}
        totalArcadeScore={props.totalArcadeScore}
        onPlayAgain={props.onPlayAgain}
        playAgainLabel={props.playAgainLabel}
        onNextBoard={props.onNextBoard}
        onBackToHome={props.onBackToHome}
        onReviewKadraj={handleEnterReviewMode}
        onlinePostMatchSlot={props.onlinePostMatchSlot}
      />

      {/* 1.3 & 6C.6 Düelloyu Bırakma Onayı (Orta Kart) */}
      {props.showSurrenderConfirm && (
        <div role="dialog" aria-modal="true"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              props.onCancelSurrender();
            }
          }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 select-none animate-in fade-in duration-150"
        >
          <div className="w-full max-w-sm rounded-2xl p-6 flex flex-col items-center text-center text-[#E8E6E1] bg-[#14171D] border border-white/10 shadow-2xl relative">
            <div className="w-12 h-12 rounded-xl bg-[#E5484D]/15 border border-[#E5484D]/30 flex items-center justify-center text-[#E5484D] mb-3">
              <Film className="w-6 h-6" />
            </div>

            <h3 className="font-serif text-lg font-bold text-[#E8E6E1] mb-1">
              {props.mode === "DAILY_SOLO"
                ? isEn ? "End today's reel?" : "Bugünün kadrajı bitsin mi?"
                : isEn ? "Abandon Duel" : "Düellodan Çekil"}
            </h3>

            <p className="text-xs text-[#8A8F9A] leading-relaxed mb-4">
              {props.mode === "DAILY_SOLO"
                ? isEn
                  ? "Your reel ends with the frames you have. You can't replay it today."
                  : "Kadrajın aldığın karelerle biter. Bugün yeniden oynayamazsın."
                : isEn
                ? "Leaving the duel counts as a defeat."
                : "Düelloyu bırakırsan yenilmiş sayılırsın."}
            </p>

            {props.pendingOpponent && props.mode !== "DAILY_SOLO" && (
              <div className="w-full p-2.5 rounded-lg bg-[#0B0D12] border border-white/5 text-[11px] text-[#8A8F9A] mb-5 flex items-center justify-between">
                <span>{isEn ? "Opponent:" : "Rakip:"}</span>
                <span className="font-semibold text-[#E8E6E1]">
                  {tBotName(props.pendingOpponent.name)}
                </span>
              </div>
            )}

            <div className="grid grid-cols-2 gap-2.5 w-full">
              <Button
                variant="primary"
                data-dialog-close="true"
                className="!px-3 whitespace-nowrap"
                onClick={props.onCancelSurrender}
              >
                {isEn ? "Keep Playing" : "Devam et"}
              </Button>
              <Button
                variant="secondary"
                className="!px-3 whitespace-nowrap !text-[#E5484D]"
                onClick={props.onConfirmSurrender}
              >
                {props.mode === "DAILY_SOLO" ? (isEn ? "End reel" : "Bitir") : isEn ? "Surrender" : "Bırak"}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

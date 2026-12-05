"use client";

import { formatMovieDisplayTitle } from "@/content/search/movieTitle";
import React from "react";
import { GameBoard, CellAnswer, PlayerSymbol, Criterion } from "@/core";
import { audio } from "@/utils/audio";
import { Clapperboard, Award, Calendar, Shield, Lock, Compass, Plus } from "lucide-react";
import { useTranslation } from "@/i18n";

interface XoxBoardProps {
  board: GameBoard;
  cells: (CellAnswer | null)[];
  winningLine: [number, number, number] | null;
  decidedByFotoFinish?: boolean;
  currentTurn: PlayerSymbol;
  winner: PlayerSymbol | "DRAW" | null;
  onCellClick: (index: number) => void;
  isIntro?: boolean;
  introPhase?: "3" | "2" | "1" | "ACTION" | null;
  shakingCellIndex?: number | null;
  isReviewMode?: boolean;
  selectedReviewCellIndex?: number | null;
  /** Web: kriter başlığına dokununca bilgi kartı. Verilmezse başlıklar düz kalır (iOS). */
  onCriterionInfo?: (crit: Criterion) => void;
}

/**
 * Hücre içi film plakası bileşeni.
 * Sahiplik hücre çerçevesi ve parıltısıyla gösterilir; köşedeki gereksiz X/O yazısı kaldırılmıştır.
 */
const CellMoviePoster: React.FC<{
  cellData: CellAnswer;
  isWinning?: boolean;
}> = ({ cellData }) => {
  const { dict, locale } = useTranslation();
  const { movie, answeredBy, actorName, isLockedNeutral } = cellData;
  const isNeutral = answeredBy === "NEUTRAL" || isLockedNeutral;

  if (isNeutral) {
    return (
      <div className="relative w-full h-full flex flex-col items-center justify-center p-1 bg-[#14171D] border border-white/10 rounded-[9px] sm:rounded-[11px] select-none min-w-0 overflow-hidden">
        <Lock className="w-3.5 h-3.5 text-[#A5A8B0] mb-0.5" />
        <span className="text-[10px] sm:text-[11px] font-black text-[#A5A8B0] uppercase tracking-wider">
          {dict.game.cellUnowned}
        </span>
      </div>
    );
  }

  return (
    <div className="relative w-full h-full flex flex-col justify-between p-1.5 sm:p-2 overflow-hidden rounded-[9px] sm:rounded-[11px] select-none min-w-0 bg-[#14171D] the-slam-stamp">
      {/* Üst Bilgi: Rarity Puanı (Varsa) */}
      <div className="flex items-center justify-between w-full min-w-0 z-10">
        <span />
      </div>

      {/* Film / Aktör adı serif (2 satıra kadar) - Temiz ve okunur */}
      <div className="flex-1 flex flex-col items-center justify-center text-center my-auto min-w-0 z-10 px-0.5 pt-2.5">
        <span className="font-serif text-[11px] sm:text-xs md:text-sm font-semibold text-[#F1EEE7] line-clamp-2 leading-tight">
          {actorName || formatMovieDisplayTitle(movie, locale)}
        </span>
        {!actorName && movie.year > 0 && (
          <span className="text-[10px] sm:text-[11px] text-[#8A8F9A] font-mono mt-0.5 block">
            {movie.year}
          </span>
        )}
      </div>
    </div>
  );
};

export const XoxBoard: React.FC<XoxBoardProps> = React.memo(({
  board,
  cells,
  winningLine,
  decidedByFotoFinish = false,
  winner,
  onCellClick,
  isIntro = false,
  introPhase = null,
  shakingCellIndex = null,
  isReviewMode = false,
  selectedReviewCellIndex = null,
  onCriterionInfo,
}) => {
  const { tCriterion, locale, dict } = useTranslation();
  const boardRef = React.useRef<HTMLDivElement>(null);

  const moveCellFocus = (fromIndex: number, key: string) => {
    const r = Math.floor(fromIndex / 3);
    const c = fromIndex % 3;
    let nr = r;
    let nc = c;
    if (key === "ArrowUp") nr = (r + 2) % 3;
    else if (key === "ArrowDown") nr = (r + 1) % 3;
    else if (key === "ArrowLeft") nc = (c + 2) % 3;
    else if (key === "ArrowRight") nc = (c + 1) % 3;
    else return false;
    const nextIdx = nr * 3 + nc;
    const el = boardRef.current?.querySelector<HTMLButtonElement>(`button[data-board-cell="${nextIdx}"]`);
    if (el) {
      el.focus();
      return true;
    }
    return false;
  };

  const getInitials = (name: string) => {
    const parts = name.trim().split(" ");
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  };

  const rowTypes = new Set(board.rows.map((r) => r.type));
  const colTypes = new Set(board.cols.map((c) => c.type));
  const areRowColDifferent =
    rowTypes.size > 1 || colTypes.size > 1 || board.rows[0]?.type !== board.cols[0]?.type;

  const renderCriterionHeader = (crit: Criterion) => {
    let iconElement: React.ReactNode;
    let badgeLabel = "";

    const isEn = locale === "en";
    if (crit.type === "DIRECTOR") {
      badgeLabel = isEn ? "DIRECTOR" : "YÖNETMEN";
      iconElement = (
        <span className="font-serif text-[#D9A441]/80 font-bold text-[10px] sm:text-xs leading-none tracking-tight select-none">
          {getInitials(crit.label)}
        </span>
      );
    } else if (crit.type === "ACTOR") {
      badgeLabel = isEn ? "ACTOR" : "OYUNCU";
      iconElement = (
        <span className="font-serif text-[#D9A441]/80 font-bold text-[10px] sm:text-xs leading-none tracking-tight select-none">
          {getInitials(crit.label)}
        </span>
      );
    } else if (crit.type === "AWARD") {
      badgeLabel = isEn ? "AWARD" : "ÖDÜL";
      iconElement = <Award className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#D9A441]/70" />;
    } else if (crit.type === "DECADE") {
      badgeLabel = isEn ? "DECADE" : "DÖNEM";
      iconElement = <Calendar className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#D9A441]/70" />;
    } else if (crit.type === "MOVIE_INTERSECTION") {
      badgeLabel = isEn ? "FILM" : "FİLM";
      iconElement = (
        <span className="font-serif text-[#D9A441]/80 font-bold text-[10px] sm:text-xs leading-none tracking-tight select-none">
          {getInitials(crit.label)}
        </span>
      );
    } else if (crit.type === "THEME") {
      badgeLabel = isEn ? "THEME" : "TEMA";
      iconElement = <Compass className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#D9A441]/70" />;
    } else if (crit.type === "FRANCHISE") {
      badgeLabel = isEn ? "UNIVERSE" : "EVREN";
      iconElement = <Shield className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#D9A441]/70" />;
    } else {
      badgeLabel = isEn ? "GENRE" : "TÜR";
      iconElement = <Clapperboard className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#D9A441]/70" />;
    }

    const header = (
      <div className="flex flex-col items-center justify-center text-center w-full h-full px-1 py-0.5 sm:p-1.5 select-none min-w-0 overflow-hidden">
        {/* İnce Çerçeveli KARE (24px min taşmasız baş harf kutusu) */}
        <div className="w-6 h-6 sm:w-7 sm:h-7 md:w-8 md:h-8 rounded-md bg-[#181B22] border border-white/10 flex items-center justify-center shrink-0 mb-0.5 sm:mb-1">
          {iconElement}
        </div>
        {areRowColDifferent && (
          <span className="text-[9px] min-[360px]:text-[10px] uppercase tracking-normal min-[360px]:tracking-wide text-[#8A8F9A] font-sans font-medium mb-0.5 truncate max-w-full leading-[1.35]">
            {badgeLabel}
          </span>
        )}
        <span className="text-[10px] min-[360px]:text-[11px] md:text-xs font-bold text-[#E8E6E1] line-clamp-2 leading-tight max-w-full break-words">
          {tCriterion(crit.label)}
        </span>
      </div>
    );
    if (!onCriterionInfo) return header;
    return (
      <button
        type="button"
        onClick={() => onCriterionInfo(crit)}
        aria-label={`${tCriterion(crit.label)}: ${isEn ? "show info" : "bilgi göster"}`}
        className="w-full h-full rounded-lg hover:bg-white/[0.04] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#D9A441]"
      >
        {header}
      </button>
    );
  };

  return (
    <div ref={boardRef} className="w-full mx-auto px-0 py-0 min-w-0">
      {/* 4x4 Matris Grid Kart Kapsayıcısı */}
      <div
        className="rounded-2xl relative w-full overflow-hidden p-1.5 sm:p-2.5 shadow-2xl transition"
        style={{
          background: "#14171D",
          border: "1px solid rgba(255, 255, 255, 0.08)",
          boxShadow: "0 24px 60px -12px rgba(0,0,0,0.85), 0 0 1px 1px rgba(255,255,255,0.06)",
        }}
      >
        <div className="relative w-full aspect-square">
          {/* 4x4 Matris Grid - Tam 16 Öğe, Asla Ek Çocuk Eklenmez */}
          <div
            className="grid grid-cols-4 gap-1 sm:gap-2 w-full h-full"
            style={{
              gridTemplateColumns: "repeat(4, minmax(0, 1fr))",
            }}
          >
            {/* Sol Üst Köşe Logo Rozeti */}
            <div
              className="w-full aspect-square flex flex-col items-center justify-center rounded-[10px] sm:rounded-xl min-w-0 overflow-hidden"
              style={{
                background: "#181B22",
                border: "1px solid rgba(217, 164, 65, 0.14)",
              }}
            >
              <Clapperboard className="w-3.5 h-3.5 sm:w-4 sm:h-4 md:w-5 md:h-5 text-[#D9A441]" />
              <span className="text-[9px] md:text-[10px] font-bold mt-0.5 tracking-wider text-[#D9A441] uppercase font-mono">
                35MM
              </span>
            </div>

            {/* 3 Sütun Kriteri */}
            {board.cols.map((col, idx) => (
              <div
                key={col.id || idx}
                className="w-full aspect-square rounded-[10px] sm:rounded-xl flex items-center justify-center px-0.5 sm:p-1 min-w-0 overflow-hidden"
                style={{
                  background: "#181B22",
                  border: "1px solid rgba(255, 255, 255, 0.08)",
                }}
              >
                {renderCriterionHeader(col)}
              </div>
            ))}

            {/* 3 Satır Kriteri × 3 Oyun Hücresi */}
            {board.rows.map((row, rIdx) => (
              <React.Fragment key={row.id || rIdx}>
                {/* Satır Kriter Başlığı */}
                <div
                  className="w-full aspect-square rounded-[10px] sm:rounded-xl flex items-center justify-center px-0.5 sm:p-1 min-w-0 overflow-hidden"
                  style={{
                    background: "#181B22",
                    border: "1px solid rgba(255, 255, 255, 0.08)",
                  }}
                >
                  {renderCriterionHeader(row)}
                </div>

                {/* 3 Oyun Hücresi (Film Karesi Estetiği, İnce Çerçeve, Köşe İşaretleri) */}
                {[0, 1, 2].map((cIdx) => {
                  const cellIndex = rIdx * 3 + cIdx;
                  const cellData = cells[cellIndex];
                  const winOrder = winningLine ? winningLine.indexOf(cellIndex) : -1;
                  const isWinning = winOrder !== -1;
                  const dimNonWinning = Boolean(winningLine && !isReviewMode && !isWinning);
                  const isOccupied = cellData !== null;
                  const isPlayerX = cellData?.answeredBy === "X";
                  const isShaking = shakingCellIndex === cellIndex;
                  const isSelectedInReview = isReviewMode && selectedReviewCellIndex === cellIndex;

                  let cellBg = "#14171D";
                  let cellBorder = "rgba(255, 255, 255, 0.08)";

                  if (isWinning) {
                    cellBorder = "#F0C66B";
                    cellBg = "rgba(217, 164, 65, 0.20)";
                  } else if (isSelectedInReview) {
                    cellBorder = "#D9A441";
                    cellBg = "rgba(217, 164, 65, 0.12)";
                  } else if (isOccupied && isPlayerX) {
                    cellBorder = "rgba(217, 164, 65, 0.55)";
                  } else if (isOccupied && !isPlayerX) {
                    cellBorder = "rgba(79, 163, 199, 0.55)";
                  }

                  const isDisabled = isReviewMode ? isOccupied : (winner !== null || isOccupied);
                  const col = board.cols[cIdx];
                  const cellAriaLabel = isOccupied
                    ? `${tCriterion(row.label)} × ${tCriterion(col.label)}: ${cellData.actorName || cellData.movie?.title || ""} (${cellData.answeredBy})`
                    : `${tCriterion(row.label)} × ${tCriterion(col.label)}: ${locale === "tr" ? "Boş kare" : "Empty cell"}`;

                  return (
                    <button
                      key={cellIndex}
                      data-board-cell={cellIndex}
                      aria-disabled={isDisabled || undefined}
                      aria-label={cellAriaLabel}
                      onKeyDown={(e) => {
                        if (process.env.NEXT_PUBLIC_APP_TARGET !== "web") return;
                        if (document.querySelector('[role="dialog"], [aria-modal="true"]')) return;
                        if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(e.key)) {
                          if (moveCellFocus(cellIndex, e.key)) e.preventDefault();
                        }
                      }}
                      onClick={() => {
                        if (isDisabled) return;
                        audio.playSelect();
                        onCellClick(cellIndex);
                      }}
                      className={`w-full aspect-square relative rounded-[10px] sm:rounded-xl overflow-hidden min-w-0 transition ${isDisabled ? "cursor-default" : "active:scale-[0.98]"} group focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#D9A441] ${
                        isWinning ? "z-10 anim-tile-win-pop ring-1 ring-[#F0C66B]/80 shadow-[0_0_18px_rgba(217,164,65,0.34)]" : ""
                      } ${dimNonWinning ? "opacity-45" : ""} ${isSelectedInReview ? "ring-2 ring-[#D9A441] shadow-[0_0_16px_rgba(217,164,65,0.35)]" : ""} ${isShaking ? "animate-shake-120" : ""}`}
                      style={{
                        background: cellBg,
                        border: `${isWinning ? "1.5px" : "1px"} solid ${cellBorder}`,
                        animationDelay: isWinning ? `${winOrder * 65}ms` : undefined,
                      }}
                    >
                      {/* Kazanan 35mm Vizör Nişangahı [ ┌ ┐ └ ┘ ] + 3. karede odak halkası */}
                      {isWinning && !isReviewMode && (
                        <>
                          <div
                            className="anim-bracket-lock absolute inset-1.5 pointer-events-none z-20"
                            style={{ animationDelay: `${winOrder * 65}ms` }}
                          >
                            <span className="absolute top-0 left-0 w-2 h-2 border-t-2 border-l-2 border-[#F7D98C]" />
                            <span className="absolute top-0 right-0 w-2 h-2 border-t-2 border-r-2 border-[#F7D98C]" />
                            <span className="absolute bottom-0 left-0 w-2 h-2 border-b-2 border-l-2 border-[#F7D98C]" />
                            <span className="absolute bottom-0 right-0 w-2 h-2 border-b-2 border-r-2 border-[#F7D98C]" />
                          </div>
                          {winOrder === 2 && (
                            <div
                              className="anim-ring-pulse absolute inset-0 m-auto w-10 h-10 rounded-full border-2 border-[#F7D98C] pointer-events-none z-20"
                              style={{ animationDelay: "180ms" }}
                            />
                          )}
                        </>
                      )}

                      {/* Boş Kare Köşe İşaretleri (35mm Kamera Vizörü — 6px iç pay) */}
                      {!isOccupied && (
                        <>
                          <div
                            className="absolute top-1.5 left-1.5 w-1.5 h-1.5 sm:w-2 sm:h-2 md:w-2.5 md:h-2.5 pointer-events-none transition-colors"
                            style={{
                              borderTop: isSelectedInReview
                                ? "2px solid #D9A441"
                                : "1.5px solid rgba(217, 164, 65, 0.35)",
                              borderLeft: isSelectedInReview
                                ? "2px solid #D9A441"
                                : "1.5px solid rgba(217, 164, 65, 0.35)",
                            }}
                          />
                          <div
                            className="absolute top-1.5 right-1.5 w-1.5 h-1.5 sm:w-2 sm:h-2 md:w-2.5 md:h-2.5 pointer-events-none transition-colors"
                            style={{
                              borderTop: isSelectedInReview
                                ? "2px solid #D9A441"
                                : "1.5px solid rgba(217, 164, 65, 0.35)",
                              borderRight: isSelectedInReview
                                ? "2px solid #D9A441"
                                : "1.5px solid rgba(217, 164, 65, 0.35)",
                            }}
                          />
                          <div
                            className="absolute bottom-1.5 left-1.5 w-1.5 h-1.5 sm:w-2 sm:h-2 md:w-2.5 md:h-2.5 pointer-events-none transition-colors"
                            style={{
                              borderBottom: isSelectedInReview
                                ? "2px solid #D9A441"
                                : "1.5px solid rgba(217, 164, 65, 0.35)",
                              borderLeft: isSelectedInReview
                                ? "2px solid #D9A441"
                                : "1.5px solid rgba(217, 164, 65, 0.35)",
                            }}
                          />
                          <div
                            className="absolute bottom-1.5 right-1.5 w-1.5 h-1.5 sm:w-2 sm:h-2 md:w-2.5 md:h-2.5 pointer-events-none transition-colors"
                            style={{
                              borderBottom: isSelectedInReview
                                ? "2px solid #D9A441"
                                : "1.5px solid rgba(217, 164, 65, 0.35)",
                              borderRight: isSelectedInReview
                                ? "2px solid #D9A441"
                                : "1.5px solid rgba(217, 164, 65, 0.35)",
                            }}
                          />
                          <div
                            className={`absolute inset-0 flex flex-col items-center justify-center transition-opacity duration-200 ${
                              isIntro ? "opacity-[0.12]" : "opacity-40 [@media(hover:hover)]:group-hover:opacity-100"
                            }`}
                          >
                            <Plus className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#D9A441]/40 [@media(hover:hover)]:group-hover:text-[#D9A441] transition-colors" />
                          </div>
                        </>
                      )}

                      {/* Dolu Kare */}
                      {isOccupied && (
                        <CellMoviePoster cellData={cellData} isWinning={isWinning} />
                      )}
                    </button>
                  );
                })}
              </React.Fragment>
            ))}
          </div>

          {/* ── 3×3 OYNANABİLİR ALAN RETICLE COUNTDOWN & AKSİYON OVERLAY ─── */}
          {/* 4x4 Grid çizgilerini birebir paylaşan overlay katmanı; kesinlikle grid yerleşimini bozmaz */}
          {introPhase && (
            <div className="absolute inset-0 pointer-events-none z-30 grid grid-cols-4 grid-rows-4 gap-1 sm:gap-2">
              {/* 3×3 Alanını Saran Dış Çerçeve ve Vizör Köşe Nişangahları [ ┌ ┐ └ ┘ ] */}
              <div className="col-start-2 col-end-5 row-start-2 row-end-5 relative rounded-xl border border-[#D9A441]/25 pointer-events-none flex items-center justify-center">
                <div className="absolute top-0.5 left-0.5 w-3 h-3 sm:w-4 sm:h-4 border-t-2 border-l-2 border-[#D9A441]" />
                <div className="absolute top-0.5 right-0.5 w-3 h-3 sm:w-4 sm:h-4 border-t-2 border-r-2 border-[#D9A441]" />
                <div className="absolute bottom-0.5 left-0.5 w-3 h-3 sm:w-4 sm:h-4 border-b-2 border-l-2 border-[#D9A441]" />
                <div className="absolute bottom-0.5 right-0.5 w-3 h-3 sm:w-4 sm:h-4 border-b-2 border-r-2 border-[#D9A441]" />

                {/* FAZ 2: KLAKET VURUŞU & AKSİYON! (3x3 ALANIN TAM MERKEZİNDE) */}
                {introPhase === "ACTION" && (
                  <div className="relative flex flex-col items-center justify-center animate-in zoom-in-95 duration-120 z-20 clapper-fade-out">
                    {/* Klaket Kolu (25 derece kalkık başlar, 160ms'de sertçe kapanıp çarpar, mikro sekme yapar) */}
                    <div
                      className="w-36 sm:w-48 md:w-56 h-5 sm:h-6 md:h-7 rounded-t-md relative overflow-hidden border border-white/20 origin-bottom-left clapper-arm-animate"
                      style={{
                        background:
                          "repeating-linear-gradient(45deg, #111, #111 8px, #E8E6E1 8px, #E8E6E1 16px)",
                      }}
                    />

                    {/* Klaket Gövdesi & Büyük Serif AKSİYON! (Vuruş anında mikro sekme ve altın parlama) */}
                    <div className="bg-[#14171D] border border-white/15 rounded-b-xl px-4 py-2 sm:px-6 sm:py-2.5 md:px-8 md:py-3 shadow-[0_16px_40px_rgba(0,0,0,0.9)] flex flex-col items-center relative -mt-0.5 min-w-[140px] sm:min-w-[170px] md:min-w-[200px] clapper-body-animate">
                      <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#8A8F9A] mb-0.5">
                        {dict.game.clapperScene}
                      </span>
                      <span className="font-serif text-xl sm:text-2xl md:text-3xl font-black text-[#D9A441] tracking-wider action-text-flash drop-shadow-[0_2px_12px_rgba(217,164,65,0.4)]">
                        {dict.game.clapperAction}
                      </span>
                    </div>
                  </div>
                )}
              </div>

              {/* FAZ 1: 3... 2... 1... VİZÖR GERİ SAYIMI (HÜCRE [1,1] MERKEZİNDE: COL 3, ROW 3) */}
              {introPhase !== "ACTION" && (
                <div className="col-start-3 row-start-3 flex items-center justify-center w-full h-full relative z-30 pointer-events-none">
                  <div className="relative w-[84%] aspect-square rounded-full flex flex-col items-center justify-center bg-black/40 border border-[#D9A441]/55 shadow-[0_4px_24px_rgba(0,0,0,0.85)]">
                    {/* Merkez Kıl Çaprazı (Analog Film Reticle Lines) */}
                    <div className="absolute inset-x-0 top-1/2 -translate-y-1/2 h-px bg-[#D9A441]/25 pointer-events-none" />
                    <div className="absolute inset-y-0 left-1/2 -translate-x-1/2 w-px bg-[#D9A441]/25 pointer-events-none" />

                    {/* Dönen İnce Odak Çemberi */}
                    <div
                      className="absolute inset-1 rounded-full border border-dashed border-[#D9A441]/35 animate-spin pointer-events-none"
                      style={{ animationDuration: "12s" }}
                    />

                    {/* 3... 2... 1... Rakamı */}
                    <div
                      key={introPhase}
                      className="font-serif text-2xl sm:text-3xl md:text-4xl font-black text-[#D9A441] leading-none animate-in zoom-in-75 duration-200 select-none z-10"
                    >
                      {introPhase}
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Seçenek A + C: Projektör Oto-Fokus (Anamorfik Işık + 3. kare odak halkası) + KESTİK! / CUT! */}
          {(winningLine || winner === "DRAW") && !isReviewMode && (
            <div className="absolute inset-0 pointer-events-none z-20 grid grid-cols-4 grid-rows-4 gap-1 sm:gap-2">
              <div className="col-start-2 col-end-5 row-start-2 row-end-5 relative pointer-events-none overflow-hidden rounded-[10px] sm:rounded-xl">
                {winningLine && (
                  <div className="anim-anamorphic absolute inset-y-0 w-1/3 bg-gradient-to-r from-transparent via-[#F7D98C]/40 to-transparent mix-blend-screen" />
                )}

                <div
                  className={`anim-shutter-flash absolute inset-0 ${
                    winningLine ? "bg-[#F7D98C]" : "bg-[#E8E6E1]"
                  }`}
                />

                <div className="absolute inset-0 flex items-center justify-center z-20">
                  <div
                    className={`anim-cut-stamp-slam px-4 py-1.5 rounded-lg bg-[#0B0D12]/92 border-2 shadow-[0_12px_32px_rgba(0,0,0,0.9)] ${
                      winningLine ? "border-[#D9A441]" : "border-[#8A8F9A]/70"
                    }`}
                    style={{ animationDelay: "170ms" }}
                  >
                    <span
                      className={`font-serif text-xl sm:text-2xl font-black tracking-widest ${
                        winningLine ? "text-[#F7D98C]" : "text-[#E8E6E1]"
                      }`}
                    >
                      {winningLine
                        ? locale === "en"
                          ? "CUT!"
                          : "KESTİK!"
                        : decidedByFotoFinish
                        ? locale === "en"
                          ? "PHOTO FINISH!"
                          : "FOTO FİNİŞ!"
                        : locale === "en"
                        ? "DRAW!"
                        : "BERABERE!"}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
});
XoxBoard.displayName = "XoxBoard";

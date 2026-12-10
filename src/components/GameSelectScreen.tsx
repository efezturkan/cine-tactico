"use client";

import React, { useEffect, useState } from "react";
import { HelpCircle, Play, Send } from "lucide-react";
import { DECKS, type DeckDef, type DeckId } from "@/data/decks";
import { audio } from "@/utils/audio";
import { haptic } from "@/utils/haptics";
import { useTranslation } from "@/i18n";
import { LANE_TERM, MODE_TERM, tx } from "@/i18n/terms";
import { loadMastery, nextStep, tierFor, BRONZE_WINS, SILVER_WINS, type MasteryBook, type MasteryTier } from "@/features/decks/mastery";
import { isSeasonalDeckOpen } from "@/features/decks/seasonal";
import { BottomNav } from "./ui/BottomNav";

export type VizyonModeKey = "CLASSIC" | "REVERSE_CAST" | "CINE_CONCEPT";

interface GameSelectScreenProps {
  onBack: () => void;
  onStartMode?: (mode: VizyonModeKey) => void;
  onOpenDaily?: () => void;
  /** Seçkiden taze 3×3 ile bota karşı oyna */
  onPlayDeck: (deckId: DeckId) => void;
  /** Seçkiye kilitli özel salon aç ve davet et (yalnız çevrimiçi derlemede verilir) */
  onInviteDeck?: (deckId: DeckId) => void;
  onOpenOnline?: () => void;
  onOpenProfileModal?: () => void;
  onOpenHowToPlay?: () => void;
}

const LANE_LEVEL = { CAYLAK: 1, SEYIRCI: 2, SINEFIL: 3 } as const;
const TIER_COLOR: Record<Exclude<MasteryTier, "none">, string> = { bronze: "#B87333", silver: "#A8A8B3", gold: "#FF9F0A" };
const TIERS: Exclude<MasteryTier, "none">[] = ["bronze", "silver", "gold"];

function tierName(t: Exclude<MasteryTier, "none">, isEn: boolean): string {
  return t === "bronze" ? (isEn ? "Bronze" : "Bronz") : t === "silver" ? (isEn ? "Silver" : "Gümüş") : isEn ? "Gold" : "Altın";
}

/** Ustalık: üç basamak, kazanılan dolu daire, kazanılmayan halka (şekil ayrımı renge bağlı değil) */
function MasteryPips({ deck, book, isEn }: { deck: DeckDef; book: MasteryBook; isEn: boolean }) {
  const rec = book.records[deck.id];
  const have = tierFor(rec);
  const rank = { none: 0, bronze: 1, silver: 2, gold: 3 };
  const step = nextStep(rec);
  const label = step.next
    ? step.next === "gold"
      ? isEn ? "Next: Gold, a flawless 9/9 win" : "Sıradaki: Altın, kusursuz 9/9 galibiyet"
      : `${isEn ? "Next" : "Sıradaki"}: ${tierName(step.next, isEn)} ${step.have}/${step.need}`
    : isEn ? "Mastered" : "Ustalaşıldı";
  return (
    <div className="flex items-center gap-3 min-w-0" data-testid={`deck-mastery-${deck.id}`} data-tier={have}>
      <span className="inline-flex items-center gap-1.5 shrink-0" role="img" aria-label={`${isEn ? "Mastery" : "Ustalık"}: ${have === "none" ? (isEn ? "none" : "yok") : tierName(have, isEn)}`}>
        {TIERS.map((t) => {
          const earned = rank[have] >= rank[t];
          return (
            <svg key={t} viewBox="0 0 12 12" width={12} height={12} aria-hidden="true" data-pip={t} data-earned={earned ? "1" : "0"}>
              {earned ? <circle cx="6" cy="6" r="5" fill={TIER_COLOR[t]} /> : <circle cx="6" cy="6" r="4" fill="none" stroke={TIER_COLOR[t]} strokeWidth="1.5" opacity="0.7" />}
            </svg>
          );
        })}
      </span>
      <span className="text-[12px] text-muted truncate tabular-nums">{label}</span>
    </div>
  );
}

export const GameSelectScreen: React.FC<GameSelectScreenProps> = ({
  onBack,
  onPlayDeck,
  onInviteDeck,
  onOpenOnline,
  onOpenProfileModal,
  onOpenHowToPlay,
}) => {
  const { dict, locale } = useTranslation();
  const isEn = locale === "en";
  const [book, setBook] = useState<MasteryBook>({ records: {}, seen: [] });
  const [seasonal, setSeasonal] = useState(true);

  useEffect(() => {
    setBook(loadMastery());
    setSeasonal(isSeasonalDeckOpen());
  }, []);

  const tap = (fn: () => void) => () => {
    audio.playSelect();
    haptic.light();
    fn();
  };

  const decks = DECKS.filter((d) => !d.seasonal || seasonal);

  return (
    <div
      className={`w-full max-w-[430px] lg:max-w-[1040px] ${
        process.env.NEXT_PUBLIC_APP_TARGET === "web" ? "min-h-0 flex-[1_0_auto]" : "min-h-app"
      } flex flex-col font-sans bg-canvas select-none`}
    >
      <header className="relative px-5 lg:px-8 pt-8 pb-4 pr-16">
        <h1 className="text-[34px] leading-tight font-bold tracking-[-0.02em] text-fg">{dict.nav.gameSelect}</h1>
        <p className="text-[15px] text-muted mt-1" data-testid="decks-subline">
          {isEn ? "Fresh 3×3 every match · Online & Offline" : "Her maçta yeni 3×3 · Online ve Offline"}
        </p>
        {onOpenHowToPlay && (
          <button
            type="button"
            onClick={tap(onOpenHowToPlay)}
            className={`absolute right-3 top-7 w-11 h-11 flex items-center justify-center text-muted hover:text-fg transition-colors ${
              process.env.NEXT_PUBLIC_APP_TARGET === "web" ? "lg:hidden" : ""
            }`}
            aria-label={isEn ? "How to play" : "Nasıl oynanır"}
          >
            <HelpCircle className="w-5 h-5 stroke-[1.5]" />
          </button>
        )}
      </header>

      <main
        className={`flex-1 px-4 lg:px-8 pb-28 ${process.env.NEXT_PUBLIC_APP_TARGET === "web" ? "lg:pb-10" : ""} space-y-3 lg:space-y-0 lg:grid lg:grid-cols-2 lg:gap-4 lg:content-start`}
      >
        {decks.map((deck) => (
          <section
            key={deck.id}
            data-testid={`deck-card-${deck.id}`}
            aria-label={tx(deck, isEn)}
            className="min-w-0 rounded-2xl bg-board border border-white/10 overflow-hidden flex"
          >
            <span aria-hidden="true" className="w-[3px] shrink-0" style={{ backgroundColor: deck.accent }} />
            <div className="min-w-0 flex-1 p-4 flex flex-col gap-3">
              <div className="min-w-0">
                {deck.seasonal && (
                  <span data-testid="deck-seasonal-label" className="block text-[11px] font-semibold tracking-[0.14em] text-xo-x mb-1">
                    {isEn ? "DECEMBER SCREENING" : "ARALIK SEÇKİSİ"}
                  </span>
                )}
                <h2 className="text-[19px] font-semibold leading-snug text-fg break-words">{tx(deck, isEn)}</h2>
                <p className="text-[13px] text-muted mt-0.5 leading-snug break-words">{isEn ? deck.hintEn : deck.hintTr}</p>
                <div className="flex items-center gap-2 mt-2 text-[12px] text-muted flex-wrap">
                  <span>{tx(MODE_TERM[deck.mode], isEn)}</span>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1.5">
                    <span aria-hidden="true" className="inline-flex gap-0.5">
                      {[1, 2, 3].map((n) => (
                        <span key={n} className={`w-1.5 h-1.5 rounded-full ${n <= LANE_LEVEL[deck.lane] ? "bg-xo-x" : "bg-white/15"}`} />
                      ))}
                    </span>
                    <span>{tx(LANE_TERM[deck.lane], isEn)}</span>
                  </span>
                </div>
              </div>

              <MasteryPips deck={deck} book={book} isEn={isEn} />

              <div className="flex gap-2">
                <button
                  type="button"
                  data-testid={`deck-play-${deck.id}`}
                  onClick={tap(() => onPlayDeck(deck.id))}
                  className="min-h-[44px] flex-1 min-w-0 inline-flex items-center justify-center gap-2 rounded-xl bg-xo-x text-canvas text-sm font-bold transition active:scale-[0.98] focus-visible:outline focus-visible:outline-2 focus-visible:outline-xo-x"
                >
                  <Play className="w-4 h-4 shrink-0 fill-current" aria-hidden="true" />
                  <span className="truncate">{isEn ? "Play" : "Oyna"}</span>
                </button>
                {onInviteDeck && (
                  <button
                    type="button"
                    data-testid={`deck-invite-${deck.id}`}
                    onClick={tap(() => onInviteDeck(deck.id))}
                    className="min-h-[44px] flex-1 min-w-0 inline-flex items-center justify-center gap-2 rounded-xl border border-white/15 text-fg text-sm font-semibold hover:border-white/30 transition active:scale-[0.98] focus-visible:outline focus-visible:outline-2 focus-visible:outline-xo-x"
                  >
                    <Send className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span className="truncate">{isEn ? "1v1 Invite" : "1v1 Davet"}</span>
                  </button>
                )}
              </div>
            </div>
          </section>
        ))}
        <p className="text-[11px] text-muted lg:col-span-2 px-1 tabular-nums">
          {isEn ? `Bronze ${BRONZE_WINS} wins · Silver ${SILVER_WINS} wins · Gold flawless 9/9` : `Bronz ${BRONZE_WINS} galibiyet · Gümüş ${SILVER_WINS} galibiyet · Altın kusursuz 9/9`}
        </p>
      </main>

      <BottomNav
        activeTab="GAME_SELECT"
        onSelectTab={(tabId) => {
          if (tabId === "HOME") {
            onBack();
          } else if (tabId === "ONLINE") {
            if (onOpenOnline) onOpenOnline();
          } else if (tabId === "PROFILE") {
            if (onOpenProfileModal) onOpenProfileModal();
            else onBack();
          }
        }}
      />
    </div>
  );
};

export default GameSelectScreen;

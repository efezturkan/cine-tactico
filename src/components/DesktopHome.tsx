"use client";

import { WebFooter } from "@/web/components/WebFooter";
import React from "react";
import { Play, Flame, Settings, Volume2, VolumeX, Ticket, Clapperboard, Users, Compass, HelpCircle } from "lucide-react";
import { UserProfile } from "@/types/profile";
import { audio } from "@/utils/audio";
import { AvatarIcon } from "./ui/AvatarIcon";
import { Button } from "./ui/Button";
import { getDailyEditionNumber } from "@/utils/dateUtils";
import { useTranslation } from "@/i18n";
import { BRAND_WORDMARK } from "@/config/brand";
import type { ArenaModeKey } from "./HomeScreen";

/**
 * MASAÜSTÜ ANA EKRAN (yalnızca `web` hedefi, `lg:` ve üstü).
 * Telefon ekranı (HomeScreen) büyütülmez; aynı veri ve işleyicilerle ayrı bir kompozisyon çizilir:
 * üst çubuk + sol mod listesi + merkez sahne + sağ günlük/istatistik + altta SEO içeriği.
 * Yeni oyun mantığı yoktur: yalnızca HomeScreen'in işleyicilerini çağırır.
 */
export interface DesktopHomeProps {
  profile: UserProfile;
  modes: { id: ArenaModeKey; title: string; subLabel: string; heroSummary: string; color: string }[];
  activeMode: ArenaModeKey;
  onSelectMode: (m: ArenaModeKey) => void;
  onLaunch: () => void;
  onOpenDaily: () => void;
  onOpenGameSelect?: () => void;
  onOpenArchive?: () => void;
  onOpenStats?: () => void;
  onPlayOnline?: () => void;
  onOpenProfile: () => void;
  onOpenHowToPlay: () => void;
  onOpenSettings: () => void;
  muted: boolean;
  onToggleMute?: () => void;
}

const MODE_ICONS = { CLASSIC: Clapperboard, REVERSE_CAST: Users, CINE_CONCEPT: Compass } as const;

/** Süs amaçlı örnek tahta: oyun içi kare dilini (altın = X, mavi = O) göstermek için. aria-hidden. */
function SampleBoard() {
  const cells: ("X" | "O" | "?" | "")[] = ["X", "", "O", "", "?", "X", "O", "", ""];
  return (
    <div aria-hidden="true" className="[--sb:min(20rem,20vh,60vw)] lg:[--sb:min(20rem,38vh,60vw)] w-[var(--sb)] grid grid-cols-3 gap-[1.2vh] p-[1.4vh] rounded-2xl bg-[#0B0D12] border border-white/10 shrink-0">
      {cells.map((c, i) => (
        <div
          key={i}
          className={`aspect-square rounded-lg flex items-center justify-center text-lg font-serif font-bold border ${
            c === "X"
              ? "bg-[#D9A441] text-[#0B0D12] border-[#8E651B]"
              : c === "O"
              ? "bg-[#4FA3C7] text-[#0B0D12] border-[#2F6F8C] !rounded-full"
              : c === "?"
              ? "bg-[#181B22] text-[#D9A441] border-[#D9A441]/60 animate-pulse motion-reduce:animate-none"
              : "bg-[#181B22] border-white/5"
          }`}
        >
          {c === "?" ? "?" : ""}
        </div>
      ))}
    </div>
  );
}

export const DesktopHome: React.FC<DesktopHomeProps> = ({
  profile,
  modes,
  activeMode,
  onSelectMode,
  onLaunch,
  onPlayOnline,
  onOpenDaily,
  onOpenGameSelect,
  onOpenArchive,
  onOpenStats,
  onOpenProfile,
  onOpenHowToPlay,
  onOpenSettings,
  muted,
  onToggleMute,
}) => {
  const { dict, locale } = useTranslation();
  const isEn = locale === "en";
  const active = modes.find((m) => m.id === activeMode) ?? modes[0];
  // Klavye kısayolları (fare/klavye cihazları): 1-3 mod, D günlük, ? rehber. Modal açıkken ve yazı alanındayken çalışmaz.
  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.isContentEditable)) return;
      if (document.querySelector('[role="dialog"], [aria-modal="true"]')) return;
      if (window.matchMedia && !window.matchMedia("(min-width: 1024px)").matches) return;
      const idx = ["1", "2", "3"].indexOf(e.key);
      if (idx >= 0 && modes[idx]) {
        onSelectMode(modes[idx].id);
      } else if (e.key === "d" || e.key === "D") {
        onOpenDaily();
      } else if (e.key === "?") {
        onOpenHowToPlay();
      } else if (e.key === "Enter" && !(t && (t.tagName === "BUTTON" || t.tagName === "A" || t.tagName === "SUMMARY"))) {
        e.preventDefault();
        audio.playSelect();
        onLaunch();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [modes, onSelectMode, onOpenDaily, onOpenHowToPlay, onLaunch]);

  const winRate = profile.totalMatches > 0 ? Math.round((profile.wins / profile.totalMatches) * 100) : null;

  const steps = isEn
    ? [
        ["Read the two clues", "Each square sits where a row clue and a column clue cross: an actor, a director, a genre, a theme."],
        ["Name a film that fits both", "You have 12 seconds. Type the title; if it matches both clues the square is yours."],
        ["Take three in a line", "Row, column or diagonal wins the duel. Your opponent is playing the same board."],
      ]
    : [
        ["İki ipucunu oku", "Her kare, satır ve sütun ipucunun kesiştiği yerdedir: oyuncu, yönetmen, tür, tema."],
        ["İkisine de uyan filmi yaz", "12 saniyen var. Adı yaz; iki ipucuna da uyuyorsa kare senindir."],
        ["Yan yana üçü al", "Satır, sütun ya da çapraz üçlü düelloyu kazandırır. Rakibin aynı kadrajda oynar."],
      ];

  return (
    <div
      data-testid="desktop-home"
      className="hidden lg:flex w-full h-app overflow-hidden flex-col text-[#E8E6E1] font-sans"
      >
      <h1 className="sr-only">
        {isEn ? "Crosscut: free movie trivia duel in your browser" : "Crosscut: tarayıcıda ücretsiz film düellosu"}
      </h1>
      {/* ÜST ÇUBUK */}
      <header className="h-14 shrink-0 border-b border-white/10 bg-[#0B0D12]/80">
        <div className="max-w-[77.5rem] 2xl:max-w-[85rem] mx-auto h-full px-4 lg:px-8 flex items-center gap-3 lg:gap-8">
          <p translate="no" className="text-xl lg:text-2xl font-serif tracking-[0.12em] lg:tracking-[0.16em] shrink-0 text-[#F1EEE7] leading-none">
            {BRAND_WORDMARK[0]}
            <span style={{ color: active.color }} className="italic">·</span>
            {BRAND_WORDMARK[1]}
          </p>

          <nav aria-label={isEn ? "Main" : "Ana gezinme"} className="flex items-center gap-0 lg:gap-1 min-w-0 mr-auto">
            {[
              [isEn ? "Play" : "Oyna", onLaunch, "desktop-nav-play"],
              ...(onOpenGameSelect ? [[isEn ? "Boards" : "Vizyondakiler", onOpenGameSelect, "desktop-nav-boards"]] : []),
              [isEn ? "Daily Reel" : "Günün Kadrajı", onOpenDaily, "desktop-nav-daily"],
              ...(onOpenArchive ? [[isEn ? "Archive" : "Arşiv", onOpenArchive, "desktop-nav-archive"]] : []),
              ...(onOpenStats ? [[isEn ? "Stats" : "Sinefil sicili", onOpenStats, "desktop-nav-stats"]] : []),
            ].map(([label, fn, id]) => (
              <button
                key={id as string}
                type="button"
                data-testid={id as string}
                onClick={() => {
                  audio.playSelect();
                  (fn as () => void)();
                }}
                className="h-9 px-2 lg:px-3.5 rounded-lg text-sm font-medium whitespace-nowrap text-[#A5A8B0] hover:text-[#F1EEE7] hover:bg-white/[0.05] transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#D9A441]"
              >
                {label as string}
              </button>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            <div
              className="flex items-center gap-1.5 h-9 px-3 rounded-xl bg-[#181B22] border border-white/10 text-sm font-mono font-bold text-[#D9A441]"
              title={`${isEn ? "Daily streak" : "Günlük seri"}: ${profile.dailyStreak || 0}`}
            >
              <Flame className="w-4 h-4 fill-[#D9A441]" />
              {profile.dailyStreak || 0}
            </div>
            <Button variant="icon" data-testid="desktop-nav-howto" onClick={onOpenHowToPlay} aria-label={isEn ? "How to play" : "Nasıl oynanır"}>
              <HelpCircle className="w-4 h-4" />
            </Button>
            {onToggleMute && (
              <Button variant="icon" onClick={onToggleMute} aria-label={isEn ? "Sound on / off" : "Sesi Aç / Kapat"}>
                {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4 text-[#D9A441]" />}
              </Button>
            )}
            <Button variant="icon" onClick={onOpenSettings} aria-label={dict.settings.title}>
              <Settings className="w-4 h-4" />
            </Button>
            <button
              type="button"
              onClick={() => {
                audio.playSelect();
                onOpenProfile();
              }}
              className="flex items-center gap-2.5 h-10 pl-1 pr-2 lg:pr-3 rounded-xl hover:bg-white/[0.05] transition"
              title={dict.nav.profile}
            >
              <span className="w-8 h-8 rounded-xl overflow-hidden border border-white/15 bg-[#14171D]">
                <AvatarIcon id={profile.avatarId} className="w-full h-full rounded-xl" />
              </span>
              <span className="hidden xl:inline text-sm font-semibold max-w-[140px] truncate">{profile.username}</span>
            </button>
          </div>
        </div>
      </header>

      {/* ANA IZGARA */}
      <main className="flex-1 min-h-0 w-full max-w-[77.5rem] 2xl:max-w-[85rem] mx-auto px-4 md:px-6 lg:px-8 py-[2vh] grid grid-cols-1 grid-rows-[auto_minmax(0,1fr)_minmax(0,auto)] lg:grid-rows-1 lg:grid-cols-[minmax(220px,270px)_minmax(0,1fr)_minmax(240px,300px)] gap-[2vh] lg:gap-6 items-stretch">
        {/* SOL: modlar */}
        <aside aria-label={isEn ? "Game modes" : "Oyun modları"} className="min-h-0 overflow-y-auto">
          <div role="radiogroup" aria-label={isEn ? "Select Game Mode" : "Oyun Modu Seçimi"} className="grid grid-cols-3 gap-2.5 lg:flex lg:flex-col">
            {modes.map((m) => {
              const Icon = MODE_ICONS[m.id];
              const selected = m.id === activeMode;
              return (
                <button
                  key={m.id}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  data-testid={`desktop-mode-${m.id}`}
                  onClick={() => {
                    audio.playSelect();
                    onSelectMode(m.id);
                  }}
                  className={`text-left p-3 lg:p-4 rounded-2xl flex items-start gap-3 transition bg-[#14171D] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#D9A441] ${
                    selected ? "border-[1.5px] border-[#D9A441]" : "border border-white/10 hover:border-white/25"
                  }`}
                >
                  <span
                    className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
                    style={{ backgroundColor: selected ? "rgba(217,164,65,0.15)" : "rgba(255,255,255,0.04)", color: selected ? "#D9A441" : "#8A8F9A" }}
                  >
                    <Icon className="w-4 h-4" />
                  </span>
                  <span className="min-w-0">
                    <span className={`block text-sm font-serif font-bold ${selected ? "text-[#F1EEE7]" : "text-[#C9CCD3]"}`}>{m.title}</span>
                    <span className="block text-xs text-[#8A8F9A] mt-0.5 leading-snug">{m.subLabel}</span>
                  </span>
                </button>
              );
            })}
          </div>
        </aside>

        {/* MERKEZ: sahne */}
        <section className="min-h-0 rounded-3xl border border-white/10 bg-[#14171D] relative overflow-hidden px-6 lg:px-10 py-[2vh] flex flex-col items-center justify-center text-center">
          <div className="absolute top-4 left-4 w-4 h-4 border-t-2 border-l-2 border-[#D9A441] rounded-tl-sm" />
          <div className="absolute top-4 right-4 w-4 h-4 border-t-2 border-r-2 border-[#D9A441] rounded-tr-sm" />
          <div className="absolute bottom-4 left-4 w-4 h-4 border-b-2 border-l-2 border-[#D9A441] rounded-bl-sm" />
          <div className="absolute bottom-4 right-4 w-4 h-4 border-b-2 border-r-2 border-[#D9A441] rounded-br-sm" />
          <h2 className="text-2xl lg:text-3xl font-serif font-bold tracking-wide text-[#F1EEE7] text-balance">{active.title}</h2>
          <p className="text-sm text-[#A5A8B0] mt-2 max-w-md leading-relaxed">{active.heroSummary}</p>
          <div className="my-[2.5vh]">
            <SampleBoard />
          </div>
          <Button
            variant="primary"
            data-testid="desktop-start-duel-btn"
            autoFocus
            onClick={() => {
              audio.playSelect();
              onLaunch();
            }}
            className="w-full max-w-sm"
          >
            <Play className="w-4 h-4 fill-current" />
            <span>{isEn ? "ENTER DUEL" : "DÜELLOYA GİR"}</span>
          </Button>
          {onPlayOnline && (
            <Button
              variant="secondary"
              data-testid="desktop-online-btn"
              onClick={() => {
                audio.playSelect();
                onPlayOnline();
              }}
              className="w-full max-w-sm mt-3"
            >
              <span>{isEn ? "PLAY ONLINE" : "ONLINE OYNA"}</span>
            </Button>
          )}
          <p className="text-xs text-[#8A8F9A] mt-3">
            {isEn ? "No sign-up. Online match with a stranger, or offline against the bot." : "Kayıt yok. Yabancıyla online maç ya da botla çevrimdışı."}
          </p>
          <p className="mt-[1.5vh] text-[11px] font-mono text-[#8A8F9A]/70 hidden xl:block [@media(pointer:coarse)]:hidden [@media(max-height:700px)]:hidden" aria-hidden="true">
            {isEn ? "1 2 3 modes · Enter start · D daily · ? help" : "1 2 3 mod · Enter başla · D günlük · ? rehber"}
          </p>
        </section>

        {/* SAĞ: günlük + istatistik */}
        <aside className="min-h-0 grid grid-cols-2 gap-3 lg:flex lg:flex-col overflow-y-auto">
          <button
            type="button"
            data-testid="desktop-daily-card"
            onClick={() => {
              audio.playSelect();
              onOpenDaily();
            }}
            className="text-left p-4 rounded-2xl flex flex-col justify-center bg-[#14171D] border border-dashed border-[#D9A441]/35 hover:border-[#D9A441]/60 transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#D9A441]"
          >
            <span className="flex items-center gap-3">
              <span className="w-10 h-10 rounded-xl bg-[#181B22] border border-[#D9A441]/40 flex flex-col items-center justify-center shrink-0">
                <Ticket className="w-4 h-4 text-[#D9A441]" />
                <span className="text-[9px] font-mono font-bold text-[#D9A441]">NO.{getDailyEditionNumber()}</span>
              </span>
              <span className="min-w-0">
                <span className="block text-sm font-serif font-bold text-[#F1EEE7]">{dict.home.dailyBoardTitle}</span>
                <span className="block text-xs text-[#8A8F9A] mt-0.5 leading-snug">{dict.home.dailyBoardSub}</span>
              </span>
            </span>
            <span className="block mt-3 text-xs font-bold text-[#D9A441]">{isEn ? "Open Ticket" : "Bileti Aç"}</span>
          </button>

          <div className="p-4 rounded-2xl bg-[#14171D] border border-white/10">
            <h2 className="text-sm font-serif font-bold text-[#F1EEE7] mb-3">{isEn ? "Your record" : "Kaydın"}</h2>
            <dl className="grid grid-cols-2 gap-3 text-center">
              {[
                [isEn ? "Matches" : "Maç", profile.totalMatches],
                [isEn ? "Wins" : "Galibiyet", profile.wins],
                [isEn ? "Win rate" : "Kazanma", winRate === null ? "-" : `${winRate}%`],
                [isEn ? "Best combo" : "En iyi seri", profile.highestCombo],
              ].map(([k, v]) => (
                <div key={k as string} className="rounded-xl bg-[#181B22] py-3">
                  <dd className="text-xl font-mono font-bold tabular-nums text-[#F1EEE7]">{v as React.ReactNode}</dd>
                  <dt className="text-[11px] text-[#8A8F9A] mt-0.5">{k as string}</dt>
                </div>
              ))}
            </dl>
          </div>

          <details className="col-span-2 lg:col-span-1 group rounded-2xl bg-[#14171D] border border-white/10 text-sm" data-testid="desktop-how-details">
            <summary className="cursor-pointer list-none flex items-center gap-2 p-3 text-xs font-semibold text-[#A5A8B0] hover:text-[#E8E6E1] [&::-webkit-details-marker]:hidden">
              <HelpCircle className="w-4 h-4 shrink-0" />
              {isEn ? "How does the duel work?" : "Düello nasıl işliyor?"}
            </summary>
            <div className="px-3 pb-3 space-y-2.5">
              <p className="text-xs text-[#A5A8B0] leading-relaxed">
                {isEn
                  ? "Crosscut is a free movie trivia game on a 3x3 grid. Every square is the crossing of two film clues, and you take it by naming a film that fits both."
                  : "Crosscut, 3x3 bir ızgarada oynanan ücretsiz film bilgi oyunudur. Her kare iki film ipucunun kesişimidir; ikisine de uyan bir filmi yazarak kareyi alırsın."}
              </p>
              <ol className="space-y-2">
                {steps.map(([h, p]) => (
                  <li key={h}>
                    <h3 className="text-xs font-serif font-bold text-[#F1EEE7]">{h}</h3>
                    <p className="text-[11px] text-[#8A8F9A] leading-relaxed">{p}</p>
                  </li>
                ))}
              </ol>
            </div>
          </details>
        </aside>
      </main>

      <WebFooter compact />
    </div>
  );
};

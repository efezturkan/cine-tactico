"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { GameView } from "@/features/gameplay/components/GameView";
import { Button } from "@/components/ui/Button";
import { useTranslation } from "@/i18n";
import { MOVIES_DATABASE } from "@/content/adapters/gameCatalog";
import { calculateCellRarity, findMatchingMovies } from "@/core";
import type { CellAnswer, Movie, PlayerSymbol } from "@/core";
import type { UserProfile } from "@/types/profile";
import type { BotOpponentProfile } from "@/data/boards";
import { online } from "./client";
import { CLOCK_GRACE_MS, POLL_MS, SHOT_CLOCK_MS, OnlineMode, PublicMatch, Side, WireCell } from "./protocol";

const flip = (s: Side): PlayerSymbol => s as PlayerSymbol;

interface Props {
  profile: UserProfile;
  mode: OnlineMode;
  muted: boolean;
  onToggleMute: () => void;
  onExit: () => void;
  onPlayBot: () => void;
  onOpenProfile: () => void;
  onOpenHelp: () => void;
  /** Davet bağlantısından gelen oda kodu: doğrudan o odaya katılır. */
  initialRoom?: string;
}

type Intent = { kind: "choose" } | { kind: "quick" } | { kind: "create" } | { kind: "join"; code: string };

/**
 * Misafir online maç: eşleşme + sunucu hakemli oyun.
 * Görünüm her zaman "ben X'im" perspektifindedir; sunucudaki gerçek taraf yalnızca hamle gönderirken kullanılır.
 */
export function OnlineGame(props: Props) {
  const { dict, locale } = useTranslation();
  const isEn = locale === "en";
  const [intent, setIntent] = useState<Intent>(() => (props.initialRoom ? { kind: "join", code: props.initialRoom } : { kind: "choose" }));
  const [codeInput, setCodeInput] = useState("");
  const [roomCode, setRoomCode] = useState<string | null>(null);
  const [errKind, setErrKind] = useState<"net" | "room-gone" | "room-self">("net");
  const [copied, setCopied] = useState(false);
  const [phase, setPhase] = useState<"searching" | "playing" | "error">("searching");
  const [waited, setWaited] = useState(0);
  const [match, setMatch] = useState<PublicMatch | null>(null);
  const [skew, setSkew] = useState(0);
  const [tick, setTick] = useState(0);
  const [activeCell, setActiveCell] = useState<number | null>(null);
  const [hint, setHint] = useState<string | null>(null);
  const [shaking, setShaking] = useState<number | null>(null);
  const [intro, setIntro] = useState(true);
  const [confirmLeave, setConfirmLeave] = useState(false);
  const [searchEpoch, setSearchEpoch] = useState(0);
  const matchIdRef = useRef<string | null>(null);
  const busyRef = useRef(false);
  const name = props.profile.username || "Guest";

  // ── 1. Eşleşme: hızlı sıra ya da özel oda; 1 sn'de bir durum sor ──────────────────
  useEffect(() => {
    if (intent.kind === "choose") return;
    let dead = false;
    let timer: ReturnType<typeof setInterval> | null = null;
    setPhase("searching");
    setWaited(0);
    setMatch(null);
    setRoomCode(null);
    setErrKind("net");
    matchIdRef.current = null;
    setIntro(true);
    const started = Date.now();

    const matched = (id: string) => {
      if (dead || matchIdRef.current) return;
      matchIdRef.current = id;
      void online.match(id).then((m) => {
        if (dead) return;
        setSkew(m.serverNow - Date.now());
        setMatch(m);
        setPhase("playing");
      }).catch(() => !dead && setPhase("error"));
    };
    const poll = (withMode: boolean) => {
      timer = setInterval(() => {
        setWaited(Math.floor((Date.now() - started) / 1000));
        online.status(name, withMode ? props.mode : undefined).then((s) => s.status === "matched" && matched(s.matchId)).catch(() => {});
      }, POLL_MS);
    };
    const fail = (e: unknown) => {
      if (dead) return;
      const msg = String((e as Error)?.message ?? "");
      setErrKind(msg === "404" ? "room-gone" : msg === "409" ? "room-self" : "net");
      setPhase("error");
    };

    if (intent.kind === "quick") {
      online.join(name, props.mode).then((r) => {
        if (dead) return;
        if (r.status === "matched") return matched(r.matchId);
        poll(true);
      }).catch(fail);
    } else if (intent.kind === "create") {
      online.roomCreate(name, props.mode).then((r) => {
        if (dead) return;
        setRoomCode(r.code);
        poll(false);
      }).catch(fail);
    } else {
      online.roomJoin(name, intent.code).then((r) => {
        if (dead) return;
        if (r.status === "matched") matched(r.matchId);
      }).catch(fail);
    }

    return () => {
      dead = true;
      if (timer) clearInterval(timer);
      if (!matchIdRef.current) void online.leave().catch(() => {});
    };
  }, [name, props.mode, searchEpoch, intent]);

  // ── 2. Maç: 1 sn'de bir sunucu durumu; bitince durur ─────────────────────────────
  useEffect(() => {
    if (phase !== "playing" || !match || match.winner !== null) return;
    const t = setInterval(() => {
      if (busyRef.current || !matchIdRef.current) return;
      online.match(matchIdRef.current).then((m) => {
        setSkew(m.serverNow - Date.now());
        setMatch((prev) => (prev && prev.version > m.version ? prev : m));
      }).catch(() => {});
    }, POLL_MS);
    return () => clearInterval(t);
  }, [phase, match?.winner, match?.id]);

  // Saat görüntüsü: 250 ms'de bir yeniden çiz
  useEffect(() => {
    if (phase !== "playing") return;
    const t = setInterval(() => setTick((n) => n + 1), 250);
    return () => clearInterval(t);
  }, [phase]);

  const me: Side = match?.me ?? "X";
  const view = useCallback((s: Side | "NEUTRAL" | "DRAW"): PlayerSymbol | "NEUTRAL" | "DRAW" => (s === "NEUTRAL" || s === "DRAW" ? s : s === me ? "X" : "O"), [me]);

  // ── Görünüm: kareler (film nesnesi yerel veritabanından geri kurulur) ──────────────
  const cells = useMemo<(CellAnswer | null)[]>(() => {
    if (!match) return Array(9).fill(null);
    return match.cells.map((c: WireCell | null, i: number) => {
      if (!c) return null;
      if (c.by === "NEUTRAL") return { movie: MOVIES_DATABASE[0], answeredBy: "NEUTRAL", timestamp: 0, isLockedNeutral: true } as CellAnswer;
      const movie = MOVIES_DATABASE.find((m) => m.id === c.movieId) ?? MOVIES_DATABASE[0];
      const row = match.board.rows[Math.floor(i / 3)], col = match.board.cols[i % 3];
      const rar = calculateCellRarity(movie, findMatchingMovies(row, col, undefined, "FILM"));
      return { movie, answeredBy: view(c.by) as PlayerSymbol, timestamp: i, rarityTier: rar.tier, rarityScore: c.rarityScore, pointsEarned: c.points } as CellAnswer;
    });
  }, [match, view]);

  const seconds = useMemo(() => {
    if (!match || match.winner !== null || intro) return SHOT_CLOCK_MS / 1000;
    const left = match.deadline - CLOCK_GRACE_MS - (Date.now() + skew);
    return Math.max(0, Math.min(SHOT_CLOCK_MS / 1000, Math.ceil(left / 1000)));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [match, skew, tick, intro]);

  const transientHint = useCallback((msg: string) => {
    setHint(msg);
    window.setTimeout(() => setHint((h) => (h === msg ? null : h)), 2600);
  }, []);

  const message = useCallback((code?: string) => {
    switch (code) {
      case "wrong": return dict.game.msgWrongMovie;
      case "used": return dict.game.msgMovieUsed;
      case "taken": return dict.game.msgCellTaken;
      case "burned": return dict.game.msgCellBurned;
      case "over": return dict.game.msgGameOver;
      case "turn": return isEn ? "Wait for your turn." : "Sıra rakipte.";
      default: return isEn ? "Move not accepted." : "Hamle kabul edilmedi.";
    }
  }, [dict, isEn]);

  const myTurn = !!match && match.winner === null && match.turn === me && !intro;

  const onCellSelect = (i: number) => {
    if (!match || match.winner !== null) return;
    if (!myTurn) return transientHint(isEn ? "Wait for your turn." : "Sıra rakipte.");
    if (match.cells[i] !== null) return transientHint(dict.game.msgCellTaken);
    if (match.attempts[i]?.[me]) return transientHint(dict.game.msgCellBurned);
    setActiveCell(i);
  };

  const onMovieChosen = (movie: Movie) => {
    if (!match || activeCell === null || busyRef.current) return;
    const cell = activeCell;
    busyRef.current = true;
    online.move(match.id, cell, movie.id).then((r) => {
      setSkew(r.match.serverNow - Date.now());
      setMatch(r.match);
      setActiveCell(null);
      if (!r.ok) {
        setShaking(cell);
        window.setTimeout(() => setShaking(null), 500);
        transientHint(message(r.code));
      }
    }).catch(() => transientHint(isEn ? "Connection lost. Retrying." : "Bağlantı koptu, yeniden deneniyor.")).finally(() => { busyRef.current = false; });
  };

  const leave = () => {
    if (matchIdRef.current && match && match.winner === null) void online.forfeit(matchIdRef.current).catch(() => {});
    props.onExit();
  };

  const inviteUrl = roomCode && typeof window !== "undefined" ? `${window.location.origin}/?oda=${roomCode}` : "";
  const shareInvite = async () => {
    const text = isEn ? `Play Crosscut with me: ${inviteUrl}` : `Crosscut'ta bana karşı oyna: ${inviteUrl}`;
    try {
      if (navigator.share) { await navigator.share({ text }); return; }
      await navigator.clipboard.writeText(inviteUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch { /* kullanıcı paylaşımı kapattı */ }
  };
  const goJoin = () => {
    const c = codeInput.toUpperCase().replace(/[^A-Z0-9]/g, "");
    if (c.length === 5) setIntent({ kind: "join", code: c });
  };

  // ── Seçim ekranı ────────────────────────────────────────────────────────────
  if (intent.kind === "choose") {
    return (
      <main className="h-app w-full flex flex-col items-center justify-center px-6 text-center bg-[#0B0D12] text-[#E8E6E1] overflow-y-auto" data-testid="online-choose">
        <h1 className="font-serif text-2xl sm:text-3xl font-bold text-balance">{isEn ? "Play online" : "Online oyna"}</h1>
        <p className="mt-3 text-sm text-[#A5A8B0] max-w-sm text-pretty">{isEn ? `Playing as ${name}. No account needed.` : `${name} olarak oynuyorsun. Hesap gerekmez.`}</p>
        <div className="mt-8 w-full max-w-xs flex flex-col gap-3">
          <Button variant="primary" onClick={() => setIntent({ kind: "quick" })} data-testid="online-quick">{isEn ? "Quick match" : "Hızlı eşleş"}</Button>
          <Button variant="secondary" onClick={() => setIntent({ kind: "create" })} data-testid="online-create-room">{isEn ? "Create a private room" : "Özel oda kur"}</Button>
          <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); goJoin(); }}>
            <input
              value={codeInput}
              onChange={(e) => setCodeInput(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 5))}
              placeholder={isEn ? "Room code" : "Oda kodu"}
              aria-label={isEn ? "Room code" : "Oda kodu"}
              autoComplete="off" autoCapitalize="characters" spellCheck={false} inputMode="text"
              className="min-w-0 flex-1 rounded-xl border border-white/15 bg-white/5 px-4 py-3 text-center font-mono tracking-[0.3em] uppercase text-[#E8E6E1] placeholder:tracking-normal placeholder:text-[#A5A8B0]"
              data-testid="online-code-input"
            />
            <Button variant="secondary" type="submit" disabled={codeInput.length !== 5} data-testid="online-join-room">{isEn ? "Join" : "Katıl"}</Button>
          </form>
          <Button variant="inline" onClick={props.onExit} data-testid="online-cancel">{isEn ? "Back" : "Geri"}</Button>
        </div>
      </main>
    );
  }

  // ── Eşleşme ekranı ───────────────────────────────────────────────────────────
  if (phase !== "playing" || !match) {
    return (
      <main className="h-app w-full flex flex-col items-center justify-center px-6 text-center bg-[#0B0D12] text-[#E8E6E1]" data-testid="online-lobby">
        <h1 className="font-serif text-2xl sm:text-3xl font-bold text-balance">
          {phase === "error"
            ? errKind === "room-gone" ? (isEn ? "Room not found" : "Oda bulunamadı")
            : errKind === "room-self" ? (isEn ? "That's your own room" : "Bu senin odan")
            : (isEn ? "Can't reach the arena" : "Arenaya ulaşılamıyor")
            : intent.kind === "create" ? (isEn ? "Send this to your friend" : "Arkadaşına gönder")
            : intent.kind === "join" ? (isEn ? "Joining the room" : "Odaya katılınıyor")
            : isEn ? "Finding an opponent" : "Rakip aranıyor"}
        </h1>
        <p className="mt-3 text-sm text-[#A5A8B0] max-w-sm text-pretty">
          {phase === "error" && errKind === "room-gone"
            ? isEn ? "The code is wrong, the room is full, or the invite expired (15 min)." : "Kod yanlış, oda dolu ya da davetin süresi doldu (15 dk)."
            : phase === "error" && errKind === "room-self"
            ? isEn ? "Open the link on your friend's device." : "Bağlantıyı arkadaşının cihazında aç."
            : phase === "error"
            ? isEn ? "The connection failed. Check your network and try again, or play the bot." : "Bağlantı kurulamadı. Ağını kontrol edip yeniden dene ya da botla oyna."
            : isEn ? `Playing as ${name}. No account needed.` : `${name} olarak oynuyorsun. Hesap gerekmez.`}
        </p>
        {phase === "searching" && intent.kind === "create" && roomCode && (
          <div className="mt-6 flex flex-col items-center gap-3" data-testid="online-room">
            <p className="font-mono text-4xl font-bold tracking-[0.35em] text-[#D9A441]" data-testid="online-room-code">{roomCode}</p>
            <p className="text-xs text-[#A5A8B0] break-all max-w-xs" data-testid="online-room-link">{inviteUrl}</p>
            <Button variant="primary" onClick={shareInvite} data-testid="online-share">{copied ? (isEn ? "Link copied" : "Bağlantı kopyalandı") : isEn ? "Share invite link" : "Davet bağlantısını paylaş"}</Button>
            <p className="text-sm text-[#A5A8B0]">{isEn ? "Waiting for your friend…" : "Arkadaşın bekleniyor…"}</p>
          </div>
        )}
        {phase === "searching" && intent.kind !== "create" && (
          <p className="mt-6 font-mono text-lg tabular-nums text-[#D9A441]" aria-live="polite" data-testid="online-waited">
            {String(Math.floor(waited / 60)).padStart(2, "0")}:{String(waited % 60).padStart(2, "0")}
          </p>
        )}
        <div className="mt-8 w-full max-w-xs flex flex-col gap-3">
          {phase === "error" && (
            <Button variant="primary" onClick={() => setSearchEpoch((n) => n + 1)}>{isEn ? "Try again" : "Yeniden dene"}</Button>
          )}
          {intent.kind === "quick" && (phase === "error" || waited >= 20) && (
            <Button variant="secondary" onClick={props.onPlayBot} data-testid="online-play-bot">{isEn ? "Play the bot now" : "Şimdi botla oyna"}</Button>
          )}
          <Button variant="inline" onClick={() => setIntent({ kind: "choose" })} data-testid="online-cancel">{isEn ? "Cancel" : "Vazgeç"}</Button>
        </div>
      </main>
    );
  }

  const oppSide: Side = me === "X" ? "O" : "X";
  const opponent = {
    name: match.names[oppSide],
    rankTitle: "",
    level: 1,
    avatarId: "",
    difficulty: "MEDIUM",
    rating: 0,
    style: "BALANCED",
    quote: { tr: "", en: "" },
  } as unknown as BotOpponentProfile;
  const winner = match.winner === null ? null : (view(match.winner) as PlayerSymbol | "DRAW");
  const attempts = Object.fromEntries(Object.entries(match.attempts));
  void attempts;

  return (
    <GameView
      board={match.board}
      boardIndex={0}
      cells={cells}
      currentTurn={view(match.turn) as PlayerSymbol}
      winner={winner}
      winningLine={match.winningLine}
      decidedByFotoFinish={match.decidedByFotoFinish}
      secondsRemaining={seconds}
      customShotClock={SHOT_CLOCK_MS / 1000}
      isBotThinking={false}
      botStatusMessage=""
      scoreX={me === "X" ? match.scoreX : match.scoreO}
      scoreO={me === "X" ? match.scoreO : match.scoreX}
      comboStreak={0}
      lastEarnedPoints={0}
      totalArcadeScore={0}
      mode="VS_BOT"
      botDifficulty="MEDIUM"
      profile={props.profile}
      muted={props.muted}
      hintMessage={hint}
      activeCellIndex={activeCell}
      movieSearchError={null}
      usedMovieIds={match.usedMovieIds}
      contentPool="HYBRID"
      isGoldenReelActive={false}
      goldenReelQuestion=""
      showSurrenderConfirm={confirmLeave}
      pendingSwitchMode={null}
      pendingOpponent={opponent}
      pendingBoardIndex={0}
      isIntroActive={intro}
      onCompleteIntro={() => setIntro(false)}
      shakingCellIndex={shaking}
      onToggleMute={props.onToggleMute}
      onHeaderReset={() => setConfirmLeave(true)}
      onRequestExitGame={() => (match.winner === null ? setConfirmLeave(true) : props.onExit())}
      onOpenProfile={props.onOpenProfile}
      onOpenHelp={props.onOpenHelp}
      onOpenDailyShare={() => {}}
      onSwitchMode={() => {}}
      onSelectDifficulty={() => {}}
      onNextBoard={() => {}}
      onCellSelect={onCellSelect}
      onCloseSearchModal={() => setActiveCell(null)}
      onMovieChosen={onMovieChosen}
      onActorChosen={() => {}}
      onResolveGoldenReelAnswer={() => ({ success: false })}
      onResolveGoldenReelTimeout={() => {}}
      onPlayAgain={() => (intent.kind === "quick" ? setSearchEpoch((n) => n + 1) : setIntent({ kind: "choose" }))}
      onBackToHome={props.onExit}
      onCancelSurrender={() => setConfirmLeave(false)}
      onConfirmSurrender={leave}
    />
  );
}

"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { GameView } from "@/features/gameplay/components/GameView";
import { Button } from "@/components/ui/Button";
import { useTranslation } from "@/i18n";
import { MOVIES_DATABASE } from "@/content/adapters/gameCatalog";
import { calculateCellRarity, calculateActorRarity, findMatchingMovies } from "@/core";
import type { CellAnswer, Movie, PlayerSymbol } from "@/core";
import type { UserProfile } from "@/types/profile";
import type { BotOpponentProfile } from "@/data/boards";
import { online } from "./client";
import { OnlineLobby, MODE_LABEL, LANE_LABEL, clockLabel } from "./OnlineLobby";
import { activeMatch, recordOnlineResult } from "./onlineRecord";
import { cleanNick } from "../shared/nicknames";
import { CLOCK_GRACE_MS, POLL_WAIT_MS, POLL_HOST_MS, POLL_OWN_TURN_MS, QUICK_SEARCH_MAX_S, DEFAULT_ROOM, OnlineMode, PublicMatch, RoomSettings, Side, WireCell } from "../shared/protocol";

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
  /** Lobide ad değişince profil kartındaki ad da değişir (tek kimlik). */
  onRename: (name: string) => void;
  /** Davet bağlantısından gelen oda kodu: doğrudan o odaya katılır. */
  initialRoom?: string;
}

type Intent = { kind: "choose" } | { kind: "resume"; id: string } | { kind: "quick" } | { kind: "create"; cfg: RoomSettings; pub: boolean } | { kind: "join"; code: string };

/**
 * Misafir online maç: eşleşme + sunucu hakemli oyun.
 * Görünüm her zaman "ben X'im" perspektifindedir; sunucudaki gerçek taraf yalnızca hamle gönderirken kullanılır.
 */
export function OnlineGame(props: Props) {
  const { dict, locale } = useTranslation();
  const isEn = locale === "en";
  const [intent, setIntent] = useState<Intent>(() => {
    if (props.initialRoom) return { kind: "join", code: props.initialRoom };
    const live = activeMatch.get(); // sekme yenilendiyse süren maça dön
    return live ? { kind: "resume", id: live } : { kind: "choose" };
  });
  const [roomCode, setRoomCode] = useState<string | null>(null);
  const [errKind, setErrKind] = useState<"net" | "room-gone" | "room-full" | "room-self" | "no-opponent" | "day-full" | "lobby-full" | "busy">("net");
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
  // Tek kimlik: ad profil kartındaki addır (ProfileModal'dan da değiştirilir)
  const name = props.profile.username;
  const setName = (n: string) => props.onRename(n);
  const playName = cleanNick(name) || "Guest";
  const lastFetchRef = useRef(0);
  const matchRef = useRef<PublicMatch | null>(null);
  const skewRef = useRef(0);
  matchRef.current = match;
  skewRef.current = skew;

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
      activeMatch.set(id);
      void online.match(id).then((m) => {
        if (dead) return;
        lastFetchRef.current = Date.now();
        setSkew(m.serverNow - Date.now());
        setMatch(m);
        setIntro(m.version === 0);
        setPhase("playing");
      }).catch(() => { activeMatch.clear(); if (!dead) setPhase("error"); });
    };
    const fail = (e: unknown) => {
      if (dead) return;
      const msg = String((e as Error)?.message ?? "");
      setErrKind(
        msg === "room-gone" || msg === "404" ? "room-gone"
        : msg === "room-full" ? "room-full" : msg === "room-self" ? "room-self"
        : msg === "day-full" ? "day-full" : msg === "lobby-full" ? "lobby-full"
        : msg === "busy" || msg === "rate" || msg === "503" || msg === "429" ? "busy" : "net"
      );
      setPhase("error");
    };
    // Bekleme yoklaması: 2 komutluk `status`; rakip bulunamazsa ya da oda süresi dolarsa bırakılır
    const poll = (everyMs: number, maxS: number, onGiveUp: () => void) => {
      timer = setInterval(() => {
        const sec = Math.floor((Date.now() - started) / 1000);
        setWaited(sec);
        if (sec >= maxS) {
          if (timer) clearInterval(timer);
          void online.leave().catch(() => {});
          onGiveUp();
          return;
        }
        online.status(playName).then((s) => s.status === "matched" && matched(s.matchId)).catch(() => {});
      }, everyMs);
    };

    if (intent.kind === "quick") {
      online.join(playName, props.mode).then((r) => {
        if (dead) return;
        if (r.status === "matched") return matched(r.matchId);
        poll(POLL_WAIT_MS, QUICK_SEARCH_MAX_S, () => !dead && (setErrKind("no-opponent"), setPhase("error")));
      }).catch(fail);
    } else if (intent.kind === "create") {
      online.roomCreate(playName, intent.cfg, intent.pub).then((r) => {
        if (dead) return;
        setRoomCode(r.code);
        poll(POLL_HOST_MS, 900, () => !dead && (setErrKind("room-gone"), setPhase("error")));
      }).catch(fail);
    } else if (intent.kind === "resume") {
      online.match(intent.id).then((m) => {
        if (dead) return;
        if (m.winner !== null) { activeMatch.clear(); setIntent({ kind: "choose" }); return; }
        matched(intent.id);
      }).catch(() => { activeMatch.clear(); if (!dead) setIntent({ kind: "choose" }); });
    } else {
      online.roomJoin(playName, intent.code).then((r) => {
        if (dead) return;
        if (r.status === "matched") matched(r.matchId);
      }).catch(fail);
    }

    // Sekme kapanırsa oda/sıra anında kapanır (kapanamazsa 30 sn sonra kendiliğinden düşer)
    const onHide = () => { if (!matchIdRef.current) online.leaveBeacon(); };
    window.addEventListener("pagehide", onHide);

    return () => {
      dead = true;
      window.removeEventListener("pagehide", onHide);
      if (timer) clearInterval(timer);
      if (!matchIdRef.current) void online.leave().catch(() => {});
    };
  }, [playName, props.mode, searchEpoch, intent]);

  // ── 2. Maç: uyarlamalı yoklama (rakibin sırasında 3 sn, kendi sırada 15 sn, sekme arkadaysa 15 sn) ──
  useEffect(() => {
    if (phase !== "playing" || !match || match.winner !== null) return;
    const t = setInterval(() => {
      if (busyRef.current || !matchIdRef.current) return;
      const m0 = matchRef.current;
      const mine = !!m0 && m0.turn === me;
      const overdue = !!m0 && m0.deadline > 0 && Date.now() + skewRef.current > m0.deadline;
      const every = document.hidden ? POLL_OWN_TURN_MS : mine ? (overdue ? POLL_WAIT_MS / 2 : POLL_OWN_TURN_MS) : POLL_WAIT_MS;
      if (Date.now() - lastFetchRef.current < every - 200) return;
      lastFetchRef.current = Date.now();
      online.match(matchIdRef.current).then((m) => {
        setSkew(m.serverNow - Date.now());
        setMatch((prev) => (prev && prev.version > m.version ? prev : m));
      }).catch(() => {});
    }, 1000);
    return () => clearInterval(t);
  }, [phase, match?.winner, match?.id]);

  // Maç bitince: kayıtlı maçı bırak, sonucu bir kez yerel kayda yaz
  useEffect(() => {
    if (!match || match.winner === null) return;
    activeMatch.clear();
    recordOnlineResult(match.id, match.winner === "DRAW" ? "DRAW" : match.winner === me ? "WIN" : "LOSS");
  }, [match?.winner, match?.id]);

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
      const row = match.board.rows[Math.floor(i / 3)], col = match.board.cols[i % 3];
      if (c.actor) {
        const ar = calculateActorRarity(c.actor, row.value, col.value);
        const fake = { id: `actor_${i}`, title: c.actor, year: 0, director: "Ortak Aktör", cast: [c.actor], genres: [], hasOscar: false } as Movie;
        return { movie: fake, actorName: c.actor, answeredBy: view(c.by) as PlayerSymbol, timestamp: i, rarityTier: ar.tier, rarityScore: c.rarityScore, pointsEarned: c.points } as CellAnswer;
      }
      const movie = MOVIES_DATABASE.find((m) => m.id === c.movieId) ?? MOVIES_DATABASE[0];
      const rar = calculateCellRarity(movie, findMatchingMovies(row, col, undefined, "FILM"));
      return { movie, answeredBy: view(c.by) as PlayerSymbol, timestamp: i, rarityTier: rar.tier, rarityScore: c.rarityScore, pointsEarned: c.points } as CellAnswer;
    });
  }, [match, view]);

  const seconds = useMemo(() => {
    if (match && match.clockMs === 0) return -1; // süresiz oda
    const full = (match?.clockMs ?? 12_000) / 1000;
    if (!match || match.winner !== null || intro) return full;
    const left = match.deadline - CLOCK_GRACE_MS - (Date.now() + skew);
    return Math.max(0, Math.min(full, Math.ceil(left / 1000)));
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

  const submitAnswer = (answer: string) => {
    if (!match || activeCell === null || busyRef.current) return;
    const cell = activeCell;
    busyRef.current = true;
    online.move(match.id, cell, answer).then((r) => {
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

  const onMovieChosen = (movie: Movie) => submitAnswer(movie.id);

  const leave = () => {
    if (matchIdRef.current && match && match.winner === null) void online.forfeit(matchIdRef.current).catch(() => {});
    props.onExit();
  };

  const inviteUrl = roomCode && typeof window !== "undefined" ? `${window.location.origin}/room/${roomCode}` : "";
  const shareInvite = async () => {
    const text = isEn ? `Play Crosscut with me: ${inviteUrl}` : `Crosscut'ta bana karşı oyna: ${inviteUrl}`;
    try {
      if (navigator.share) { await navigator.share({ text }); return; }
      await navigator.clipboard.writeText(inviteUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch { /* kullanıcı paylaşımı kapattı */ }
  };

  // ── Lobi: takma ad, hızlı eşleşme, oda kur, açık odalar, kodla katıl ─────────────
  if (intent.kind === "choose") {
    return (
      <OnlineLobby
        isEn={isEn}
        name={name}
        onName={setName}
        onQuick={() => setIntent({ kind: "quick" })}
        onCreate={(cfg, pub) => setIntent({ kind: "create", cfg, pub })}
        onJoin={(code) => setIntent({ kind: "join", code })}
        onExit={props.onExit}
      />
    );
  }

  // ── Eşleşme ekranı ───────────────────────────────────────────────────────────
  if (phase !== "playing" || !match) {
    return (
      <main className="h-app w-full flex flex-col items-center justify-center px-6 text-center bg-[#0B0D12] text-[#E8E6E1]" data-testid="online-lobby">
        <h1 className="font-serif text-2xl sm:text-3xl font-bold text-balance">
          {phase === "error"
            ? errKind === "room-gone" ? (isEn ? "Room expired" : "Oda süresi doldu")
            : errKind === "room-full" ? (isEn ? "Room is full (2/2)" : "Oda dolu (2/2)")
            : errKind === "room-self" ? (isEn ? "That's your own room" : "Bu senin odan")
            : (isEn ? "Can't reach the arena" : "Arenaya ulaşılamıyor")
            : intent.kind === "create" ? (isEn ? "Send this to your friend" : "Arkadaşına gönder")
            : intent.kind === "join" ? (isEn ? "Joining the room" : "Odaya katılınıyor")
            : isEn ? "Finding an opponent" : "Rakip aranıyor"}
        </h1>
        <p className="mt-3 text-sm text-[#A5A8B0] max-w-sm text-pretty">
          {phase === "error" && errKind === "room-gone"
            ? isEn ? "The code is wrong, the host left, or the invite expired (15 min)." : "Kod yanlış, kurucu ayrıldı ya da davetin süresi doldu (15 dk)."
            : phase === "error" && errKind === "room-full"
            ? isEn ? "Someone already joined this room." : "Bu odaya başka biri çoktan katıldı."
            : phase === "error" && errKind === "room-self"
            ? isEn ? "Open the link on your friend's device." : "Bağlantıyı arkadaşının cihazında aç."
            : phase === "error"
            ? isEn ? "The connection failed. Check your network and try again, or play the bot." : "Bağlantı kurulamadı. Ağını kontrol edip yeniden dene ya da botla oyna."
            : isEn ? `Playing as ${playName}. No account needed.` : `${playName} olarak oynuyorsun. Hesap gerekmez.`}
        </p>
        {phase === "searching" && intent.kind === "create" && roomCode && (
          <div className="mt-6 flex flex-col items-center gap-3" data-testid="online-room">
            <p className="font-mono text-4xl font-bold tracking-[0.35em] text-[#D9A441]" data-testid="online-room-code">{roomCode}</p>
            <p className="text-xs text-[#A5A8B0] break-all max-w-xs" data-testid="online-room-link">{inviteUrl}</p>
            <Button variant="primary" onClick={shareInvite} data-testid="online-share">{copied ? (isEn ? "Link copied" : "Bağlantı kopyalandı") : isEn ? "Share invite link" : "Davet bağlantısını paylaş"}</Button>
            <p className="text-xs text-[#A5A8B0]" data-testid="online-room-summary">
              {MODE_LABEL[intent.cfg.mode][isEn ? "en" : "tr"]}
              {intent.cfg.mode === "CLASSIC" ? ` · ${LANE_LABEL[intent.cfg.lane][isEn ? "en" : "tr"]}` : ""} · {clockLabel(intent.cfg.clock, isEn)}
              {intent.pub ? (isEn ? " · Public" : " · Herkese açık") : ""}
            </p>
            <p className="text-sm text-[#A5A8B0]">{isEn ? "Waiting for your friend…" : "Arkadaşın bekleniyor…"}</p>
          </div>
        )}
        {phase === "searching" && intent.kind !== "create" && (
          <p className="mt-6 font-mono text-lg tabular-nums text-[#D9A441]" aria-live="polite" data-testid="online-waited">
            {String(Math.floor(waited / 60)).padStart(2, "0")}:{String(waited % 60).padStart(2, "0")}
          </p>
        )}
        <div className="mt-8 w-full max-w-xs flex flex-col gap-3">
          {phase === "error" && (errKind === "room-gone" || errKind === "room-full" || errKind === "room-self") ? (
            <Button variant="primary" onClick={() => setIntent({ kind: "create", cfg: DEFAULT_ROOM, pub: false })} data-testid="online-new-room">{isEn ? "Create a new room" : "Yeni oda kur"}</Button>
          ) : phase === "error" ? (
            <Button variant="primary" onClick={() => setSearchEpoch((n) => n + 1)}>{isEn ? "Try again" : "Yeniden dene"}</Button>
          ) : null}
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
      customShotClock={(match.clockMs || 60_000) / 1000}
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
      onActorChosen={(actor: string) => submitAnswer(actor)}
      onResolveGoldenReelAnswer={() => ({ success: false })}
      onResolveGoldenReelTimeout={() => {}}
      onPlayAgain={() => (intent.kind === "quick" ? setSearchEpoch((n) => n + 1) : setIntent({ kind: "choose" }))}
      onBackToHome={props.onExit}
      onCancelSurrender={() => setConfirmLeave(false)}
      onConfirmSurrender={leave}
    />
  );
}

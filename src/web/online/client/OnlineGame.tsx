"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { MakaraIcon } from "@/web/identity/client/MakaraIcon";
import { Eye, EyeOff, Film, Bot, Clapperboard, Users, Compass, Shuffle, RotateCcw, Home, LogOut } from "lucide-react";
import { AvatarIcon } from "@/components/ui/AvatarIcon";
import { GameView } from "@/features/gameplay/components/GameView";
import { Button } from "@/components/ui/Button";
import { useTranslation } from "@/i18n";
import { MOVIES_DATABASE } from "@/content/adapters/gameCatalog";
import { calculateCellRarity, calculateActorRarity, findMatchingMovies } from "@/core";
import type { CellAnswer, Movie, PlayerSymbol } from "@/core";
import type { UserProfile } from "@/types/profile";
import type { BotOpponentProfile } from "@/data/boards";
import { online } from "./client";
import { inviteUrl as buildInviteUrl } from "./bootstrap";
import { ReportOpponent } from "./ReportOpponent";
import { OnlineLobby, MODE_LABEL, LANE_LABEL, ROOM_MODES, clockLabel } from "./OnlineLobby";
import { activeMatch, recordOnlineResult } from "./onlineRecord";
import { cleanNick } from "../shared/nicknames";
import { shareText } from "@/utils/share";
import { challengeText } from "@/features/decks/invite";
import { DECK_BY_ID, deckOfBoardId } from "@/data/decks";
import { recordDeckResult } from "@/features/decks/mastery";
import type { IdentityPlayer } from "../../identity/shared/protocol";
import {
  CLOCK_GRACE_MS,
  POLL_WAIT_MS,
  POLL_OWN_TURN_MS,
  POLL_GOLDEN_MS,
  READY_WAIT_HINT_MS,
  REMATCH_TIMEOUT_MS,
  DEFAULT_ROOM,
  ClockSeconds,
  OnlineMode,
  QuickQueueMode,
  PublicMatch,
  PublicRoomLobby,
  RoomMode,
  RoomSettings,
  SeriesScore,
  Side,
  WireCell,
} from "../shared/protocol";

const QUICK_AUTO_BOT_S = 7;
const ROOM_LOBBY_POLL_MS = 3000;

export type OnlineStartIntent =
  | { kind: "quick"; mode?: QuickQueueMode }
  | { kind: "create"; cfg: RoomSettings; pub: boolean; title?: string }
  | { kind: "join"; code: string };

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
  /** Ana lobi hub'ından doğrudan başlatılan eşleşme/oda niyeti. */
  initialIntent?: OnlineStartIntent;
  onMatchActiveChange?: (active: boolean) => void;
  onRegisterRequestExit?: (fn: () => void) => void;
  desktopNav?: React.ReactNode;
  mobileBottomNav?: React.ReactNode;
  identityPlayer?: IdentityPlayer | null;
  onIdentityUpdated?: (player: IdentityPlayer) => void;
  onRefreshIdentity?: () => void;
}

const WAIT_ROOM_KEY = "crosscut_waiting_room";
function saveWaitingRoom(payload: { code: string; cfg: RoomSettings; pub: boolean }): void {
  try {
    sessionStorage.setItem(WAIT_ROOM_KEY, JSON.stringify(payload));
  } catch {
    /* sessionStorage kapalıysa yeniden yüklemede oda kodu korunmaz */
  }
}
function clearWaitingRoom(): void {
  try {
    sessionStorage.removeItem(WAIT_ROOM_KEY);
  } catch {
    /* sessionStorage kapalıysa temizlenecek kayıt yoktur */
  }
}
type Intent =
  | { kind: "choose" }
  | { kind: "resume"; id: string }
  | { kind: "wait_room"; code: string; cfg: RoomSettings; pub: boolean; preloadedLobby?: PublicRoomLobby }
  | OnlineStartIntent;
type ErrKind = "net" | "room-gone" | "room-invalid" | "room-full" | "room-self" | "no-opponent" | "day-full" | "lobby-full" | "busy";

/**
 * Misafir online maç: eşleşme + sunucu hakemli oyun.
 * Görünüm her zaman "ben X'im" perspektifindedir; sunucudaki gerçek taraf yalnızca hamle gönderirken kullanılır.
 */
export function OnlineGame(props: Props) {
  const { dict, locale } = useTranslation();
  const isEn = locale === "en";
  const [intent, setIntent] = useState<Intent>(() => {
    if (props.initialRoom === "__INVALID__") return { kind: "join", code: "__INVALID__" };
    const live = activeMatch.get(); // sekme yenilendiyse süren maça dön
    if (live) return { kind: "resume", id: live };
    if (props.initialRoom) return { kind: "join", code: props.initialRoom };
    if (props.initialIntent) return props.initialIntent;
    return { kind: "choose" };
  });
  const [roomCode, setRoomCode] = useState<string | null>(null);
  const [roomTitle, setRoomTitle] = useState<string | null>(null);
  const [roomLobby, setRoomLobby] = useState<PublicRoomLobby | null>(null);
  const [waitingSeriesScore, setWaitingSeriesScore] = useState<SeriesScore | null>(null);
  const [readyBusy, setReadyBusy] = useState(false);
  const [configBusy, setConfigBusy] = useState(false);
  const [rematchBusy, setRematchBusy] = useState(false);
  const [maskCode, setMaskCode] = useState(false);
  const [errKind, setErrKind] = useState<ErrKind>("net");
  const [copied, setCopied] = useState(false);
  const [phase, setPhase] = useState<"searching" | "playing" | "error">("searching");
  const [waited, setWaited] = useState(0);
  const [botHandover, setBotHandover] = useState(false);
  const [match, setMatch] = useState<PublicMatch | null>(null);
  const [skew, setSkew] = useState(0);
  const [tick, setTick] = useState(0);
  const [activeCell, setActiveCell] = useState<number | null>(null);
  const [hint, setHint] = useState<string | null>(null);
  const [shaking, setShaking] = useState<number | null>(null);
  const [intro, setIntro] = useState(true);
  const [confirmLeave, setConfirmLeave] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [searchEpoch, setSearchEpoch] = useState(0);
  const matchIdRef = useRef<string | null>(null);
  const busyRef = useRef(false);
  const me: Side = match?.me ?? "X";
  // Tek kimlik: sunucu kimliği varsa authoritative @handle, yoksa profil adı
  const name = props.identityPlayer?.handle ?? props.profile.username;
  const setName = (n: string) => props.onRename(n);
  const playName = props.identityPlayer?.handle ?? (cleanNick(name) || "Guest");
  const playNameRef = useRef(playName);
  playNameRef.current = playName;
  const { onIdentityUpdated } = props;
  const onRefreshIdentityRef = useRef(props.onRefreshIdentity);
  onRefreshIdentityRef.current = props.onRefreshIdentity;
  const onPlayBotRef = useRef(props.onPlayBot);
  onPlayBotRef.current = props.onPlayBot;

  // Sayfa yenilenince bekleyen oda varsa sunucudan geri yükle
  useEffect(() => {
    if (intent.kind !== "choose") return;
    let saved: { code?: string; cfg?: RoomSettings; pub?: boolean } | null = null;
    try {
      saved = JSON.parse(sessionStorage.getItem(WAIT_ROOM_KEY) || "null");
    } catch {
      saved = null;
    }
    if (!saved?.code) return;
    let dead = false;
    void online
      .status()
      .then((s) => {
        if (dead) return;
        if (s.status === "matched") {
          sessionStorage.removeItem(WAIT_ROOM_KEY);
          setIntent({ kind: "resume", id: s.matchId });
        } else if (s.status === "lobby") {
          setRoomLobby(s.room);
          setIntent({
            kind: "wait_room",
            code: s.room.code,
            cfg: saved?.cfg ?? DEFAULT_ROOM,
            pub: Boolean(saved?.pub),
          });
        } else if (s.status === "waiting" && s.roomCode) {
          setIntent({
            kind: "wait_room",
            code: s.roomCode,
            cfg: saved?.cfg ?? DEFAULT_ROOM,
            pub: Boolean(saved?.pub),
          });
        } else {
          sessionStorage.removeItem(WAIT_ROOM_KEY);
        }
      })
      .catch(() => {});
    return () => {
      dead = true;
    };
  }, [intent.kind]);
  const lastFetchRef = useRef(0);
  const matchRef = useRef<PublicMatch | null>(null);
  const skewRef = useRef(0);
  matchRef.current = match;
  skewRef.current = skew;
  const { onMatchActiveChange, onRegisterRequestExit } = props;

  useEffect(() => {
    onMatchActiveChange?.(phase === "playing" && !!match && match.winner === null);
    return () => onMatchActiveChange?.(false);
  }, [phase, match, onMatchActiveChange]);

  useEffect(() => {
    onRegisterRequestExit?.(() => setConfirmLeave(true));
  }, [onRegisterRequestExit]);

  // ── 1. Eşleşme: hızlı sıra ya da özel oda; 1 sn'de bir durum sor ──────────────────
  useEffect(() => {
    if (intent.kind === "choose") return;
    if (intent.kind === "join" && intent.code === "__INVALID__") {
      setErrKind("room-invalid");
      setPhase("error");
      return;
    }
    let dead = false;
    let timer: ReturnType<typeof setInterval> | null = null;
    let uiTimer: ReturnType<typeof setInterval> | null = null;
    let handoverTimer: ReturnType<typeof setTimeout> | null = null;
    let removeVis: (() => void) | null = null;
    let gaveUp = false;
    const preloadedLobby = intent.kind === "wait_room" ? intent.preloadedLobby : undefined;
    setPhase("searching");
    setWaited(0);
    setBotHandover(false);
    setMatch(null);
    setRoomCode(intent.kind === "wait_room" ? intent.code : null);
    setRoomTitle(preloadedLobby?.title ?? null);
    setRoomLobby(preloadedLobby ?? null);
    setWaitingSeriesScore(preloadedLobby?.seriesScore ?? null);
    setReadyBusy(false);
    setConfigBusy(false);
    setRematchBusy(false);
    setErrKind("net");
    matchIdRef.current = null;
    setIntro(true);
    const started = Date.now();

    const matched = (id: string) => {
      if (dead || (matchIdRef.current && matchIdRef.current !== "LOBBY_RETURN") || gaveUp) return;
      matchIdRef.current = id;
      setRoomLobby(null);
      if (timer) clearInterval(timer);
      if (uiTimer) clearInterval(uiTimer);
      if (handoverTimer) clearTimeout(handoverTimer);
      removeVis?.();
      clearWaitingRoom();
      activeMatch.set(id);
      void online.match(id).then((m) => {
        if (dead) return;
        lastFetchRef.current = Date.now();
        setSkew(m.serverNow - Date.now());
        setMatch(m);
        if (m.roomCode) setRoomCode(m.roomCode);
        setIntro(m.version === 0);
        setPhase("playing");
      }).catch(() => { activeMatch.clear(); if (!dead) { setErrKind("busy"); setPhase("error"); } });
    };
    const fail = (e: unknown) => {
      if (dead) return;
      setRoomLobby(null);
      if (timer) clearInterval(timer);
      if (uiTimer) clearInterval(uiTimer);
      const msg = String((e as Error)?.message ?? "");
      setErrKind(
        msg === "room-gone" || msg === "404" ? "room-gone"
        : msg === "code" ? "room-invalid"
        : msg === "room-full" ? "room-full" : msg === "room-self" ? "room-self"
        : msg === "day-full" ? "day-full" : msg === "lobby-full" ? "lobby-full"
        : msg === "busy" || msg === "rate" || msg === "server" || msg === "503" || msg === "429" ? "busy" : "net"
      );
      setPhase("error");
    };
    // Bekleme yoklaması: gizli sekmede Redis isteği durur, dönüşte hemen yenilenir
    const poll = (everyMs: number, maxS: number, onGiveUp: () => void, runImmediate = false) => {
      const stopAndGiveUp = () => {
        if (gaveUp || dead || matchIdRef.current) return;
        gaveUp = true;
        if (timer) clearInterval(timer);
        if (uiTimer) clearInterval(uiTimer);
        document.removeEventListener("visibilitychange", onVisible);
        void online.leave().catch(() => {});
        onGiveUp();
      };
      const tickStatus = () => {
        if (dead || (typeof document !== "undefined" && document.hidden)) return;
        const sec = Math.floor((Date.now() - started) / 1000);
        if (sec >= maxS) {
          stopAndGiveUp();
          return;
        }
        online.status().then((s) => {
          if (dead) return;
          if (s.status === "matched") {
            matched(s.matchId);
          } else if (s.status === "lobby") {
            setRoomLobby(s.room);
            setRoomCode(s.room.code);
            if (s.room.title) setRoomTitle(s.room.title);
          } else if (s.status === "waiting") {
            if (s.roomCode) setRoomCode(s.roomCode);
            if (s.title) setRoomTitle(s.title);
            if (s.seriesScore) setWaitingSeriesScore(s.seriesScore);
            setRoomLobby((prev) => {
              if (prev && !s.roomCode) {
                setErrKind("room-gone");
                setPhase("error");
              }
              return null;
            });
          }
        }).catch(() => {});
      };
      const onVisible = () => {
        if (typeof document !== "undefined" && !document.hidden) tickStatus();
      };
      document.addEventListener("visibilitychange", onVisible);
      document.addEventListener("resume", onVisible);
      removeVis = () => {
        document.removeEventListener("visibilitychange", onVisible);
        document.removeEventListener("resume", onVisible);
      };
      uiTimer = setInterval(() => {
        const sec = Math.floor((Date.now() - started) / 1000);
        setWaited(sec);
        if (sec >= maxS) stopAndGiveUp();
      }, 1000);
      timer = setInterval(tickStatus, everyMs);
      if (runImmediate) tickStatus();
    };

    if (intent.kind === "quick") {
      online.join(playNameRef.current, intent.mode ?? props.mode).then((r) => {
        if (dead) return;
        onRefreshIdentityRef.current?.();
        if (r.status === "matched") return matched(r.matchId);
        poll(POLL_WAIT_MS, QUICK_AUTO_BOT_S, () => {
          if (dead) return;
          setBotHandover(true);
          handoverTimer = setTimeout(() => {
            if (!dead) onPlayBotRef.current();
          }, 700);
        });
      }).catch(fail);
    } else if (intent.kind === "create") {
      online.roomCreate(playNameRef.current, intent.cfg, intent.pub, intent.title).then((r) => {
        if (dead) return;
        onRefreshIdentityRef.current?.();
        setRoomCode(r.code);
        if (r.title) setRoomTitle(r.title);
        saveWaitingRoom({ code: r.code, cfg: intent.cfg, pub: intent.pub });
        poll(ROOM_LOBBY_POLL_MS, 900, () => {
          clearWaitingRoom();
          if (!dead) { setErrKind("room-gone"); setPhase("error"); }
        });
      }).catch(fail);
    } else if (intent.kind === "wait_room") {
      setRoomCode(intent.code);
      poll(ROOM_LOBBY_POLL_MS, 900, () => {
        clearWaitingRoom();
        if (!dead) { setErrKind("room-gone"); setPhase("error"); }
      }, true);
    } else if (intent.kind === "resume") {
      online.match(intent.id).then((m) => {
        if (dead) return;
        if (m.winner !== null) {
          recordOnlineResult(m.id, m.winner === "DRAW" ? "DRAW" : m.winner === m.me ? "WIN" : "LOSS");
          activeMatch.clear();
          setIntent({ kind: "choose" });
          return;
        }
        matched(intent.id);
      }).catch(() => { activeMatch.clear(); if (!dead) setIntent({ kind: "choose" }); });
    } else {
      online.roomJoin(playNameRef.current, intent.code).then((r) => {
        if (dead) return;
        onRefreshIdentityRef.current?.();
        if (r.status === "matched") matched(r.matchId);
        else if (r.status === "lobby") {
          setRoomLobby(r.room);
          setRoomCode(r.room.code);
          if (r.room.title) setRoomTitle(r.room.title);
          poll(ROOM_LOBBY_POLL_MS, 900, () => {
            if (!dead) { setErrKind("room-gone"); setPhase("error"); }
          });
        }
        else { setErrKind("room-gone"); setPhase("error"); }
      }).catch(fail);
    }

    // Hızlı eşleşmede sekme kapanırsa sıradan düş; özel oda beklerken F5/yenilemede odayı koru (30 sn hb TTL sekme kapanışını temizler)
    const onHide = () => { if (!matchIdRef.current && intent.kind === "quick") online.leaveBeacon(); };
    window.addEventListener("pagehide", onHide);

    return () => {
      dead = true;
      window.removeEventListener("pagehide", onHide);
      removeVis?.();
      if (timer) clearInterval(timer);
      if (uiTimer) clearInterval(uiTimer);
      if (handoverTimer) clearTimeout(handoverTimer);
      if (!matchIdRef.current) void online.leave().catch(() => {});
    };
  }, [props.mode, searchEpoch, intent]);

  // ── 2. Maç: uyarlamalı yoklama (rakip 3 sn, kendi sıra 15 sn, Altın Makara 1 sn, sekme dönüşünde anında) ──
  const matchId = match?.id;
  const matchWinner = match?.winner ?? null;
  const fetchMatchNow = useCallback(() => {
    if (busyRef.current || !matchIdRef.current) return;
    lastFetchRef.current = Date.now();
    online.match(matchIdRef.current).then((m) => {
      setSkew(m.serverNow - Date.now());
      setMatch((prev) => (prev && prev.version > m.version ? prev : m));
    }).catch(() => {});
  }, []);

  useEffect(() => {
    if (phase !== "playing" || !matchId || matchWinner !== null) return;
    const t = setInterval(() => {
      if (busyRef.current || !matchIdRef.current) return;
      const m0 = matchRef.current;
      const isGolden = Boolean(m0?.goldenReel?.active);
      const mine = !!m0 && m0.turn === me;
      const overdue = !!m0 && m0.deadline > 0 && Date.now() + skewRef.current > m0.deadline;
      const every = document.hidden
        ? POLL_OWN_TURN_MS
        : isGolden
        ? POLL_GOLDEN_MS
        : mine
        ? (overdue ? POLL_WAIT_MS / 2 : POLL_OWN_TURN_MS)
        : POLL_WAIT_MS;
      if (Date.now() - lastFetchRef.current < every - 200) return;
      fetchMatchNow();
    }, 1000);
    const onVisible = () => {
      if (!document.hidden) fetchMatchNow();
    };
    document.addEventListener("visibilitychange", onVisible);
    document.addEventListener("resume", onVisible);
    return () => {
      clearInterval(t);
      document.removeEventListener("visibilitychange", onVisible);
      document.removeEventListener("resume", onVisible);
    };
  }, [phase, matchId, matchWinner, me, fetchMatchNow]);

  const loadMatchById = useCallback((newId: string) => {
    matchIdRef.current = newId;
    setRoomLobby(null);
    activeMatch.set(newId);
    setRematchBusy(false);
    void online
      .match(newId)
      .then((m) => {
        lastFetchRef.current = Date.now();
        setSkew(m.serverNow - Date.now());
        setMatch(m);
        if (m.roomCode) setRoomCode(m.roomCode);
        setIntro(m.version === 0);
        setPhase("playing");
      })
      .catch(() => {
        activeMatch.clear();
        setErrKind("busy");
        setPhase("error");
      });
  }, []);

  // Maç sonu yoklaması: rövanş veya lobiye dönüş sinyali gelirse geçer; rövanş süresi + 5 sn aşılınca durur.
  const rematchNextId = match?.rematch?.nextMatchId;
  // Hızlı rövanş: kalan süre sayacı ve süre dolunca sessiz kaybolmayan "kabul edilmedi" notu
  const myRematchReq = Boolean(match?.rematch?.meRequested);
  const rematchExpiresAt = match?.rematch?.expiresAt ?? 0;
  const [rematchNow, setRematchNow] = useState(() => Date.now());
  const [rematchLapsed, setRematchLapsed] = useState(false);
  const prevRematchReq = useRef(false);
  useEffect(() => {
    if (!myRematchReq) return;
    setRematchNow(Date.now());
    const t = setInterval(() => setRematchNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [myRematchReq]);
  useEffect(() => {
    if (prevRematchReq.current && !myRematchReq && !rematchNextId) setRematchLapsed(true);
    if (myRematchReq) setRematchLapsed(false);
    prevRematchReq.current = myRematchReq;
  }, [myRematchReq, rematchNextId]);
  useEffect(() => { setRematchLapsed(false); }, [match?.id]);

  const returnedToLobby = match?.rematch?.roomReturnedToLobby;
  useEffect(() => {
    if (phase !== "playing" || !matchId || matchWinner === null || rematchNextId || returnedToLobby) return;
    const startedAt = Date.now();
    const maxPollMs = REMATCH_TIMEOUT_MS + 5000;
    let timer: ReturnType<typeof setInterval> | null = null;
    const pollPostMatch = () => {
      if (Date.now() - startedAt > maxPollMs) {
        if (timer) {
          clearInterval(timer);
          timer = null;
        }
        return;
      }
      if (typeof document !== "undefined" && document.hidden) return;
      online
        .match(matchId)
        .then((m) => {
          setSkew(m.serverNow - Date.now());
          if (m.rematch?.nextMatchId) {
            loadMatchById(m.rematch.nextMatchId);
            return;
          }
          if (m.rematch?.roomReturnedToLobby && m.roomCode) {
            matchIdRef.current = "LOBBY_RETURN";
            activeMatch.clear();
            setMatch(null);
            setRoomCode(m.roomCode);
            setIntent({ kind: "wait_room", code: m.roomCode, cfg: DEFAULT_ROOM, pub: false });
            return;
          }
          setMatch(m);
        })
        .catch(() => {});
    };
    timer = setInterval(pollPostMatch, 2500);
    const onVisible = () => {
      if (!document.hidden) pollPostMatch();
    };
    document.addEventListener("visibilitychange", onVisible);
    document.addEventListener("resume", onVisible);
    return () => {
      if (timer) clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
      document.removeEventListener("resume", onVisible);
    };
  }, [phase, matchId, matchWinner, rematchNextId, returnedToLobby, loadMatchById]);

  // Sıra değişince, Altın Makara açılınca veya maç bitince açık arama modalını kapat
  useEffect(() => {
    setActiveCell(null);
  }, [match?.turn, match?.winner, match?.goldenReel?.active]);

  const matchBoardId = match?.board.id ?? null;
  const matchCellsMine = match ? match.cells.filter((c) => c?.by === match.me).length : 0;
  // Maç bitince: kayıtlı maçı bırak, sonucu bir kez yerel kayda yaz ve sunucu ilerlemesini yenile
  useEffect(() => {
    if (!matchId || matchWinner === null) return;
    activeMatch.clear();
    recordOnlineResult(matchId, matchWinner === "DRAW" ? "DRAW" : matchWinner === me ? "WIN" : "LOSS");
    const deckOfMatch = matchBoardId ? deckOfBoardId(matchBoardId) : null;
    if (deckOfMatch) {
      const won = matchWinner === me;
      recordDeckResult(deckOfMatch.deckId, { matchKey: matchId, won, perfect: won && matchCellsMine === 9 });
    }
    onRefreshIdentityRef.current?.();
  }, [matchId, matchWinner, me, matchBoardId, matchCellsMine]);

  // Saat görüntüsü: yalnızca aktif süreli maçta/Altın Makara'da sekme görünürken saniye değiştiğinde güncelle (4Hz -> 1Hz)
  const lastClockSecRef = useRef<number>(-1);
  const hasActiveDeadline = Boolean(match?.goldenReel?.active ? match.goldenReel.deadline : match?.deadline);
  useEffect(() => {
    if (phase !== "playing" || matchWinner !== null || !hasActiveDeadline) return;
    const syncClock = () => {
      if (typeof document !== "undefined" && document.hidden) return;
      const m0 = matchRef.current;
      const dl = m0?.goldenReel?.active ? m0.goldenReel.deadline : m0?.deadline;
      if (!dl) return;
      const remSec = Math.max(0, Math.ceil((dl - (Date.now() + skewRef.current)) / 1000));
      if (remSec !== lastClockSecRef.current) {
        lastClockSecRef.current = remSec;
        setTick((n) => n + 1);
      }
    };
    syncClock();
    const t = setInterval(syncClock, 250);
    return () => clearInterval(t);
  }, [phase, matchWinner, hasActiveDeadline]);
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

  const goldenSeconds = useMemo(() => {
    if (!match?.goldenReel?.active) return undefined;
    const left = match.goldenReel.deadline - CLOCK_GRACE_MS - (Date.now() + skew);
    return Math.max(0, Math.min(12, Math.ceil(left / 1000)));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [match, skew, tick]);

  const transientHint = useCallback((msg: string) => {
    setHint(msg);
    window.setTimeout(() => setHint((h) => (h === msg ? null : h)), 2600);
  }, []);

  const message = useCallback((code?: string) => {
    const isReverse = matchRef.current?.board.boardMode === "REVERSE_CAST";
    switch (code) {
      case "wrong": return isReverse ? dict.game.msgWrongActor : dict.game.msgWrongMovie;
      case "used": return isReverse ? dict.game.msgActorUsed : dict.game.msgMovieUsed;
      case "taken": return dict.game.msgCellTaken;
      case "burned": return dict.game.msgCellBurned;
      case "over": return dict.game.msgGameOver;
      case "turn": return isEn ? "Wait for your turn." : "Sıra rakipte.";
      default: return isEn ? "Move not accepted." : "Hamle kabul edilmedi.";
    }
  }, [dict, isEn]);

  const myTurn = !!match && match.winner === null && !match.goldenReel?.active && match.turn === me && !intro;

  const onCellSelect = (i: number) => {
    if (!match || match.winner !== null || match.goldenReel?.active) return;
    if (!myTurn) return transientHint(isEn ? "Wait for your turn." : "Sıra rakipte.");
    if (match.cells[i] !== null) return transientHint(dict.game.msgCellTaken);
    setActiveCell(i);
  };

  const submitAnswer = (answer: string) => {
    if (!match || activeCell === null || busyRef.current) return;
    const cell = activeCell;
    busyRef.current = true;
    setIsSubmitting(true);
    online.move(match.id, cell, answer).then((r) => {
      setSkew(r.match.serverNow - Date.now());
      setMatch(r.match);
      setActiveCell(null);
      if (!r.ok) {
        setShaking(cell);
        window.setTimeout(() => setShaking(null), 500);
        transientHint(message(r.code));
      }
    }).catch(() => transientHint(isEn ? "Connection error. Try again." : "Bağlantı hatası, tekrar dene."))
      .finally(() => {
        busyRef.current = false;
        setIsSubmitting(false);
      });
  };

  const resolveGoldenAnswer = async (movie: Movie): Promise<{ success: boolean; message?: string }> => {
    if (!match || busyRef.current) return { success: false, message: dict.game.msgGameOver };
    busyRef.current = true;
    setIsSubmitting(true);
    try {
      const r = await online.golden(match.id, movie.id);
      setSkew(r.match.serverNow - Date.now());
      setMatch(r.match);
      if (r.ok) return { success: true };
      if (r.code === "used") return { success: false, message: dict.game.goldenReelUsed };
      if (r.code === "over") return { success: false, message: dict.game.msgGameOver };
      return { success: false, message: dict.game.goldenReelRejected };
    } catch {
      return { success: false, message: isEn ? "Connection error. Try again." : "Bağlantı hatası, tekrar dene." };
    } finally {
      busyRef.current = false;
      setIsSubmitting(false);
    }
  };

  const onMovieChosen = (movie: Movie) => submitAnswer(movie.id);

  const exitCleanly = useCallback(
    (backToChoose = false) => {
      clearWaitingRoom();
      activeMatch.clear();
      const rc = match?.roomCode ?? roomCode;
      if (rc) {
        void online.roomLeave(rc).catch(() => {});
      } else if (!matchIdRef.current) {
        void online.leave().catch(() => {});
      }
      if (backToChoose && !props.initialIntent) {
        setIntent({ kind: "choose" });
      } else {
        props.onExit();
      }
    },
    [match?.roomCode, roomCode, props]
  );

  const leave = () => {
    const rc = match?.roomCode ?? roomCode;
    if (match && match.winner === null) {
      recordOnlineResult(match.id, "LOSS");
    }
    activeMatch.clear();
    clearWaitingRoom();
    if (matchIdRef.current && match && match.winner === null) {
      void online
        .forfeit(matchIdRef.current)
        .catch(() => {})
        .finally(() => {
          if (rc) void online.roomLeave(rc).catch(() => {});
        });
    } else if (rc) {
      void online.roomLeave(rc).catch(() => {});
    }
    props.onExit();
  };

  const inviteUrl = roomCode ? buildInviteUrl(roomCode) : "";
  /** Meydan okuma: seçki adı + 12 sn kancası + salon kodu + doğrudan katılım bağlantısı (kuru URL değil) */
  const shareChallenge = async (code: string | null, deckId?: string | null) => {
    if (!code) return;
    const url = buildInviteUrl(code);
    if (!url) return;
    const msg = challengeText({ isEn, deckId, code, url });
    const outcome = await shareText(msg.title, msg.text);
    if (outcome === "copied" || outcome === "shared") {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    }
  };
  const copyInvite = () => shareChallenge(roomCode, intent.kind === "create" ? intent.cfg.deck : roomLobby?.deck);

  // ── Lobi: takma ad, hızlı eşleşme, oda kur, açık odalar, kodla katıl ─────────────
  if (intent.kind === "choose") {
    return (
      <OnlineLobby
        isEn={isEn}
        name={name}
        onName={setName}
        onQuick={(mode) => setIntent({ kind: "quick", mode })}
        onCreate={(cfg, pub, title) => setIntent({ kind: "create", cfg, pub, title })}
        onJoin={(code) => setIntent({ kind: "join", code })}
        onExit={props.onExit}
        onPlayBot={props.onPlayBot}
        desktopNav={props.desktopNav}
        mobileBottomNav={props.mobileBottomNav}
        identityPlayer={props.identityPlayer}
        onIdentityUpdated={props.onIdentityUpdated}
      />
    );
  }

  // ── Eşleşme ekranı ───────────────────────────────────────────────────────────
  if (phase !== "playing" || !match) {
    const isCreateOrWait = intent.kind === "create" || intent.kind === "wait_room";
    const heading = phase === "error"
      ? errKind === "room-invalid" ? (isEn ? "Invalid room code" : "Geçersiz salon kodu")
      : errKind === "room-gone" ? (isEn ? "Room expired" : "Salon süresi doldu")
      : errKind === "room-full" ? (isEn ? "Room is full (2/2)" : "Salon dolu (2/2)")
      : errKind === "room-self" ? (isEn ? "That's your own room" : "Bu senin salonun")
      : errKind === "day-full" ? (isEn ? "Daily online limit reached" : "Bugünün online kapasitesi doldu")
      : errKind === "lobby-full" ? (isEn ? "Open Rooms are full" : "Açık Salonlar dolu")
      : errKind === "busy" ? (isEn ? "Salon is busy right now" : "Salon şu an yoğun")
      : errKind === "no-opponent" ? (isEn ? "No opponent found" : "Uygun rakip bulunamadı")
      : (isEn ? "Can't reach the salon" : "Salona ulaşılamıyor")
      : roomLobby
      ? (isEn ? "Ready Check" : "Bekleme Salonu")
      : isCreateOrWait
      ? (roomCode ? (isEn ? "Send this to your friend" : "Arkadaşına gönder") : (isEn ? "Opening your room…" : "Oda açılıyor…"))
      : intent.kind === "join" ? (isEn ? "Joining the room" : "Salona katılınıyor")
      : isEn ? "Finding an opponent" : "Rakip aranıyor";

    const subcopy = phase === "error"
      ? errKind === "room-invalid"
        ? (isEn ? "Room codes are 6 characters. Check the link or open a new room." : "Bu kodla açık bir salon bulunamadı. Bağlantıyı kontrol et ya da yeni salon kur.")
        : errKind === "room-gone"
        ? (isEn ? "The code is wrong, the host left, or the invite expired (15 min)." : "Bu kodla açık bir salon bulunamadı; kurucu ayrıldı ya da davetin süresi doldu (15 dk).")
        : errKind === "room-full"
        ? (isEn ? "Someone already joined this room." : "Bu salona başka biri çoktan katıldı.")
        : errKind === "room-self"
        ? (isEn ? "Open the link on your friend's device." : "Bağlantıyı arkadaşının cihazında aç.")
        : errKind === "day-full"
        ? (isEn ? "Today's free online capacity is full. Play the bot immediately." : "Bugünün çevrimiçi kapasitesi doldu. Hemen botla oynayabilirsin.")
        : errKind === "lobby-full"
        ? (isEn ? "Open Rooms are full right now. Try again in a moment or play vs Bot." : "Açık Salonlar şu an dolu. Birazdan tekrar dene ya da botla oyna.")
        : errKind === "busy"
        ? (isEn ? "Online play is temporarily busy. Jump straight into a bot duel." : "Yoğunluk nedeniyle eşleşme kurulamadı. Botla hemen oyna.")
        : errKind === "no-opponent"
        ? (isEn ? "No one else matched in time. Try again or play vs Bot." : "Şu an eşleşen kimse çıkmadı. Tekrar dene ya da botla oyna.")
        : (isEn ? "The connection failed. Check your network and try again, or play vs Bot." : "Bağlantı kurulamadı. Ağını kontrol edip yeniden dene ya da botla oyna.")
      : roomLobby
      ? (isEn ? "Both duelists ready up to start the clock." : "İki taraf da Hazırım deyince süre başlar.")
      : (isEn ? `Playing as ${playName}. No account needed.` : `${playName} olarak oynuyorsun. Hesap gerekmez.`);

    const activeQuickMode = intent.kind === "quick" ? (intent.mode ?? props.mode) : props.mode;
    const quickModeMeta =
      activeQuickMode === "RANDOM"
        ? { label: isEn ? "Random Arena" : "Rastgele Mod", Icon: Shuffle }
        : activeQuickMode === "REVERSE_CAST"
        ? { label: MODE_LABEL.REVERSE_CAST[isEn ? "en" : "tr"], Icon: Users }
        : activeQuickMode === "CINE_CONCEPT"
        ? { label: MODE_LABEL.CINE_CONCEPT[isEn ? "en" : "tr"], Icon: Compass }
        : { label: MODE_LABEL.CLASSIC[isEn ? "en" : "tr"], Icon: Clapperboard };
    const QuickModeIcon = quickModeMeta.Icon;
    const queueStatusCopy = botHandover
      ? (isEn ? "Opponent found — stepping onto the stage…" : "Rakip sahneye alınıyor…")
      : waited < 3
      ? (isEn ? "The hall is dim, scanning for a duelist…" : "Salon loş, rakip taranıyor…")
      : (isEn ? "Checking active duelists in queue…" : "Aktif oyuncular kontrol ediliyor…");

    return (
      <div className="relative min-h-app w-full flex flex-col bg-canvas text-fg overflow-x-hidden" data-testid="online-lobby">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{ background: "radial-gradient(640px 440px at 50% 42%, rgb(var(--c-xo-x)/0.09) 0%, transparent 72%)" }}
        />
        {props.desktopNav}
        <nav
          aria-label={isEn ? "Room navigation" : "Salon gezinmesi"}
          className={`relative z-10 w-full max-w-3xl mx-auto px-4 pt-3 flex items-center justify-between ${props.desktopNav ? "lg:hidden" : ""}`}
        >
          <Button
            variant="inline"
            onClick={() => exitCleanly(false)}
            data-testid="online-nav-back"
            className="min-h-[44px] px-3"
          >
            {isEn ? "Back to Home" : "Gişeye dön"}
          </Button>
        </nav>
        <main className="relative z-10 flex-1 w-full flex flex-col items-center justify-center px-4 py-6 text-center">
          <div
            className="w-full max-w-md rounded-2xl bg-board/95 border border-xo-x/30 p-5 sm:p-7 flex flex-col items-center relative overflow-hidden shadow-2xl"
          >
            {/* Vizör Köşe Çerçeveleri */}
            <div className="absolute top-3 left-3 w-3 h-3 border-t-2 border-l-2 border-xo-x/60 pointer-events-none" />
            <div className="absolute top-3 right-3 w-3 h-3 border-t-2 border-r-2 border-xo-x/60 pointer-events-none" />
            <div className="absolute bottom-3 left-3 w-3 h-3 border-b-2 border-l-2 border-xo-x/60 pointer-events-none" />
            <div className="absolute bottom-3 right-3 w-3 h-3 border-b-2 border-r-2 border-xo-x/60 pointer-events-none" />

            {phase === "searching" && !roomLobby && !isCreateOrWait && (
              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold px-2.5 py-1 rounded-md bg-cell border border-xo-x/40 text-xo-x mb-3">
                <QuickModeIcon className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{quickModeMeta.label}</span>
              </span>
            )}

            <h1 className="font-serif text-2xl sm:text-3xl font-bold text-balance text-fg">{heading}</h1>
            <p className="mt-2 text-xs sm:text-sm text-muted max-w-sm text-pretty">{subcopy}</p>

            {phase === "searching" && roomLobby && (
              <div className="mt-5 w-full flex flex-col items-center gap-3.5" data-testid="online-ready-lobby">
                <div className="flex flex-wrap items-center justify-center gap-2">
                  <p className="text-sm font-serif font-bold text-xo-x-light px-3 py-1 rounded-full border border-xo-x/30 bg-xo-x/10">
                    {roomLobby.title || roomTitle || (isEn ? `@${roomLobby.hostName}'s Salon` : `@${roomLobby.hostName} Salonu`)}
                  </p>
                  {(roomLobby.seriesScore.X + roomLobby.seriesScore.O + roomLobby.seriesScore.draws > 0) && (
                    <span
                      data-testid="lobby-series-score"
                      className="text-xs font-mono font-bold px-2.5 py-1 rounded-full border border-white/15 bg-canvas text-fg"
                    >
                      {isEn ? "Series" : "Seri"} {roomLobby.isHost ? roomLobby.seriesScore.X : roomLobby.seriesScore.O} - {roomLobby.isHost ? roomLobby.seriesScore.O : roomLobby.seriesScore.X}
                      {roomLobby.seriesScore.draws > 0 ? ` (${roomLobby.seriesScore.draws}D)` : ""}
                    </span>
                  )}
                </div>

                <div className="w-full grid grid-cols-2 gap-2.5 text-left" data-testid="online-lobby-seats">
                  {([
                    { side: "X" as const, seatName: roomLobby.hostName, ready: roomLobby.readyX, roleLabel: isEn ? "Host · X" : "Kurucu · X" },
                    { side: "O" as const, seatName: roomLobby.guestName, ready: roomLobby.readyO, roleLabel: isEn ? "Guest · O" : "Konuk · O" },
                  ]).map((s) => (
                    <div
                      key={s.side}
                      className={`rounded-xl border px-3 py-2.5 transition-colors ${
                        s.ready
                          ? "border-emerald-500/50 bg-emerald-500/10"
                          : "border-white/15 bg-canvas/80"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-[11px] font-semibold uppercase tracking-wider text-xo-x">
                          {s.roleLabel}
                        </span>
                        <span
                          className={`text-[11px] font-mono font-bold px-1.5 py-0.5 rounded ${
                            s.ready ? "bg-emerald-500/20 text-emerald-300" : "bg-white/5 text-muted"
                          }`}
                        >
                          {s.ready ? (isEn ? "Ready" : "Hazır") : (isEn ? "Waiting" : "Bekliyor")}
                        </span>
                      </div>
                      <span className="text-xs font-mono font-bold text-fg truncate block mt-1">
                        @{s.seatName}{s.side === roomLobby.me ? (isEn ? " (You)" : " (Sen)") : ""}
                      </span>
                    </div>
                  ))}
                </div>

                {roomLobby.isHost ? (
                  <div className="w-full rounded-xl border border-white/10 bg-canvas/65 p-3 space-y-2 text-left" data-testid="lobby-host-config">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-semibold uppercase tracking-wider text-muted">
                        {isEn ? "Room Mode & Clock" : "Mod & Süre (Hazır sıfırlanır)"}
                      </span>
                      <span className="text-[11px] font-mono text-xo-x">
                        {clockLabel(roomLobby.clock, isEn)}
                      </span>
                    </div>
                    <div className="grid grid-cols-2 gap-1.5">
                      {ROOM_MODES.map((m) => (
                        <button
                          key={m}
                          type="button"
                          disabled={configBusy}
                          data-testid={`lobby-config-mode-${m}`}
                          onClick={async () => {
                            if (m === roomLobby.mode || configBusy) return;
                            setConfigBusy(true);
                            try {
                              const r = await online.roomConfig(roomLobby.code, {
                                mode: m as RoomMode,
                                lane: roomLobby.lane,
                                clock: roomLobby.clock,
                              });
                              if (r.status === "lobby") setRoomLobby(r.room);
                            } finally {
                              setConfigBusy(false);
                            }
                          }}
                          className={`min-h-[34px] px-2 rounded-lg border text-xs font-medium transition ${
                            roomLobby.mode === m
                              ? "border-xo-x bg-xo-x/15 text-fg"
                              : "border-white/10 bg-board text-muted hover:text-fg"
                          }`}
                        >
                          {MODE_LABEL[m][isEn ? "en" : "tr"]}
                        </button>
                      ))}
                    </div>
                    <div className="grid grid-cols-3 gap-1.5">
                      {([12, 30, 0] as ClockSeconds[]).map((c) => (
                        <button
                          key={c}
                          type="button"
                          disabled={configBusy}
                          data-testid={`lobby-config-clock-${c}`}
                          onClick={async () => {
                            if (c === roomLobby.clock || configBusy) return;
                            setConfigBusy(true);
                            try {
                              const r = await online.roomConfig(roomLobby.code, {
                                mode: roomLobby.mode,
                                lane: roomLobby.lane,
                                clock: c,
                                ...(roomLobby.deck ? { deck: roomLobby.deck } : {}),
                              });
                              if (r.status === "lobby") setRoomLobby(r.room);
                            } finally {
                              setConfigBusy(false);
                            }
                          }}
                          className={`min-h-[30px] px-2 rounded-lg border text-[11px] font-mono transition ${
                            roomLobby.clock === c
                              ? "border-xo-x bg-xo-x/15 text-fg"
                              : "border-white/10 bg-board text-muted hover:text-fg"
                          }`}
                        >
                          {clockLabel(c, isEn)}
                        </button>
                      ))}
                    </div>
                  </div>
                ) : (
                  <p className="text-xs text-muted">
                    {roomLobby.deck && DECK_BY_ID.get(roomLobby.deck) ? `${isEn ? DECK_BY_ID.get(roomLobby.deck)!.en : DECK_BY_ID.get(roomLobby.deck)!.tr} · ` : ""}
                    {MODE_LABEL[roomLobby.mode][isEn ? "en" : "tr"]}
                    {roomLobby.mode === "CLASSIC" ? ` · ${LANE_LABEL[roomLobby.lane][isEn ? "en" : "tr"]}` : ""} · {clockLabel(roomLobby.clock, isEn)}
                  </p>
                )}

                {roomLobby.waitingSince && Date.now() + skew - roomLobby.waitingSince >= READY_WAIT_HINT_MS && !(roomLobby.readyX && roomLobby.readyO) && (
                  <p data-testid="lobby-ready-timeout-hint" className="text-[11px] text-xo-x/90 bg-xo-x/10 border border-xo-x/25 rounded-lg px-3 py-1.5">
                    {isEn ? "Waiting for ready — you can keep waiting or leave anytime." : "Hazır bekleniyor — bekleyebilir veya çıkabilirsin."}
                  </p>
                )}

                {(() => {
                  const myReady = roomLobby.me === "X" ? roomLobby.readyX : roomLobby.readyO;
                  return (
                    <Button
                      variant="primary"
                      disabled={readyBusy}
                      data-testid="online-room-ready"
                      onClick={async () => {
                        setReadyBusy(true);
                        try {
                          const res = await online.roomReady(roomLobby.code, !myReady);
                          if (res.status === "matched") {
                            loadMatchById(res.matchId);
                          } else if (res.status === "lobby") {
                            setRoomLobby(res.room);
                          } else {
                            setRoomLobby(null);
                          }
                        } catch {
                          /* Hata durumunda yoklama bir sonraki turda durumu düzeltir */
                        } finally {
                          setReadyBusy(false);
                        }
                      }}
                      className="w-full"
                    >
                      {myReady
                        ? (isEn ? "Ready (Tap to Cancel)" : "Hazırsın (Bekleniyor…)")
                        : (isEn ? "I'm Ready" : "Hazırım")}
                    </Button>
                  );
                })()}
              </div>
            )}

            {phase === "searching" && !roomLobby && isCreateOrWait && !roomCode && (
              <div className="mt-6 flex flex-col items-center gap-3">
                <div className="w-12 h-12 rounded-full border-2 border-xo-x/30 border-t-xo-x animate-spin" />
                <p className="text-xs font-mono uppercase tracking-widest text-xo-x" aria-live="polite" data-testid="online-creating-spinner">
                  {isEn ? "Creating room…" : "Salon hazırlanıyor…"}
                </p>
              </div>
            )}

              {phase === "searching" && !roomLobby && isCreateOrWait && roomCode && (
              <div className="mt-5 w-full flex flex-col items-center gap-3.5" data-testid="online-room">
                {(intent.kind === "create" ? intent.title : roomTitle) && (
                  <p className="text-sm font-serif font-bold text-xo-x-light">
                    {roomTitle || (intent.kind === "create" ? intent.title : "")}
                  </p>
                )}
                {waitingSeriesScore && (waitingSeriesScore.X + waitingSeriesScore.O + waitingSeriesScore.draws > 0) && (
                  <span className="text-xs font-mono font-bold px-2.5 py-1 rounded-full border border-white/15 bg-canvas text-fg">
                    {isEn ? "Series" : "Seri"} {waitingSeriesScore.X} - {waitingSeriesScore.O}
                    {waitingSeriesScore.draws > 0 ? ` (${waitingSeriesScore.draws}D)` : ""}
                  </span>
                )}
                <div className="flex items-center gap-2">
                  <p className="font-mono text-3xl sm:text-4xl font-bold tracking-[0.35em] text-xo-x" data-testid="online-room-code">
                    {maskCode ? "●●●●●●" : roomCode}
                  </p>
                  <button
                    type="button"
                    onClick={() => setMaskCode((m) => !m)}
                    data-testid="online-mask-toggle"
                    aria-label={maskCode ? (isEn ? "Show room code" : "Salon kodunu göster") : (isEn ? "Hide room code" : "Salon kodunu gizle")}
                    className="w-9 h-9 rounded-lg border border-white/10 bg-canvas text-muted hover:text-fg inline-flex items-center justify-center"
                  >
                    {maskCode ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
                  </button>
                </div>

                {/* 2 Koltuklu Bekleme Odası Kartı */}
                <div className="w-full grid grid-cols-2 gap-2 text-left" data-testid="online-room-seats">
                  <div className="rounded-xl border border-xo-x/35 bg-canvas/85 px-3 py-2.5">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-xo-x block">
                      {isEn ? "Host · X" : "Kurucu · X"}
                    </span>
                    <span className="text-xs font-mono font-bold text-fg truncate block mt-0.5">
                      @{playName}
                    </span>
                  </div>
                  <div className="rounded-xl border border-dashed border-white/15 bg-canvas/50 px-3 py-2.5">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-muted block">
                      {isEn ? "Empty Seat · O" : "Boş Koltuk · O"}
                    </span>
                    <span className="text-xs text-muted truncate block mt-0.5">
                      {isEn ? "Waiting for opponent…" : "Rakip bekleniyor…"}
                    </span>
                  </div>
                </div>

                <div className="flex flex-col items-center gap-2.5 w-full rounded-2xl border border-white/10 bg-canvas/80 p-3.5 text-center">
                  <p className="text-xs text-muted break-all" data-testid="online-room-link">
                    {maskCode ? buildInviteUrl("●●●●●●") : inviteUrl}
                  </p>
                  <Button variant="primary" onClick={copyInvite} data-testid="online-share" className="w-full sm:w-auto">
                    {copied ? (isEn ? "Copied" : "Kopyalandı") : isEn ? "Invite / Challenge" : "Davet Et / Meydan Oku"}
                  </Button>
                </div>

                <p className="text-xs text-muted" data-testid="online-room-summary">
                  {intent.cfg.deck && DECK_BY_ID.get(intent.cfg.deck) ? `${isEn ? DECK_BY_ID.get(intent.cfg.deck)!.en : DECK_BY_ID.get(intent.cfg.deck)!.tr} · ` : ""}
                  {MODE_LABEL[intent.cfg.mode][isEn ? "en" : "tr"]}
                  {intent.cfg.mode === "CLASSIC" ? ` · ${LANE_LABEL[intent.cfg.lane][isEn ? "en" : "tr"]}` : ""} · {clockLabel(intent.cfg.clock, isEn)}
                  {intent.pub ? (isEn ? " · Public" : " · Herkese açık") : ""}
                </p>
              </div>
            )}

            {phase === "searching" && !roomLobby && !isCreateOrWait && (
              <>
                <div
                  role="status"
                  aria-label={isEn ? "Searching" : "Aranıyor"}
                  className="my-5 w-12 h-12 rounded-full border-2 border-xo-x/25 border-t-xo-x animate-spin shrink-0"
                  style={{ animationDuration: "1.2s" }}
                />

                {/* 2 Koltuklu VS Şeridi */}
                <div className="w-full grid grid-cols-[1fr_auto_1fr] items-center gap-2 text-left">
                  <div className="rounded-xl border border-xo-x/35 bg-canvas/85 px-2.5 py-2 flex items-center gap-2 min-w-0">
                    <AvatarIcon id={props.profile.avatarId} name={props.profile.guestName || props.profile.username} className="w-5 h-5 text-xo-x shrink-0" />
                    <div className="min-w-0">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-xo-x block">X</span>
                      <span className="text-xs font-mono font-bold text-fg truncate block">@{playName}</span>
                    </div>
                  </div>
                  <span className="px-2 py-1 rounded-md bg-cell border border-white/10 text-[11px] font-mono font-bold text-xo-x">
                    VS
                  </span>
                  <div
                    className={`rounded-xl px-2.5 py-2 flex items-center gap-2 min-w-0 transition-colors ${
                      botHandover
                        ? "border border-xo-o/60 bg-xo-o/10"
                        : "border border-dashed border-white/15 bg-canvas/50"
                    }`}
                  >
                    {botHandover ? (
                      <Bot className="w-5 h-5 text-xo-o shrink-0" aria-hidden="true" />
                    ) : (
                      <span className="w-5 h-5 rounded-full bg-white/5 border border-white/15 text-[11px] font-mono font-bold text-muted inline-flex items-center justify-center shrink-0">
                        ?
                      </span>
                    )}
                    <div className="min-w-0">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-xo-o block">O</span>
                      <span className={`text-xs truncate block ${botHandover ? "font-bold text-fg" : "text-muted"}`}>
                        {botHandover ? "Sinefil Bot" : (isEn ? "Searching…" : "Taranıyor…")}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Zaman Sayacı & Sinematik Durum Metni */}
                <p className="mt-4 font-mono text-2xl font-bold tabular-nums tracking-widest text-xo-x" aria-live="polite" data-testid="online-waited">
                  {String(Math.floor(waited / 60)).padStart(2, "0")}:{String(waited % 60).padStart(2, "0")}
                </p>
                <p className="mt-1 text-xs text-muted min-h-[20px]">{queueStatusCopy}</p>
              </>
            )}

            <div className="mt-6 w-full flex flex-col gap-2.5">
              {phase === "error" && (errKind === "room-gone" || errKind === "room-invalid" || errKind === "room-full" || errKind === "room-self") ? (
                <Button variant="primary" onClick={() => setIntent({ kind: "create", cfg: DEFAULT_ROOM, pub: false })} data-testid="online-new-room">{isEn ? "Create Room" : "Salon Kur"}</Button>
              ) : phase === "error" ? (
                <Button variant="primary" onClick={() => setSearchEpoch((n) => n + 1)}>{isEn ? "Try again" : "Yeniden dene"}</Button>
              ) : null}
              {(phase === "error" || intent.kind === "quick" || (isCreateOrWait && waited >= 15)) && (
                <Button variant="secondary" onClick={props.onPlayBot} data-testid="online-play-bot">
                  {isCreateOrWait ? (isEn ? "Play vs Bot while waiting" : "Beklerken Botla Oyna") : (isEn ? "Play vs Bot Now" : "Hemen Botla Oyna")}
                </Button>
              )}
              <Button
                variant="inline"
                className="min-h-[44px]"
                onClick={() => exitCleanly(true)}
                data-testid="online-cancel"
              >
                {roomLobby ? (isEn ? "Leave Room" : "Çık") : (isEn ? "Cancel" : "Vazgeç")}
              </Button>
            </div>
          </div>
        </main>
        {props.mobileBottomNav}
      </div>
    );
  }

  const oppSide: Side = me === "X" ? "O" : "X";
  const oppCosmetics = match.cosmetics?.[oppSide];
  const opponent = {
    name: match.names[oppSide],
    rankTitle: "",
    level: 1,
    avatarId: match.avatars?.[oppSide] ?? "",
    difficulty: "MEDIUM",
    rating: 0,
    style: "BALANCED",
    quote: { tr: "", en: "" },
  } as unknown as BotOpponentProfile;
  const winner = match.winner === null ? null : (view(match.winner) as PlayerSymbol | "DRAW");
  const attempts = Object.fromEntries(Object.entries(match.attempts));
  void attempts;

  const postSlotBase = (() => {
    if (match.winner === null) return undefined;
    const myRematch = Boolean(match.rematch?.meRequested);
    const oppRematch = Boolean(match.rematch?.oppRequested);
    const sc = match.seriesScore;
    const isHostInRoom = match.roomIsHost !== false;
    const mySeries = sc ? (isHostInRoom ? sc.X : sc.O) : 0;
    const oppSeries = sc ? (isHostInRoom ? sc.O : sc.X) : 0;

    if (match.roomCode) {
      const code = match.roomCode;
      return (
        <div className="flex flex-col gap-2" data-testid="room-post-match-actions">
          {sc && (
            <div className="text-[11px] font-mono text-xo-x bg-canvas border border-white/10 rounded-lg py-1.5 px-3 text-center">
              {isEn ? "Room Series:" : "Salon Serisi:"} {mySeries} — {oppSeries}
              {sc.draws > 0 ? ` (${sc.draws} ${isEn ? "draw" : "ber."})` : ""}
            </div>
          )}
          {oppRematch && !myRematch && (
            <p data-testid="rematch-opponent-banner" className="text-xs font-semibold text-xo-x bg-xo-x/10 border border-xo-x/35 rounded-lg py-1.5 px-3">
              {isEn ? "Opponent wants a rematch." : "Rakip rövanş istiyor."}
            </p>
          )}
          <Button
            variant="primary"
            disabled={rematchBusy || myRematch}
            data-testid="room-rematch-btn"
            onClick={async () => {
              setRematchBusy(true);
              try {
                const res = await online.roomRematch(code, match.id);
                if (res.status === "matched") {
                  loadMatchById(res.matchId);
                } else if (res.status === "post_match") {
                  setMatch((prev) => (prev ? { ...prev, rematch: res.rematch, seriesScore: res.seriesScore } : prev));
                }
              } catch {
                /* Yoklama bir sonraki turda durumu senkronlar */
              } finally {
                setRematchBusy(false);
              }
            }}
            className="w-full"
          >
            <RotateCcw className="w-4 h-4 stroke-[2.5]" />
            <span>
              {myRematch
                ? (isEn ? "Waiting for opponent…" : "Rakip bekleniyor…")
                : (isEn ? "Rematch" : "Rövanş")}
            </span>
          </Button>
          <Button
            variant="secondary"
            data-testid="room-challenge-btn"
            onClick={() => void shareChallenge(code, deckOfBoardId(match.board.id)?.deckId)}
            className="w-full"
          >
            {copied ? (isEn ? "Copied" : "Kopyalandı") : isEn ? "Invite / Challenge" : "Davet Et / Meydan Oku"}
          </Button>
          <div className="grid grid-cols-2 gap-2">
            <Button
              variant="secondary"
              disabled={rematchBusy}
              data-testid="room-back-lobby-btn"
              onClick={async () => {
                setRematchBusy(true);
                try {
                  const res = await online.roomLobby(code);
                  matchIdRef.current = "LOBBY_RETURN";
                  activeMatch.clear();
                  setMatch(null);
                  setRoomCode(code);
                  if (res.status === "lobby") {
                    setRoomLobby(res.room);
                    setIntent({
                      kind: "wait_room",
                      code,
                      cfg: { mode: res.room.mode, lane: res.room.lane, clock: res.room.clock },
                      pub: res.room.pub,
                      preloadedLobby: res.room,
                    });
                  } else {
                    setIntent({ kind: "wait_room", code, cfg: DEFAULT_ROOM, pub: false });
                  }
                } catch {
                  exitCleanly(false);
                } finally {
                  setRematchBusy(false);
                }
              }}
              className="w-full text-xs px-2"
            >
              <span>{isEn ? "Back to Lobby" : "Lobiye Dön"}</span>
            </Button>
            <Button
              variant="secondary"
              disabled={rematchBusy}
              data-testid="room-leave-btn"
              onClick={async () => {
                activeMatch.clear();
                await online.roomLeave(code).catch(() => {});
                props.onExit();
              }}
              className="w-full text-xs px-2"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>{isEn ? "Leave" : "Çık"}</span>
            </Button>
          </div>
          <ReportOpponent matchId={match.id} isEn={isEn} />
        </div>
      );
    }

    return (
      <div className="flex flex-col gap-2" data-testid="quick-post-match-actions">
        {match.h2h && (
          <p data-testid="quick-h2h" className="text-xs font-mono text-xo-x text-center tabular-nums" aria-label={isEn ? "Series against this opponent" : "Bu rakiple seri"}>
            {isEn ? "Series" : "Seri"} {match.h2h.me}–{match.h2h.opp}{match.h2h.draws > 0 ? ` (${match.h2h.draws} ${isEn ? "draw" : "ber."})` : ""}
          </p>
        )}
        {oppRematch && !myRematch && (
          <p data-testid="rematch-opponent-banner" className="text-xs font-semibold text-xo-x bg-xo-x/10 border border-xo-x/35 rounded-lg py-1.5 px-3">
            {isEn ? "Opponent wants a rematch." : "Rakip rövanş istiyor."}
          </p>
        )}
        <Button
          variant="primary"
          disabled={rematchBusy || myRematch}
          data-testid="quick-rematch-btn"
          onClick={async () => {
            setRematchBusy(true);
            try {
              const res = await online.matchRematch(match.id);
              if (res.status === "matched") {
                loadMatchById(res.matchId);
              } else if (res.status === "post_match") {
                setMatch((prev) => (prev ? { ...prev, rematch: res.rematch } : prev));
              }
            } catch {
              /* Zaman aşımı veya bağlantı hatası */
            } finally {
              setRematchBusy(false);
            }
          }}
          className="w-full"
        >
          <RotateCcw className="w-4 h-4 stroke-[2.5]" />
          <span>
            {myRematch
              ? `${isEn ? "Waiting for opponent" : "Rakip bekleniyor"}${rematchExpiresAt ? ` · ${Math.max(0, Math.ceil((rematchExpiresAt - rematchNow) / 1000))}` : "…"}`
              : (isEn ? "Request Rematch" : "Rövanş İste")}
          </span>
        </Button>
        {rematchLapsed && !myRematch && (
          <p data-testid="rematch-lapsed" className="text-xs text-muted text-center" role="status">
            {isEn ? "Your opponent did not answer. You can find a new one." : "Rakip yanıtlamadı. Yeni rakip bulabilirsin."}
          </p>
        )}
        <div className="grid grid-cols-2 gap-2">
          <Button
            variant="secondary"
            data-testid="quick-new-opponent-btn"
            onClick={() => {
              activeMatch.clear();
              setMatch(null);
              setIntent({ kind: "quick", mode: props.mode });
              setSearchEpoch((n) => n + 1);
            }}
            className="w-full text-xs px-2"
          >
            <span>{isEn ? "Find New Duel" : "Yeni Rakip Bul"}</span>
          </Button>
          <Button
            variant="secondary"
            data-testid="quick-home-btn"
            onClick={() => {
              activeMatch.clear();
              props.onExit();
            }}
            className="w-full text-xs px-2"
          >
            <Home className="w-3.5 h-3.5 text-muted" />
            <span>{isEn ? "Main Menu" : "Ana Menü"}</span>
          </Button>
        </div>
        <ReportOpponent matchId={match.id} isEn={isEn} />
      </div>
    );
  })();

  const rewardLine = match.reward ? (
    <p className="text-sm font-bold text-xo-x text-center tabular-nums inline-flex items-center justify-center gap-1.5 w-full" data-testid="online-reward" aria-live="polite">
      <MakaraIcon className="w-4 h-4" />
      {`+${match.reward.xp} XP, +${match.reward.makara} Makara`}
    </p>
  ) : null;
  const achUnlocked = (match.reward?.ach ?? []).map((u) => ({ ...u, name: isEn ? u.en : u.tr }));
  const achLine = achUnlocked.length ? (
    <p className="text-xs text-gilt text-center tabular-nums" data-testid="online-achievement" aria-live="polite">
      {achUnlocked
        .slice(0, 2)
        .map((u) => (u.steps > 1 ? `${u.name} ${u.step}/${u.steps}` : u.name))
        .join(", ")}
      {achUnlocked.length > 2 ? ` +${achUnlocked.length - 2}` : ""}
      {` · +${achUnlocked.reduce((n, u) => n + u.makara, 0)} Makara`}
    </p>
  ) : null;
  const onlinePostMatchSlot = postSlotBase ? (
    <>
      {rewardLine}
      {achLine}
      {postSlotBase}
    </>
  ) : undefined;

  return (
    <GameView
      board={match.board}
      boardIndex={0}
      cells={cells}
      currentTurn={view(match.turn) as PlayerSymbol}
      winner={winner}
      winningLine={match.winningLine}
      decidedByFotoFinish={match.decidedByFotoFinish}
      consecutiveMisses={match.consecutiveMisses}
      secondsRemaining={seconds}
      customShotClock={match.clockMs ? match.clockMs / 1000 : 12}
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
      contentPool="FILM"
      isSubmitting={isSubmitting}
      isGoldenReelActive={Boolean(match.goldenReel?.active)}
      goldenReelQuestion={dict.game.goldenReelPrompt}
      goldenReelSecondsOverride={goldenSeconds}
      showSurrenderConfirm={confirmLeave}
      pendingSwitchMode={null}
      pendingOpponent={opponent}
      opponentCosmetics={oppCosmetics}
      pendingBoardIndex={0}
      isIntroActive={intro}
      onCompleteIntro={() => setIntro(false)}
      shakingCellIndex={shaking}
      onToggleMute={props.onToggleMute}
      onHeaderReset={() => setConfirmLeave(true)}
      onRequestExitGame={() => (match.winner === null ? setConfirmLeave(true) : exitCleanly(false))}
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
      onResolveGoldenReelAnswer={resolveGoldenAnswer}
      onResolveGoldenReelTimeout={fetchMatchNow}
      onPlayAgain={() => (intent.kind === "quick" ? setSearchEpoch((n) => n + 1) : exitCleanly(true))}
      playAgainLabel={intent.kind === "quick" ? undefined : (isEn ? "Back to Rooms" : "Salonlar'a Dön")}
      onBackToHome={() => exitCleanly(false)}
      onlinePostMatchSlot={onlinePostMatchSlot}
      onCancelSurrender={() => setConfirmLeave(false)}
      onConfirmSurrender={leave}
    />
  );
}

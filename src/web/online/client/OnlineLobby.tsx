"use client";

import React, { useEffect, useState } from "react";
import { Shuffle, Plus, LogIn, Zap, Users } from "lucide-react";
import { online } from "./client";
import { cleanNick, randomCinemaNick } from "../shared/nicknames";
import { DEFAULT_ROOM, ROOM_CODE_LEN, POLL_LOBBY_MS } from "../shared/protocol";
import type { ClockSeconds, Lane, PublicRoom, RoomMode, RoomSettings } from "../shared/protocol";

export const LANE_LABEL: Record<Lane, { tr: string; en: string }> = {
  CAYLAK: { tr: "Popüler Gişe", en: "Popular" },
  SEYIRCI: { tr: "Festival", en: "Festival" },
  SINEFIL: { tr: "Arşiv", en: "Archive" },
};
export const MODE_LABEL: Record<RoomMode, { tr: string; en: string }> = {
  CLASSIC: { tr: "Klasik", en: "Classic" },
  REVERSE_CAST: { tr: "Ters Kadraj", en: "Reverse Frame" },
};
export const clockLabel = (c: ClockSeconds, isEn: boolean) =>
  c === 0 ? (isEn ? "Untimed" : "Süresiz") : isEn ? `${c} s` : `${c} sn`;

export function normalizeRoomCode(raw: string): string {
  return raw.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, ROOM_CODE_LEN);
}

function Segment<T extends string | number>({
  label,
  value,
  options,
  onPick,
  testid,
}: {
  label: string;
  value: T;
  options: { v: T; text: string }[];
  onPick: (v: T) => void;
  testid: string;
}) {
  return (
    <div className="text-left">
      <p className="mb-1.5 text-[11px] font-medium uppercase tracking-wider text-[#8A8F9A]">{label}</p>
      <div
        className="grid gap-1.5"
        style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }}
        role="group"
        aria-label={label}
      >
        {options.map((o) => (
          <button
            key={String(o.v)}
            type="button"
            aria-pressed={value === o.v}
            onClick={() => onPick(o.v)}
            data-testid={`${testid}-${o.v}`}
            className={`min-h-[44px] lg:min-h-[36px] rounded-lg border px-2.5 py-1.5 text-xs sm:text-sm font-medium leading-tight transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#D9A441] ${
              value === o.v
                ? "border-[#D9A441] bg-[#D9A441]/15 text-[#F1EEE7]"
                : "border-white/10 bg-[#0B0D12]/60 text-[#A5A8B0] hover:border-white/25 hover:text-[#E8E6E1]"
            }`}
          >
            {o.text}
          </button>
        ))}
      </div>
    </div>
  );
}

export interface LobbyPanelProps {
  isEn: boolean;
  name: string;
  onName: (n: string) => void;
  onQuick: () => void;
  onCreate: (cfg: RoomSettings, isPublic: boolean) => void;
  onJoin: (code: string) => void;
  rooms: PublicRoom[];
  onlineAvailable: boolean;
  loadingRooms?: boolean;
  onExit?: () => void;
  hideQuickOnDesktop?: boolean;
}

/**
 * Standart web trivia lobi paneli:
 * takma ad çubuğu, Hızlı Eşleşme (mobilde; masaüstünde ana sahnede), Özel Oda Kur / Oda Koduyla Katıl, Açık Odalar tablosu.
 */
export function LobbyPanel({
  isEn,
  name,
  onName,
  onQuick,
  onCreate,
  onJoin,
  rooms,
  onlineAvailable,
  loadingRooms = false,
  onExit,
  hideQuickOnDesktop = false,
}: LobbyPanelProps) {
  const [cfg, setCfg] = useState<RoomSettings>(DEFAULT_ROOM);
  const [creating, setCreating] = useState(false);
  const [isPublic, setIsPublic] = useState(false);
  const [code, setCode] = useState("");
  const [text, setText] = useState(name);
  useEffect(() => setText(name), [name]);

  const t = (tr: string, en: string) => (isEn ? en : tr);
  const codeOk = code.length === ROOM_CODE_LEN;

  return (
    <section
      className="rounded-2xl border border-white/10 bg-[#14171D] p-4 lg:p-5 flex flex-col gap-3.5 text-left"
      data-testid="online-choose"
      aria-label={t("Online Lobi", "Online Lobby")}
    >
      {/* Üst başlık + kompakt takma ad çubuğu */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-white/[0.08]">
        <div className="min-w-0">
          <div className="flex items-center gap-2 whitespace-nowrap">
            <h2 className="font-serif text-lg font-bold text-[#F1EEE7] whitespace-nowrap">
              {hideQuickOnDesktop ? (
                <>
                  <span className="lg:hidden">{t("Online Lobi", "Online Lobby")}</span>
                  <span className="hidden lg:inline">{t("Özel & Açık Odalar", "Private & Open Rooms")}</span>
                </>
              ) : (
                t("Online Lobi", "Online Lobby")
              )}
            </h2>
            <span
              className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-medium border shrink-0 ${
                onlineAvailable
                  ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
                  : "border-white/10 bg-white/[0.04] text-[#8A8F9A]"
              }`}
            >
              <span className={`w-1.5 h-1.5 rounded-full ${onlineAvailable ? "bg-emerald-400" : "bg-[#8A8F9A]"}`} />
              {onlineAvailable ? t("Çevrimiçi", "Online") : t("Çevrimdışı", "Offline")}
            </span>
          </div>
          <p className="text-xs text-[#8A8F9A] mt-0.5">
            {hideQuickOnDesktop ? (
              <>
                <span className="lg:hidden">{t("Hesapsız misafir eşleşme", "Guest play, no account needed")}</span>
                <span className="hidden lg:inline">{t("Arkadaşınla oyna veya açık odaya katıl", "Play with a friend or join an open room")}</span>
              </>
            ) : (
              t("Hesapsız misafir eşleşme", "Guest play, no account needed")
            )}
          </p>
        </div>

        <div className="flex items-center gap-1.5 sm:max-w-[228px] w-full">
          <label htmlFor="lobby-nick-input" className="sr-only">
            {t("Takma ad", "Nickname")}
          </label>
          <input
            id="lobby-nick-input"
            value={text}
            onChange={(e) => {
              const c = cleanNick(e.target.value);
              setText(c);
              if (c) onName(c);
            }}
            onBlur={() => {
              if (!text.trim()) setText(name);
            }}
            maxLength={18}
            autoComplete="off"
            spellCheck={false}
            placeholder={t("Oyuncu adı", "Nickname")}
            className="min-w-0 flex-1 h-11 lg:h-9 rounded-lg border border-white/15 bg-[#0B0D12] px-3 text-sm text-[#E8E6E1] placeholder:text-[#8A8F9A] focus:border-[#D9A441] focus:outline-none"
            data-testid="online-nick"
          />
          <button
            type="button"
            onClick={() => {
              const n = randomCinemaNick();
              setText(n);
              onName(n);
            }}
            title={t("Rastgele ad seç", "Random nickname")}
            className="h-11 lg:h-9 px-2.5 rounded-lg border border-white/15 bg-[#181B22] hover:border-white/30 text-xs font-medium text-[#E8E6E1] inline-flex items-center gap-1.5 shrink-0 transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#D9A441]"
            data-testid="online-nick-random"
          >
            <Shuffle className="w-3.5 h-3.5 text-[#D9A441]" />
            <span>{t("Rastgele", "Random")}</span>
          </button>
        </div>
      </div>

      {/* Hızlı Eşleşme (yalnızca mobil/bağımsız lobi) + Özel Oda Kur */}
      <div className={`grid grid-cols-1 sm:grid-cols-2 gap-2.5 ${hideQuickOnDesktop ? "lg:grid-cols-1" : ""}`}>
        <button
          type="button"
          onClick={onQuick}
          disabled={!onlineAvailable}
          data-testid="online-quick"
          className={`min-h-[44px] lg:h-10 px-4 rounded-lg bg-[#D9A441] hover:bg-[#e4b04e] disabled:opacity-45 disabled:pointer-events-none text-[#0B0D12] font-semibold text-sm inline-flex items-center justify-center gap-2 transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#D9A441] ${
            hideQuickOnDesktop ? "lg:hidden" : ""
          }`}
        >
          <Zap className="w-4 h-4 fill-current" />
          <span>{t("Hızlı Eşleşme", "Quick Match")}</span>
        </button>

        <button
          type="button"
          onClick={() => setCreating((v) => !v)}
          disabled={!onlineAvailable}
          aria-expanded={creating}
          data-testid="online-create-room"
          className={`min-h-[44px] lg:h-10 px-4 rounded-lg border font-medium text-sm inline-flex items-center justify-center gap-2 transition disabled:opacity-45 disabled:pointer-events-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#D9A441] ${
            creating
              ? "border-[#D9A441]/60 bg-[#D9A441]/10 text-[#F1EEE7]"
              : "border-white/15 bg-[#181B22] hover:border-white/30 text-[#E8E6E1]"
          }`}
        >
          <Plus className="w-4 h-4 text-[#D9A441]" />
          <span>{t("Özel Oda Kur", "Create Private Room")}</span>
        </button>
      </div>

      {/* Genişleyen Özel Oda Formu */}
      {creating && (
        <div
          className="flex flex-col gap-3 rounded-xl border border-white/10 bg-[#0B0D12]/70 p-3.5"
          data-testid="online-room-form"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Segment
              label={t("Mod", "Mode")}
              value={cfg.mode}
              testid="opt-mode"
              options={(["CLASSIC", "REVERSE_CAST"] as RoomMode[]).map((v) => ({
                v,
                text: MODE_LABEL[v][isEn ? "en" : "tr"],
              }))}
              onPick={(mode) => setCfg({ ...cfg, mode })}
            />
            <Segment
              label={t("Süre", "Move time")}
              value={cfg.clock}
              testid="opt-clock"
              options={([12, 30, 0] as ClockSeconds[]).map((v) => ({ v, text: clockLabel(v, isEn) }))}
              onPick={(clock) => setCfg({ ...cfg, clock })}
            />
          </div>
          {cfg.mode === "CLASSIC" && (
            <Segment
              label={t("Zorluk", "Difficulty")}
              value={cfg.lane}
              testid="opt-lane"
              options={(["CAYLAK", "SEYIRCI", "SINEFIL"] as Lane[]).map((v) => ({
                v,
                text: LANE_LABEL[v][isEn ? "en" : "tr"],
              }))}
              onPick={(lane) => setCfg({ ...cfg, lane })}
            />
          )}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
            <label className="inline-flex items-center gap-2 text-xs sm:text-sm text-[#C9CCD3] cursor-pointer min-h-[44px] sm:min-h-0">
              <input
                type="checkbox"
                checked={isPublic}
                onChange={(e) => setIsPublic(e.target.checked)}
                data-testid="opt-public"
                className="w-4 h-4 accent-[#D9A441] rounded"
              />
              <span>{t("Açık Odalar listesinde göster", "List in Open Rooms")}</span>
            </label>
            <button
              type="button"
              onClick={() => onCreate(cfg, isPublic)}
              data-testid="online-room-create-go"
              className="min-h-[44px] lg:h-9 px-4 rounded-lg bg-[#D9A441] hover:bg-[#e4b04e] text-[#0B0D12] font-semibold text-sm transition shrink-0 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#D9A441]"
            >
              {t("Odayı Kur", "Create Room")}
            </button>
          </div>
        </div>
      )}

      {/* Tek satırlık Oda Koduyla Katıl */}
      <form
        className="flex items-center gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          if (codeOk && onlineAvailable) onJoin(code);
        }}
      >
        <input
          value={code}
          onChange={(e) => setCode(normalizeRoomCode(e.target.value))}
          onPaste={(e) => {
            const pasted = e.clipboardData.getData("text");
            if (pasted) {
              e.preventDefault();
              setCode(normalizeRoomCode(pasted));
            }
          }}
          placeholder={t("Oda Koduyla Katıl (6 hane)", "Join by room code (6 chars)")}
          aria-label={t("Oda Koduyla Katıl", "Join by room code")}
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          className="min-w-0 flex-1 h-11 lg:h-9 rounded-lg border border-white/15 bg-[#0B0D12] px-3 font-mono text-sm uppercase tracking-[0.22em] text-[#E8E6E1] placeholder:font-sans placeholder:normal-case placeholder:tracking-normal placeholder:text-[#8A8F9A] focus:border-[#D9A441] focus:outline-none"
          data-testid="online-code-input"
        />
        <button
          type="submit"
          disabled={!codeOk || !onlineAvailable}
          data-testid="online-join-room"
          className="min-h-[44px] lg:h-9 px-4 rounded-lg border border-white/15 bg-[#181B22] hover:border-[#D9A441]/60 hover:text-[#F1EEE7] disabled:opacity-40 disabled:pointer-events-none text-sm font-medium text-[#E8E6E1] inline-flex items-center gap-1.5 shrink-0 transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#D9A441]"
        >
          <LogIn className="w-3.5 h-3.5 text-[#D9A441]" />
          <span>{t("Katıl", "Join")}</span>
        </button>
      </form>

      {/* Açık Odalar Tablosu */}
      <div className="pt-0.5" aria-label={t("Açık Odalar", "Open Rooms")} data-testid="open-rooms">
        <div className="flex items-center justify-between mb-2">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-[#8A8F9A] inline-flex items-center gap-1.5">
            <Users className="w-3.5 h-3.5" />
            <span>{t("Açık Odalar", "Open Rooms")}</span>
          </h3>
          {onlineAvailable && rooms.length > 0 && (
            <span className="text-xs font-mono tabular-nums text-[#8A8F9A]">{rooms.length}</span>
          )}
        </div>

        {!onlineAvailable ? (
          <div className="min-h-[56px] max-h-[88px] rounded-lg border border-white/10 bg-[#0B0D12]/50 px-3.5 py-2.5 flex items-center">
            <p className="text-xs sm:text-sm text-[#8A8F9A] leading-snug">
              {t(
                "Online lobiye şu an ulaşılamıyor — Çevrimdışı (Bot) ile hemen oynayabilirsin.",
                "Online lobby is currently unreachable — you can play vs Bot offline right away."
              )}
            </p>
          </div>
        ) : loadingRooms ? (
          <p className="min-h-[56px] max-h-[88px] rounded-lg border border-white/10 bg-[#0B0D12]/50 px-3.5 py-2.5 text-xs sm:text-sm text-[#8A8F9A] flex items-center" data-testid="rooms-loading">
            {t("Açık odalar yükleniyor…", "Loading open rooms…")}
          </p>
        ) : rooms.length === 0 ? (
          <div className="min-h-[56px] max-h-[88px] rounded-lg border border-white/10 bg-[#0B0D12]/50 px-3.5 py-2.5 flex items-center justify-between gap-3">
            <p className="text-xs sm:text-sm text-[#8A8F9A]">
              {t("Şu an bekleyen açık oda yok", "No open rooms right now")}
            </p>
            <button
              type="button"
              onClick={() => {
                setIsPublic(true);
                setCreating(true);
              }}
              className="min-h-[44px] lg:min-h-[32px] px-2 rounded text-xs font-semibold text-[#D9A441] hover:text-[#e4b04e] whitespace-nowrap shrink-0 transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#D9A441]"
            >
              {t("İlk odayı sen kur →", "Create one →")}
            </button>
          </div>
        ) : (
          <div className="rounded-xl border border-white/10 bg-[#0B0D12]/50 overflow-hidden">
            <div className="hidden sm:grid sm:grid-cols-[minmax(0,1.4fr)_1fr_1fr_72px_76px] gap-2 px-3.5 py-2 border-b border-white/[0.08] text-[11px] font-medium uppercase tracking-wider text-[#8A8F9A]">
              <span>{t("Oda Sahibi", "Host")}</span>
              <span>{t("Mod", "Mode")}</span>
              <span>{t("Zorluk", "Difficulty")}</span>
              <span>{t("Süre", "Time")}</span>
              <span className="text-right">{t("Katıl", "Join")}</span>
            </div>
            <ul className="divide-y divide-white/[0.06]">
              {rooms.map((r) => (
                <li key={r.code}>
                  <button
                    type="button"
                    onClick={() => onJoin(r.code)}
                    data-testid="open-room"
                    className="w-full min-h-[44px] px-3.5 py-2 text-left hover:bg-white/[0.04] transition grid grid-cols-[minmax(0,1fr)_auto] sm:grid-cols-[minmax(0,1.4fr)_1fr_1fr_72px_76px] items-center gap-2 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#D9A441]"
                  >
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-medium text-[#F1EEE7]">{r.name}</span>
                      <span className="sm:hidden block truncate text-xs text-[#8A8F9A]">
                        {MODE_LABEL[r.mode][isEn ? "en" : "tr"]}
                        {r.mode === "CLASSIC" ? ` · ${LANE_LABEL[r.lane][isEn ? "en" : "tr"]}` : ""} · {clockLabel(r.clock, isEn)}
                      </span>
                    </span>
                    <span className="hidden sm:block truncate text-xs text-[#C9CCD3]">
                      {MODE_LABEL[r.mode][isEn ? "en" : "tr"]}
                    </span>
                    <span className="hidden sm:block truncate text-xs text-[#8A8F9A]">
                      {r.mode === "CLASSIC" ? LANE_LABEL[r.lane][isEn ? "en" : "tr"] : "—"}
                    </span>
                    <span className="hidden sm:block text-xs font-mono tabular-nums text-[#8A8F9A]">
                      {clockLabel(r.clock, isEn)}
                    </span>
                    <span className="text-right text-xs font-semibold text-[#D9A441]">{t("Katıl", "Join")}</span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      {!onExit && (
        <div className="hidden lg:flex items-center justify-between gap-2 pt-2.5 border-t border-white/[0.06] text-[11px] text-[#8A8F9A]">
          <span>{t("Özel oda süreleri: 12 sn · 30 sn · Süresiz", "Room clocks: 12 s · 30 s · Untimed")}</span>
          <span className="font-mono text-[#6F7480]">{t("Üyelik gerekmez", "No account")}</span>
        </div>
      )}

      {onExit && (
        <div className="pt-1 flex justify-end">
          <button
            type="button"
            onClick={onExit}
            data-testid="online-cancel"
            className="min-h-[44px] lg:min-h-[36px] px-3 rounded-lg text-xs font-medium text-[#A5A8B0] hover:text-[#F1EEE7] hover:bg-white/[0.05] transition"
          >
            {t("Geri", "Back")}
          </button>
        </div>
      )}
    </section>
  );
}

interface Props {
  isEn: boolean;
  name: string;
  onName: (n: string) => void;
  onQuick: () => void;
  onCreate: (cfg: RoomSettings, isPublic: boolean) => void;
  onJoin: (code: string) => void;
  onExit: () => void;
}

/** Doğrudan /room bağlantısı açıldığında kullanılan bağımsız lobi görünümü. */
export function OnlineLobby(p: Props) {
  const [rooms, setRooms] = useState<PublicRoom[]>([]);
  const [loadingRooms, setLoadingRooms] = useState(true);
  const [onlineAvailable, setOnlineAvailable] = useState<boolean>(true);

  useEffect(() => {
    let dead = false;
    const load = () => {
      if (typeof navigator !== "undefined" && !navigator.onLine) {
        if (!dead) {
          setOnlineAvailable(false);
          setLoadingRooms(false);
        }
        return;
      }
      if (!document.hidden) {
        online
          .roomsList()
          .then((r) => {
            if (!dead) {
              setOnlineAvailable(true);
              setRooms(r.rooms);
              setLoadingRooms(false);
            }
          })
          .catch(() => {
            if (!dead) {
              setOnlineAvailable(false);
              setLoadingRooms(false);
            }
          });
      }
    };
    const onOffline = () => !dead && setOnlineAvailable(false);
    const onOnline = () => {
      if (!dead) {
        setOnlineAvailable(true);
        load();
      }
    };
    load();
    const t = setInterval(load, POLL_LOBBY_MS);
    document.addEventListener("visibilitychange", load);
    window.addEventListener("offline", onOffline);
    window.addEventListener("online", onOnline);
    return () => {
      dead = true;
      clearInterval(t);
      document.removeEventListener("visibilitychange", load);
      window.removeEventListener("offline", onOffline);
      window.removeEventListener("online", onOnline);
    };
  }, []);

  return (
    <div className="relative h-app w-full overflow-y-auto overscroll-contain bg-[#0B0D12] text-[#E8E6E1] flex flex-col">
      <nav aria-label={p.isEn ? "Room navigation" : "Salon gezinmesi"} className="mx-auto w-full max-w-3xl px-4 pt-4">
        <button
          type="button"
          onClick={p.onExit}
          className="min-h-[44px] px-3 rounded-lg text-xs font-medium text-[#A5A8B0] hover:text-[#F1EEE7] hover:bg-white/[0.05] transition"
        >
          {p.isEn ? "Back to Home" : "Gişeye dön"}
        </button>
      </nav>
      <main className="mx-auto flex flex-1 w-full max-w-3xl flex-col justify-center px-4 py-6">
        <h1 className="sr-only">{p.isEn ? "Online Lobby | Crosscut" : "Online Lobi | Crosscut"}</h1>
        <LobbyPanel
          isEn={p.isEn}
          name={p.name}
          onName={p.onName}
          onQuick={p.onQuick}
          onCreate={p.onCreate}
          onJoin={p.onJoin}
          rooms={rooms}
          onlineAvailable={onlineAvailable}
          loadingRooms={loadingRooms}
          onExit={p.onExit}
        />
      </main>
    </div>
  );
}

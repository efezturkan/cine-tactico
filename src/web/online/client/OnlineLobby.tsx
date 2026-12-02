"use client";

import React, { useEffect, useState } from "react";
import { Button } from "@/components/ui/Button";
import { online } from "./client";
import { cleanNick, randomCinemaNick } from "../shared/nicknames";
import { DEFAULT_ROOM, ROOM_CODE_LEN, POLL_LOBBY_MS } from "../shared/protocol";
import type { ClockSeconds, Lane, PublicRoom, RoomMode, RoomSettings } from "../shared/protocol";

export const LANE_LABEL: Record<Lane, { tr: string; en: string }> = {
  CAYLAK: { tr: "Popüler Gişe", en: "Popular Box Office" },
  SEYIRCI: { tr: "Festival", en: "Festival" },
  SINEFIL: { tr: "Arşiv", en: "Archive" },
};
export const MODE_LABEL: Record<RoomMode, { tr: string; en: string }> = {
  CLASSIC: { tr: "Klasik Düello", en: "Classic Duel" },
  REVERSE_CAST: { tr: "Ters Kadraj", en: "Reverse Frame" },
};
export const clockLabel = (c: ClockSeconds, isEn: boolean) => (c === 0 ? (isEn ? "Untimed" : "Süresiz") : isEn ? `${c} s` : `${c} sn`);

interface Props {
  isEn: boolean;
  name: string;
  onName: (n: string) => void;
  onQuick: () => void;
  onCreate: (cfg: RoomSettings, isPublic: boolean) => void;
  onJoin: (code: string) => void;
  onExit: () => void;
}

function Segment<T extends string | number>({ label, value, options, onPick, testid }: {
  label: string; value: T; options: { v: T; text: string }[]; onPick: (v: T) => void; testid: string;
}) {
  return (
    <div className="text-left">
      <p className="mb-1.5 text-xs uppercase tracking-wider text-[#A5A8B0]">{label}</p>
      <div className="grid gap-2" style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }} role="group" aria-label={label}>
        {options.map((o) => (
          <button
            key={String(o.v)}
            type="button"
            aria-pressed={value === o.v}
            onClick={() => onPick(o.v)}
            data-testid={`${testid}-${o.v}`}
            className={`rounded-lg border px-2 py-2.5 text-sm leading-tight transition-colors ${
              value === o.v ? "border-[#D9A441] bg-[#D9A441]/15 text-[#E8E6E1]" : "border-white/15 bg-white/5 text-[#A5A8B0] hover:border-white/30"
            }`}
          >
            {o.text}
          </button>
        ))}
      </div>
    </div>
  );
}

/** Online ekranı: takma ad, hızlı eşleşme, oda kur (3 ayar), açık odalar, kodla katıl. */
export function OnlineLobby(p: Props) {
  const { isEn } = p;
  const [cfg, setCfg] = useState<RoomSettings>(DEFAULT_ROOM);
  const [creating, setCreating] = useState(false);
  const [isPublic, setIsPublic] = useState(false);
  const [code, setCode] = useState("");
  const [rooms, setRooms] = useState<PublicRoom[]>([]);
  // Ad profil kartıyla aynıdır: burada değiştirmek profilini de değiştirir. Boş bırakılırsa eski ad kalır.
  const [text, setText] = useState(p.name);
  useEffect(() => setText(p.name), [p.name]);

  // Açık odalar: lobi açıkken ve sekme görünürken 8 sn'de bir tazele; sekme arka plandaysa durur (komut bütçesi)
  useEffect(() => {
    let dead = false;
    const load = () => { if (!document.hidden) online.roomsList().then((r) => !dead && setRooms(r.rooms)).catch(() => {}); };
    load();
    const t = setInterval(load, POLL_LOBBY_MS);
    document.addEventListener("visibilitychange", load);
    return () => { dead = true; clearInterval(t); document.removeEventListener("visibilitychange", load); };
  }, []);

  const t = (tr: string, en: string) => (isEn ? en : tr);
  const codeOk = code.length === ROOM_CODE_LEN;

  return (
    <main className="h-app w-full overflow-y-auto bg-[#0B0D12] text-[#E8E6E1]" data-testid="online-choose">
      <div className="mx-auto flex min-h-full w-full max-w-sm flex-col justify-center gap-5 px-6 py-8 text-center">
        <h1 className="font-serif text-2xl sm:text-3xl font-bold text-balance">{t("Online oyna", "Play online")}</h1>

        <div className="text-left">
          <span className="mb-1.5 block text-xs uppercase tracking-wider text-[#A5A8B0]">{t("Takma adın", "Your nickname")}</span>
          <span className="flex gap-2">
            <input
              value={text}
              onChange={(e) => { const c = cleanNick(e.target.value); setText(c); if (c) p.onName(c); }}
              onBlur={() => { if (!text.trim()) setText(p.name); }}
              maxLength={18}
              autoComplete="off"
              spellCheck={false}
              className="min-w-0 flex-1 rounded-xl border border-white/15 bg-white/5 px-4 py-3 text-[#E8E6E1]"
              data-testid="online-nick"
            />
            <Button variant="secondary" type="button" onClick={() => { const n = randomCinemaNick(); setText(n); p.onName(n); }} data-testid="online-nick-random">{t("Rastgele", "Random")}</Button>
          </span>
          <span className="mt-1 block text-xs text-[#A5A8B0]">{t("Hesap yok. Bu ad Sinefil Kartı'nda da görünür.", "No account. This name also shows on your Cinephile Card.")}</span>
        </div>

        <Button variant="primary" onClick={p.onQuick} data-testid="online-quick">{t("Hızlı eşleş", "Quick match")}</Button>

        {!creating ? (
          <Button variant="secondary" onClick={() => setCreating(true)} data-testid="online-create-room">{t("Oda kur", "Create a room")}</Button>
        ) : (
          <section className="flex flex-col gap-3 rounded-2xl border border-white/10 bg-white/[0.03] p-4" data-testid="online-room-form">
            <Segment
              label={t("Mod", "Mode")} value={cfg.mode} testid="opt-mode"
              options={(["CLASSIC", "REVERSE_CAST"] as RoomMode[]).map((v) => ({ v, text: MODE_LABEL[v][isEn ? "en" : "tr"] }))}
              onPick={(mode) => setCfg({ ...cfg, mode })}
            />
            {cfg.mode === "CLASSIC" && (
              <Segment
                label={t("Zorluk şeridi", "Difficulty lane")} value={cfg.lane} testid="opt-lane"
                options={(["CAYLAK", "SEYIRCI", "SINEFIL"] as Lane[]).map((v) => ({ v, text: LANE_LABEL[v][isEn ? "en" : "tr"] }))}
                onPick={(lane) => setCfg({ ...cfg, lane })}
              />
            )}
            <Segment
              label={t("Hamle süresi", "Move time")} value={cfg.clock} testid="opt-clock"
              options={([30, 60, 0] as ClockSeconds[]).map((v) => ({ v, text: clockLabel(v, isEn) }))}
              onPick={(clock) => setCfg({ ...cfg, clock })}
            />
            <label className="flex items-center gap-2 text-left text-sm">
              <input type="checkbox" checked={isPublic} onChange={(e) => setIsPublic(e.target.checked)} data-testid="opt-public" />
              <span>{t("Herkese açık (Açık Odalar listesinde görünür)", "Public (shows in Open rooms)")}</span>
            </label>
            <Button variant="primary" onClick={() => p.onCreate(cfg, isPublic)} data-testid="online-room-create-go">{t("Odayı kur", "Create room")}</Button>
          </section>
        )}

        <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); if (codeOk) p.onJoin(code); }}>
          <input
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, ROOM_CODE_LEN))}
            placeholder={t("Oda kodu", "Room code")}
            aria-label={t("Oda kodu", "Room code")}
            autoComplete="off" autoCapitalize="characters" spellCheck={false}
            className="min-w-0 flex-1 rounded-xl border border-white/15 bg-white/5 px-4 py-3 text-center font-mono uppercase tracking-[0.3em] text-[#E8E6E1] placeholder:tracking-normal placeholder:text-[#A5A8B0]"
            data-testid="online-code-input"
          />
          <Button variant="secondary" type="submit" disabled={!codeOk} data-testid="online-join-room">{t("Katıl", "Join")}</Button>
        </form>

        <section className="text-left" aria-label={t("Açık odalar", "Open rooms")} data-testid="open-rooms">
          <p className="mb-2 text-xs uppercase tracking-wider text-[#A5A8B0]">{t("Açık odalar", "Open rooms")}</p>
          {rooms.length === 0 ? (
            <p className="rounded-xl border border-white/10 px-4 py-3 text-sm text-[#A5A8B0]">{t("Şu an bekleyen oda yok.", "No rooms waiting right now.")}</p>
          ) : (
            <ul className="flex flex-col gap-2">
              {rooms.map((r) => (
                <li key={r.code}>
                  <button
                    type="button"
                    onClick={() => p.onJoin(r.code)}
                    className="flex w-full items-center justify-between gap-3 rounded-xl border border-white/15 bg-white/5 px-4 py-3 text-left hover:border-[#D9A441]/60"
                    data-testid="open-room"
                  >
                    <span className="min-w-0">
                      <span className="block truncate font-medium">{r.name}</span>
                      <span className="block truncate text-xs text-[#A5A8B0]">
                        {MODE_LABEL[r.mode][isEn ? "en" : "tr"]}
                        {r.mode === "CLASSIC" ? ` · ${LANE_LABEL[r.lane][isEn ? "en" : "tr"]}` : ""} · {clockLabel(r.clock, isEn)}
                      </span>
                    </span>
                    <span className="shrink-0 text-sm text-[#D9A441]">{t("Katıl", "Join")}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>

        <Button variant="inline" onClick={p.onExit} data-testid="online-cancel">{t("Geri", "Back")}</Button>
      </div>
    </main>
  );
}

"use client";

import React, { useEffect, useState } from "react";
import { Plus, LogIn, Zap, Users, Edit3, Check, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { WebFooter } from "@/web/components/WebFooter";
import { online } from "./client";
import { extractRoomCode } from "../shared/protocol";
import { DEFAULT_ROOM, ROOM_CODE_LEN, POLL_LOBBY_MS } from "../shared/protocol";
import type { ClockSeconds, Lane, PublicRoom, QuickQueueMode, RoomMode, RoomSettings } from "../shared/protocol";
import type { IdentityPlayer } from "../../identity/shared/protocol";
import { QuickIdentityCard } from "../../identity/client/QuickIdentityCard";
import { checkHandle, setHandle } from "../../identity/client/identityClient";
import { HANDLE_COOLDOWN_MS, validateHandle } from "../../identity/shared/handle";

export const LANE_LABEL: Record<Lane, { tr: string; en: string }> = {
  CAYLAK: { tr: "Popüler Gişe", en: "Popular" },
  SEYIRCI: { tr: "Festival", en: "Festival" },
  SINEFIL: { tr: "Arşiv", en: "Archive" },
};
export const QUICK_MODES: { id: QuickQueueMode; tr: string; en: string }[] = [
  { id: "RANDOM", tr: "Rastgele (3 Mod)", en: "Random (3 Modes)" },
  { id: "CLASSIC", tr: "Klasik", en: "Classic" },
  { id: "REVERSE_CAST", tr: "Ters Kadraj", en: "Reverse Frame" },
  { id: "CINE_CONCEPT", tr: "Konsept", en: "Concept" },
];
export const MODE_LABEL: Record<RoomMode, { tr: string; en: string }> = {
  RANDOM: { tr: "Rastgele (3 Mod)", en: "Random (3 Modes)" },
  CLASSIC: { tr: "Klasik", en: "Classic" },
  REVERSE_CAST: { tr: "Ters Kadraj", en: "Reverse Frame" },
  CINE_CONCEPT: { tr: "Konsept", en: "Concept" },
};
export const ROOM_MODES: RoomMode[] = ["RANDOM", "CLASSIC", "REVERSE_CAST", "CINE_CONCEPT"];
export const clockLabel = (c: ClockSeconds, isEn: boolean) =>
  c === 0 ? (isEn ? "Untimed" : "Süresiz") : isEn ? `${c} s` : `${c} sn`;

export function normalizeRoomCode(raw: string): string {
  return extractRoomCode(raw);
}

function Segment<T extends string | number>({
  label,
  value,
  options,
  onPick,
  testid,
  cols,
}: {
  label: string;
  value: T;
  options: { v: T; text: string }[];
  onPick: (v: T) => void;
  testid: string;
  cols?: number;
}) {
  return (
    <div className="text-left">
      <p className="mb-1.5 text-[11px] font-medium uppercase tracking-wider text-[#8A8F9A]">{label}</p>
      <div
        className="grid gap-1.5"
        style={{ gridTemplateColumns: `repeat(${cols ?? options.length}, minmax(0, 1fr))` }}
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
  onQuick: (mode: QuickQueueMode) => void;
  onCreate: (cfg: RoomSettings, isPublic: boolean, title?: string) => void;
  onJoin: (code: string) => void;
  rooms: PublicRoom[];
  onlineAvailable: boolean;
  loadingRooms?: boolean;
  onExit?: () => void;
  onPlayBot?: () => void;
  identityPlayer?: IdentityPlayer | null;
  onIdentityUpdated?: (player: IdentityPlayer) => void;
}

/**
 * Online Odalar paneli:
 * Hızlı Eşleşme (Klasik / Ters Kadraj seçimi), Özel Gösterim (oda kur / kodla katıl),
 * oyuncu adı ve Açık Salonlar listesi.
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
  onPlayBot,
  identityPlayer,
  onIdentityUpdated,
}: LobbyPanelProps) {
  const [quickMode, setQuickMode] = useState<QuickQueueMode>("RANDOM");
  const [cfg, setCfg] = useState<RoomSettings>(DEFAULT_ROOM);
  const [roomTitle, setRoomTitle] = useState("");
  const [creating, setCreating] = useState(false);
  const [isPublic, setIsPublic] = useState(false);
  const [code, setCode] = useState("");
  const [editingHandle, setEditingHandle] = useState(false);
  const [draftHandle, setDraftHandle] = useState(identityPlayer?.handle ?? name);
  const [handleFeedback, setHandleFeedback] = useState<{ kind: "idle" | "ok" | "bad"; msg?: string }>({ kind: "idle" });
  const [savingHandle, setSavingHandle] = useState(false);
  useEffect(() => {
    setDraftHandle(identityPlayer?.handle ?? name);
  }, [identityPlayer?.handle, name]);

  const cooldownLeftMs =
    identityPlayer?.handleIsCustom && identityPlayer.handleChangedAt
      ? Math.max(0, HANDLE_COOLDOWN_MS - (Date.now() - Date.parse(identityPlayer.handleChangedAt)))
      : 0;
  const cooldownDays = Math.ceil(cooldownLeftMs / 86_400_000);

  useEffect(() => {
    if (!editingHandle) return;
    const clean = draftHandle.trim().replace(/^@+/, "");
    const current = identityPlayer?.handle ?? name;
    if (!clean || clean === current) {
      setHandleFeedback({ kind: "idle" });
      return;
    }
    const local = validateHandle(clean);
    if (!local.ok) {
      setHandleFeedback({
        kind: "bad",
        msg:
          local.code === "chars"
            ? isEn ? "ASCII only: A-Z, 0-9, _ ." : "Yalnızca A-Z, 0-9, _ ve ."
            : local.code === "length"
            ? isEn ? "3–18 characters" : "3–18 karakter olmalı"
            : isEn ? "Not allowed" : "Uygun değil",
      });
      return;
    }
    const t = setTimeout(() => {
      checkHandle(local.handle)
        .then((r) =>
          setHandleFeedback(
            r.available
              ? { kind: "ok", msg: isEn ? "Available" : "Uygun" }
              : { kind: "bad", msg: isEn ? "Already taken" : "Bu isim alınmış" }
          )
        )
        .catch(() => {});
    }, 200);
    return () => clearTimeout(t);
  }, [draftHandle, editingHandle, identityPlayer?.handle, name, isEn]);

  const t = (tr: string, en: string) => (isEn ? en : tr);
  const codeOk = code.length === ROOM_CODE_LEN;

  return (
    <div
      data-testid="online-choose"
      aria-label={t("Online Salon", "Online Rooms")}
      className="grid grid-cols-1 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] gap-3.5 lg:gap-5 items-start text-left"
    >
      {/* SOL SÜTUN: Hızlı Eşleşme + Özel Gösterim (Oda Kur & Kodla Katıl) */}
      <div className="flex flex-col gap-3.5 min-w-0">
        {/* 1. Hızlı Eşleşme */}
        <section className="rounded-2xl border border-white/10 bg-[#14171D] p-4 lg:p-5 flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="font-serif text-lg font-bold text-[#F1EEE7]">
                  {t("Sinema Düellosu", "Cinema Duel")}
                </h2>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase tracking-wider border border-[#D9A441]/30 bg-[#D9A441]/10 text-[#D9A441]">
                  {t("Online · 12 sn", "Online · 12 s")}
                </span>
              </div>
              <p className="text-xs text-[#8A8F9A] mt-0.5">
                {t("Hesapsız misafir düellosu · 3 moddan biri", "Guest duel · all 3 modes supported")}
              </p>
            </div>
            <span
              className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-medium border shrink-0 ${
                onlineAvailable
                  ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
                  : "border-white/10 bg-white/[0.04] text-[#8A8F9A]"
              }`}
            >
              <span className={`w-1.5 h-1.5 rounded-full ${onlineAvailable ? "bg-emerald-400" : "bg-[#8A8F9A]"}`} />
              {onlineAvailable ? t("Çevrimiçi", "Online") : t("Çevrimdışı", "Offline")}
            </span>
          </div>

          <div
            role="group"
            aria-label={t("Eşleşme modu", "Matchmaking mode")}
            className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-[#0B0D12] border border-white/10"
          >
            {QUICK_MODES.map((m) => {
              const selected = quickMode === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  aria-pressed={selected}
                  data-testid={`lobby-quick-${m.id}`}
                  onClick={() => setQuickMode(m.id)}
                  className={`min-h-[44px] lg:min-h-[36px] rounded-lg px-2.5 text-xs sm:text-sm font-medium transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#D9A441] ${
                    selected
                      ? "bg-[#181B22] text-[#F1EEE7] border border-[#D9A441]/60"
                      : "text-[#8A8F9A] hover:text-[#E8E6E1] border border-transparent"
                  }`}
                >
                  {isEn ? m.en : m.tr}
                </button>
              );
            })}
          </div>

          <Button
            variant="primary"
            fullWidth
            disabled={!onlineAvailable}
            onClick={() => onQuick(quickMode)}
            data-testid="online-quick"
            className="gap-2"
          >
            <Zap className="w-4 h-4 fill-current shrink-0" />
            <span>{t("RAKİP BUL", "FIND OPPONENT")}</span>
          </Button>
        </section>

        {/* 2. Özel Gösterim (Oda Kur / Kodla Katıl) */}
        <section className="rounded-2xl border border-white/10 bg-[#14171D] p-4 lg:p-5 flex flex-col gap-3">
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="font-serif text-base font-bold text-[#F1EEE7]">
                {t("Özel Gösterim", "Private Screening")}
              </h2>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-medium uppercase tracking-wider border border-white/10 bg-white/[0.04] text-[#A5A8B0]">
                {t("Özel · Derecesiz", "Casual · Unranked")}
              </span>
            </div>
            <p className="text-xs text-[#8A8F9A] mt-0.5">
              {t("Arkadaşınla oda kur ya da 6 haneli kodla katıl", "Host a room or join with a 6-character code")}
            </p>
          </div>

          <button
            type="button"
            onClick={() => setCreating((v) => !v)}
            disabled={!onlineAvailable}
            aria-expanded={creating}
            data-testid="online-create-room"
            className={`w-full min-h-[44px] lg:h-10 px-4 rounded-xl border font-medium text-sm inline-flex items-center justify-center gap-2 transition disabled:opacity-45 disabled:pointer-events-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#D9A441] ${
              creating
                ? "border-[#D9A441]/60 bg-[#D9A441]/10 text-[#F1EEE7]"
                : "border-white/15 bg-[#181B22] hover:border-white/30 text-[#E8E6E1]"
            }`}
          >
            <Plus className="w-4 h-4 text-[#D9A441]" />
            <span>{t("Oda Kur", "Create Private Room")}</span>
          </button>

          {creating && (
            <div
              className="flex flex-col gap-3 rounded-xl border border-white/10 bg-[#0B0D12]/70 p-3.5"
              data-testid="online-room-form"
            >
              <div className="text-left">
                <label htmlFor="opt-room-title-input" className="mb-1.5 block text-[11px] font-medium uppercase tracking-wider text-[#8A8F9A]">
                  {t("Oda Adı (İsteğe Bağlı)", "Room Name (Optional)")}
                </label>
                <input
                  id="opt-room-title-input"
                  type="text"
                  value={roomTitle}
                  onChange={(e) => setRoomTitle(e.target.value)}
                  maxLength={24}
                  autoComplete="off"
                  data-testid="opt-room-title"
                  placeholder={t("Örn. Nolan Gecesi (küfür & link engelli)", "e.g. Nolan Night (profanity filtered)")}
                  className="w-full h-10 rounded-lg border border-white/15 bg-[#0B0D12] px-3 text-base sm:text-sm text-[#E8E6E1] placeholder:text-[#8A8F9A]/60 focus:border-[#D9A441] focus:outline-none"
                />
              </div>
              <div className="grid grid-cols-1 gap-3">
                <Segment
                  label={t("Mod", "Mode")}
                  value={cfg.mode}
                  testid="opt-mode"
                  cols={2}
                  options={ROOM_MODES.map((v) => ({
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
                  <span>{t("Açık Salonlar listesinde göster", "List in Open Rooms")}</span>
                </label>
                <button
                  type="button"
                  onClick={() => onCreate(cfg, isPublic, roomTitle)}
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
              placeholder={t("Koda Katıl (6 hane)", "Join by room code (6 chars)")}
              aria-label={t("Oda Koduyla Katıl", "Join by room code")}
              autoComplete="off"
              autoCapitalize="characters"
              spellCheck={false}
              className="min-w-0 flex-1 h-11 lg:h-9 rounded-lg border border-white/15 bg-[#0B0D12] px-3 font-mono text-base sm:text-sm uppercase tracking-[0.22em] text-[#E8E6E1] placeholder:font-sans placeholder:normal-case placeholder:tracking-normal placeholder:text-[#8A8F9A] focus:border-[#D9A441] focus:outline-none"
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
        </section>
      </div>

      {/* SAĞ SÜTUN: Sinefil Kimliği / Hızlı Kimlik Kartı + Açık Salonlar */}
      <div className="flex flex-col gap-3.5 min-w-0">
        {!identityPlayer || !identityPlayer.handleIsCustom ? (
          <QuickIdentityCard
            isEn={isEn}
            player={identityPlayer ?? null}
            onConfirmed={(updated) => {
              onIdentityUpdated?.(updated);
              onName(updated.handle);
            }}
          />
        ) : (
          <section className="rounded-2xl border border-white/10 bg-[#14171D] p-4 lg:p-5 flex flex-col gap-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-[#8A8F9A]">
                {t("Sinefil Kimliğin", "Your Handle")}
              </span>
              {identityPlayer && (
                <span className="font-mono text-[11px] text-[#6F7480]">{identityPlayer.publicCode}</span>
              )}
            </div>

            {editingHandle ? (
              <div className="flex flex-col gap-2">
                <div className="flex items-center gap-2">
                  <input
                    id="lobby-nick-input"
                    value={draftHandle}
                    onChange={(e) => setDraftHandle(e.target.value)}
                    maxLength={18}
                    autoComplete="off"
                    spellCheck={false}
                    placeholder={t("ASCII @handle (3-18)", "ASCII @handle (3-18)")}
                    className="min-w-0 flex-1 h-10 rounded-lg border border-[#D9A441] bg-[#0B0D12] px-3 font-mono text-base sm:text-sm text-[#E8E6E1] focus:outline-none"
                    data-testid="online-nick"
                  />
                  <button
                    type="button"
                    disabled={savingHandle || handleFeedback.kind === "bad"}
                    data-testid="online-nick-save"
                    onClick={async () => {
                      const clean = draftHandle.trim().replace(/^@+/, "");
                      if (!clean || clean === (identityPlayer?.handle ?? name)) {
                        setEditingHandle(false);
                        return;
                      }
                      setSavingHandle(true);
                      try {
                        const res = await setHandle(clean);
                        if (res.ok && res.player) {
                          onIdentityUpdated?.(res.player);
                          onName(res.player.handle);
                          setEditingHandle(false);
                        } else {
                          setHandleFeedback({
                            kind: "bad",
                            msg: res.code === "taken" ? t("Bu isim alınmış", "Already taken") : t("Değiştirilemedi", "Unavailable"),
                          });
                        }
                      } finally {
                        setSavingHandle(false);
                      }
                    }}
                    className="h-10 px-3 rounded-lg bg-[#D9A441] text-[#0B0D12] text-xs font-bold disabled:opacity-45 shrink-0"
                  >
                    {t("Kaydet", "Save")}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingHandle(false);
                      setDraftHandle(identityPlayer?.handle ?? name);
                    }}
                    className="h-10 px-2.5 rounded-lg border border-white/10 text-xs text-[#8A8F9A] shrink-0"
                  >
                    {t("İptal", "Cancel")}
                  </button>
                </div>
                {handleFeedback.msg && (
                  <p className={`text-xs inline-flex items-center gap-1 ${handleFeedback.kind === "ok" ? "text-emerald-400" : "text-rose-400"}`}>
                    {handleFeedback.kind === "ok" ? <Check className="w-3.5 h-3.5" /> : <AlertCircle className="w-3.5 h-3.5" />}
                    <span>{handleFeedback.msg}</span>
                  </p>
                )}
              </div>
            ) : (
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-base font-bold text-[#F1EEE7] truncate" data-testid="online-nick-display">
                  @{identityPlayer?.handle ?? name}
                </span>
                {identityPlayer && (
                  <button
                    type="button"
                    disabled={cooldownLeftMs > 0}
                    onClick={() => setEditingHandle(true)}
                    data-testid="online-nick-edit"
                    className="h-9 px-3 rounded-lg border border-white/15 bg-[#181B22] hover:border-white/30 disabled:opacity-45 text-xs font-medium text-[#E8E6E1] inline-flex items-center gap-1.5 shrink-0 transition"
                  >
                    <Edit3 className="w-3.5 h-3.5 text-[#D9A441]" />
                    <span>
                      {cooldownLeftMs > 0
                        ? t(`Kilitli (${cooldownDays}g)`, `Locked (${cooldownDays}d)`)
                        : t("Değiştir", "Edit")}
                    </span>
                  </button>
                )}
              </div>
            )}
          </section>
        )}

        {/* Açık Salonlar */}
        <section
          className="rounded-2xl border border-white/10 bg-[#14171D] p-4 lg:p-5 flex flex-col gap-3"
          aria-label={t("Açık Salonlar", "Open Rooms")}
          data-testid="open-rooms"
        >
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[#8A8F9A] inline-flex items-center gap-1.5">
              <Users className="w-3.5 h-3.5 text-[#D9A441]" />
              <span>{t("Açık Salonlar", "Open Rooms")}</span>
            </h3>
            {onlineAvailable && rooms.length > 0 && (
              <span className="text-xs font-mono tabular-nums text-[#8A8F9A]">{rooms.length}</span>
            )}
          </div>

          {!onlineAvailable ? (
            <div className="min-h-[64px] rounded-xl border border-white/10 bg-[#0B0D12]/50 px-3.5 py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5">
              <p className="text-xs sm:text-sm text-[#8A8F9A] leading-snug">
                {t(
                  "Online salona şu an ulaşılamıyor — botla hemen düello açabilirsin.",
                  "Online rooms are currently unreachable — jump straight into a bot duel."
                )}
              </p>
              {onPlayBot && (
                <Button
                  variant="secondary"
                  onClick={onPlayBot}
                  data-testid="online-play-bot"
                  className="shrink-0 whitespace-nowrap"
                >
                  {t("Botla Oyna", "Play vs Bot")}
                </Button>
              )}
            </div>
          ) : loadingRooms ? (
            <p className="min-h-[64px] rounded-xl border border-white/10 bg-[#0B0D12]/50 px-3.5 py-3 text-xs sm:text-sm text-[#8A8F9A] flex items-center" data-testid="rooms-loading">
              {t("Açık salonlar yükleniyor…", "Loading open rooms…")}
            </p>
          ) : rooms.length === 0 ? (
            <div className="min-h-[64px] rounded-xl border border-white/10 bg-[#0B0D12]/50 px-3.5 py-3 flex items-center justify-between gap-3">
              <p className="text-xs sm:text-sm text-[#8A8F9A]">
                {t("Şu an bekleyen açık salon yok", "No open rooms right now")}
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
              <div className="hidden sm:grid sm:grid-cols-[minmax(0,1.4fr)_1fr_1fr_72px_68px] gap-2 px-3.5 py-2 border-b border-white/[0.08] text-[11px] font-medium uppercase tracking-wider text-[#8A8F9A]">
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
                      className="w-full min-h-[44px] px-3.5 py-2 text-left hover:bg-white/[0.04] transition grid grid-cols-[minmax(0,1fr)_auto] sm:grid-cols-[minmax(0,1.4fr)_1fr_1fr_72px_68px] items-center gap-2 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#D9A441]"
                    >
                      <span className="min-w-0">
                        <span className="block truncate text-sm font-medium text-[#F1EEE7]">
                          {r.title ? `${r.title} · @${r.name}` : `@${r.name}`}
                        </span>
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

          <div className="hidden lg:flex items-center justify-between gap-2 pt-2 border-t border-white/[0.06] text-[11px] text-[#8A8F9A]">
            <span>{t("Oda süreleri: 12 sn · 30 sn · Süresiz", "Room clocks: 12 s · 30 s · Untimed")}</span>
            <span className="font-mono text-[#6F7480]">{t("Üyelik gerekmez", "No account")}</span>
          </div>
        </section>

        {onExit && (
          <div className="flex justify-end">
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
      </div>
    </div>
  );
}

interface Props {
  isEn: boolean;
  name: string;
  onName: (n: string) => void;
  onQuick: (mode: QuickQueueMode) => void;
  onCreate: (cfg: RoomSettings, isPublic: boolean, title?: string) => void;
  onJoin: (code: string) => void;
  onExit: () => void;
  onPlayBot?: () => void;
  desktopNav?: React.ReactNode;
  mobileBottomNav?: React.ReactNode;
  identityPlayer?: IdentityPlayer | null;
  onIdentityUpdated?: (player: IdentityPlayer) => void;
}

/** Doğrudan /room bağlantısı veya Online sekmesi açıldığında kullanılan görünüm. */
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
      {p.desktopNav}
      <main className="mx-auto flex flex-[1_0_auto] w-full max-w-[430px] lg:max-w-[1040px] flex-col lg:justify-center px-4 lg:px-8 pt-8 lg:pt-6 pb-28 lg:py-6">
        <h1 className="text-3xl lg:text-2xl font-serif font-bold text-[#F1EEE7] tracking-wide text-center lg:text-left pb-3">
          {p.isEn ? "Rooms & Salons" : "Odalar & Salonlar"}
        </h1>
        <div className="lg:hidden h-px bg-white/10 mx-6 mb-5" />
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
          onPlayBot={p.onPlayBot}
          onExit={p.desktopNav || p.mobileBottomNav ? undefined : p.onExit}
          identityPlayer={p.identityPlayer}
          onIdentityUpdated={p.onIdentityUpdated}
        />
      </main>
      <WebFooter compact className="w-full mt-auto shrink-0 max-lg:pb-20" />
      {p.mobileBottomNav}
    </div>
  );
}

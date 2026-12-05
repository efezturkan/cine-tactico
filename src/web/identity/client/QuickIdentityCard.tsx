"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { Check, RefreshCw, Sparkles, AlertCircle } from "lucide-react";
import { generateCuratedHandle, validateHandle } from "../shared/handle";
import type { IdentityPlayer } from "../shared/protocol";
import { checkHandle, ensureSession, setHandle } from "./identityClient";

interface QuickIdentityCardProps {
  isEn: boolean;
  player: IdentityPlayer | null;
  onConfirmed: (updated: IdentityPlayer) => void;
}

function rejectMessage(code: string | undefined, isEn: boolean): string {
  switch (code) {
    case "length":
      return isEn ? "Use 3–18 characters" : "3–18 karakter olmalı";
    case "chars":
      return isEn ? "ASCII only: A-Z, 0-9, _ and ." : "Yalnızca A-Z, 0-9, _ ve . kullan";
    case "dots":
      return isEn ? "No leading/trailing dot or .." : "Başta/sonda nokta veya .. yasak";
    case "reserved":
      return isEn ? "This name is reserved" : "Bu isim ayrılmış";
    case "profanity":
      return isEn ? "Choose another name" : "Başka bir isim seç";
    case "taken":
      return isEn ? "Already taken" : "Bu isim alınmış";
    case "cooldown":
      return isEn ? "Changed recently (7-day limit)" : "Yakın zamanda değiştirildi (7 gün kuralı)";
    default:
      return isEn ? "Unavailable" : "Kullanılamıyor";
  }
}

/**
 * İlk Online girişinde tek tıkla geçilebilen satır içi hızlı kimlik kartı.
 * Açılır engelleyici duvar değildir: oyuncu hazır küratörlü isimle devam edebilir,
 * yeni öneri isteyebilir veya anlık yeşil/kırmızı kontrolle kendi ASCII @handle'ını seçer.
 */
export function QuickIdentityCard({ isEn, player, onConfirmed }: QuickIdentityCardProps) {
  const initialSuggestion = useMemo(() => player?.handle ?? generateCuratedHandle(Math.random, 0), [player?.handle]);
  const [draft, setDraft] = useState(initialSuggestion);
  const [status, setStatus] = useState<{ state: "idle" | "checking" | "ok" | "bad"; msg?: string }>({
    state: "ok",
    msg: isEn ? "Ready to use" : "Kullanıma hazır",
  });
  const [saving, setSaving] = useState(false);
  // Kullanıcı yazdıkça artar: uçuştaki "Yeni Öneri" yanıtı, kullanıcının yazdığını ezmesin.
  const editSeq = useRef(0);

  useEffect(() => {
    if (player?.handle) setDraft(player.handle);
  }, [player?.handle]);

  useEffect(() => {
    const trimmed = draft.trim().replace(/^@+/, "");
    if (!trimmed || (player && trimmed === player.handle)) {
      setStatus({ state: "ok", msg: isEn ? "Ready to use" : "Kullanıma hazır" });
      return;
    }
    const local = validateHandle(trimmed);
    if (!local.ok) {
      setStatus({ state: "bad", msg: rejectMessage(local.code, isEn) });
      return;
    }
    setStatus({ state: "checking", msg: isEn ? "Checking..." : "Kontrol ediliyor..." });
    // Eski taslağın geç gelen yanıtı, yeni taslağın durumunu ezmesin (ör. sonradan yazılan geçersiz isim "Uygun" görünmesin).
    let stale = false;
    const t = setTimeout(() => {
      checkHandle(local.handle)
        .then((r) => {
          if (stale) return;
          if (r.available) {
            setStatus({ state: "ok", msg: isEn ? "Available" : "Uygun" });
          } else {
            setStatus({ state: "bad", msg: rejectMessage(r.code, isEn) });
          }
        })
        .catch(() => { if (!stale) setStatus({ state: "idle" }); });
    }, 220);
    return () => {
      stale = true;
      clearTimeout(t);
    };
  }, [draft, player, isEn]);

  const handleSuggest = async () => {
    const seq = editSeq.current;
    for (let i = 0; i < 6; i++) {
      const cand = generateCuratedHandle(Math.random, i > 2 ? 1 : 0);
      try {
        const res = await checkHandle(cand);
        if (editSeq.current !== seq) return;
        if (res.available) {
          setDraft(cand);
          return;
        }
      } catch {
        if (editSeq.current === seq) setDraft(cand);
        return;
      }
    }
  };

  const handleConfirm = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (saving || status.state === "bad") return;
    const clean = draft.trim().replace(/^@+/, "");
    setSaving(true);
    try {
      if (!player) {
        const sess = await ensureSession();
        if (clean && clean !== sess.player.handle) {
          const res = await setHandle(clean);
          if (res.ok && res.player) {
            onConfirmed(res.player);
            return;
          }
          setStatus({ state: "bad", msg: rejectMessage(res.code, isEn) });
          onConfirmed(sess.player);
          return;
        }
        const confirmCur = await setHandle(sess.player.handle);
        onConfirmed(confirmCur.ok && confirmCur.player ? confirmCur.player : sess.player);
        return;
      }
      const res = await setHandle(clean);
      if (res.ok && res.player) {
        onConfirmed(res.player);
      } else {
        setStatus({ state: "bad", msg: rejectMessage(res.code, isEn) });
      }
    } catch (err) {
      const code = err instanceof Error ? err.message : "";
      const down = code === "IDENTITY_UNAVAILABLE";
      setStatus({
        state: "bad",
        msg: code === "rate"
          ? isEn ? "Too many attempts from this network. Wait a few minutes and try again." : "Bu ağdan çok fazla deneme yapıldı. Birkaç dakika bekleyip tekrar dene."
          : down
          ? isEn ? "Handles are temporarily unavailable. Try again in a minute." : "Kullanıcı adı servisi geçici olarak kapalı. Bir dakika sonra tekrar dene."
          : isEn ? "Connection error" : "Bağlantı hatası",
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <section
      data-testid="quick-identity-card"
      className="rounded-2xl border border-[#D9A441]/35 bg-[#14171D] p-4 flex flex-col gap-3 text-left"
      aria-label={isEn ? "Quick player identity" : "Hızlı oyuncu kimliği"}
    >
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#D9A441]">
            <Sparkles className="w-3.5 h-3.5" />
            <span>{isEn ? "Your Cinephile Handle" : "Sinefil Adın Hazır"}</span>
          </p>
          <p className="text-xs text-[#8A8F9A] mt-0.5">
            {isEn
              ? "Keep this curated handle or pick a unique ASCII @handle (3–18 chars)."
              : "Önerilen isimle tek tıkla devam et ya da benzersiz ASCII @handle seç."}
          </p>
        </div>
        {player && <span className="font-mono text-[11px] text-[#6F7480] shrink-0">{player.publicCode}</span>}
      </div>

      <form onSubmit={handleConfirm} className="flex flex-col gap-2">
        <div className="flex items-center gap-2">
          <div className="relative flex-1 min-w-0">
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-mono text-[#8A8F9A]">@</span>
            <input
              value={draft}
              onChange={(e) => {
                editSeq.current += 1;
                setDraft(e.target.value);
              }}
              maxLength={18}
              autoComplete="off"
              spellCheck={false}
              data-testid="quick-identity-input"
              aria-label={isEn ? "Unique handle" : "Benzersiz kullanıcı adı"}
              className="w-full h-10 rounded-lg border border-white/15 bg-[#0B0D12] pl-7 pr-3 font-mono text-base sm:text-sm text-[#F1EEE7] focus:border-[#D9A441] focus:outline-none"
            />
          </div>
          <button
            type="button"
            onClick={handleSuggest}
            data-testid="quick-identity-suggest"
            title={isEn ? "New suggestion" : "Yeni öneri"}
            className="h-10 px-3 rounded-lg border border-white/15 bg-[#181B22] hover:border-white/30 text-xs font-medium text-[#E8E6E1] inline-flex items-center gap-1.5 shrink-0 transition"
          >
            <RefreshCw className="w-3.5 h-3.5 text-[#D9A441]" />
            <span>{isEn ? "Suggest" : "Yeni Öneri"}</span>
          </button>
        </div>

        <div className="flex items-center justify-between gap-2 pt-0.5">
          <span
            data-testid="quick-identity-status"
            className={`inline-flex items-center gap-1 text-xs ${
              status.state === "ok"
                ? "text-emerald-400"
                : status.state === "bad"
                ? "text-rose-400"
                : "text-[#8A8F9A]"
            }`}
          >
            {status.state === "ok" && <Check className="w-3.5 h-3.5" />}
            {status.state === "bad" && <AlertCircle className="w-3.5 h-3.5" />}
            <span>{status.msg}</span>
          </span>
          <button
            type="submit"
            disabled={saving || status.state === "bad" || status.state === "checking"}
            data-testid="quick-identity-continue"
            className="h-9 px-4 rounded-lg bg-[#D9A441] hover:bg-[#e4b04e] disabled:opacity-45 text-[#0B0D12] text-xs font-bold transition shrink-0"
          >
            {saving ? (isEn ? "Saving..." : "Kaydediliyor...") : isEn ? "Continue" : "Devam Et"}
          </button>
        </div>
      </form>
    </section>
  );
}

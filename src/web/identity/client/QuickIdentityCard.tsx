"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { Check, RefreshCw, AlertCircle } from "lucide-react";
import { generateCuratedHandle, validateHandle } from "../shared/handle";
import type { IdentityPlayer } from "../shared/protocol";
import { checkHandle, ensureSession, setHandle } from "./identityClient";
import { getOnlineDict } from "../../i18n/onlineDict";

interface QuickIdentityCardProps {
  isEn: boolean;
  player: IdentityPlayer | null;
  onConfirmed: (updated: IdentityPlayer) => void;
}

function rejectMessage(code: string | undefined, isEn: boolean): string {
  const t = getOnlineDict(isEn).identity;
  switch (code) {
    case "length": return t.rejectLength;
    case "chars": return t.rejectChars;
    case "dots": return t.rejectDots;
    case "reserved": return t.rejectReserved;
    case "profanity": return t.rejectProfanity;
    case "taken": return t.rejectTaken;
    case "cooldown": return t.rejectCooldown;
    default: return t.rejectDefault;
  }
}

/**
 * İlk Online girişinde tek tıkla geçilebilen satır içi hızlı kimlik kartı.
 * Açılır engelleyici duvar değildir: oyuncu hazır küratörlü isimle devam edebilir,
 * yeni öneri isteyebilir veya anlık yeşil/kırmızı kontrolle kendi ASCII @handle'ını seçer.
 */
export function QuickIdentityCard({ isEn, player, onConfirmed }: QuickIdentityCardProps) {
  const t = getOnlineDict(isEn).identity;
  const initialSuggestion = useMemo(() => player?.handle ?? generateCuratedHandle(Math.random, 0), [player?.handle]);
  const [draft, setDraft] = useState(initialSuggestion);
  const [status, setStatus] = useState<{ state: "idle" | "checking" | "ok" | "bad"; msg?: string }>({
    state: "ok",
    msg: t.readyToUse,
  });
  const [saving, setSaving] = useState(false);
  // Kullanıcı yazdıkça artar: uçuştaki "Yeni Öneri" yanıtı, kullanıcının yazdığını ezmesin.
  const editSeq = useRef(0);

  useEffect(() => {
    if (player?.handle) setDraft(player.handle);
  }, [player?.handle]);

  useEffect(() => {
    const dict = getOnlineDict(isEn).identity;
    const trimmed = draft.trim().replace(/^@+/, "");
    if (!trimmed || (player && trimmed === player.handle)) {
      setStatus({ state: "ok", msg: dict.readyToUse });
      return;
    }
    const local = validateHandle(trimmed);
    if (!local.ok) {
      setStatus({ state: "bad", msg: rejectMessage(local.code, isEn) });
      return;
    }
    setStatus({ state: "checking", msg: dict.checking });
    // Eski taslağın geç gelen yanıtı, yeni taslağın durumunu ezmesin (ör. sonradan yazılan geçersiz isim "Uygun" görünmesin).
    let stale = false;
    const timer = setTimeout(() => {
      checkHandle(local.handle)
        .then((r) => {
          if (stale) return;
          if (r.available) {
            setStatus({ state: "ok", msg: dict.available });
          } else {
            setStatus({ state: "bad", msg: rejectMessage(r.code, isEn) });
          }
        })
        .catch(() => { if (!stale) setStatus({ state: "idle" }); });
    }, 220);
    return () => {
      stale = true;
      clearTimeout(timer);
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
        msg: code === "rate" ? t.rateErr : down ? t.serviceDownErr : t.connectionErr,
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <section
      data-testid="quick-identity-card"
      className="rounded-2xl border border-white/10 bg-board p-4 flex flex-col gap-3 text-left"
      aria-label={t.cardAria}
    >
      <div className="flex items-start justify-between gap-2">
        <div>
          <h2 className="text-[19px] font-semibold tracking-[-0.01em] text-fg">{t.yourHandle}</h2>
          <p className="text-[13px] text-muted mt-0.5">{t.handleHint}</p>
        </div>
        {player && <span className="font-mono text-[11px] text-muted shrink-0">{player.publicCode}</span>}
      </div>

      <form onSubmit={handleConfirm} className="flex flex-col gap-2">
        <div className="flex items-center gap-2">
          <div className="relative flex-1 min-w-0">
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-mono text-muted">@</span>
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
              aria-label={t.uniqueHandleAria}
              className="w-full h-11 rounded-lg border border-white/15 bg-canvas pl-7 pr-3 font-mono text-base sm:text-sm text-fg focus:border-xo-x focus:outline-none"
            />
          </div>
          <button
            type="button"
            onClick={handleSuggest}
            data-testid="quick-identity-suggest"
            title={t.newSuggestion}
            className="h-11 px-3 rounded-lg border border-white/15 bg-cell hover:border-white/30 text-xs font-medium text-fg inline-flex items-center gap-1.5 shrink-0 transition"
          >
            <RefreshCw className="w-3.5 h-3.5 text-xo-x" />
            <span>{t.suggest}</span>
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
                : "text-muted"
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
            className="h-11 px-4 rounded-lg bg-xo-x hover:bg-xo-x disabled:opacity-45 text-canvas text-xs font-bold transition shrink-0"
          >
            {saving ? t.saving : t.continueBtn}
          </button>
        </div>
      </form>
    </section>
  );
}

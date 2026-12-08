"use client";

import React from "react";
import type { GateResult } from "./onlineGate";
import { getOnlineDict } from "../../i18n/onlineDict";

interface Props {
  gate: Exclude<GateResult, { kind: "ok" }>;
  isEn: boolean;
  termsUrl: string;
  privacyUrl: string;
  onAccept: () => void;
  onClose: () => void;
}

/** İlk çevrimiçi girişte kullanım koşulları ve topluluk kuralları; bakım ve zorunlu güncelleme bilgisi. */
export function OnlineEntryGate({ gate, isEn, termsUrl, privacyUrl, onAccept, onClose }: Props) {
  const t = getOnlineDict(isEn).entryGate;
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="online-gate-title"
      data-testid="online-entry-gate"
      className="fixed inset-0 z-[70] flex items-end sm:items-center justify-center bg-black/80 p-3"
    >
      <div className="w-full max-w-sm rounded-2xl border border-white/10 bg-board p-5 text-left text-fg">
        {gate.kind === "terms" && (
          <>
            <h2 id="online-gate-title" className="font-serif text-lg font-bold">{t.termsTitle}</h2>
            <p className="mt-2 text-[13px] leading-snug text-fg">{t.termsDesc}</p>
            <p className="mt-3 text-xs text-muted">
              <a href={termsUrl} data-testid="online-gate-terms-link" className="text-xo-x underline">{t.termsLink}</a>
              {" · "}
              <a href={privacyUrl} className="text-xo-x underline">{t.privacyLink}</a>
            </p>
            <div className="mt-4 grid grid-cols-2 gap-2">
              <button type="button" onClick={onClose} data-testid="online-gate-decline" className="min-h-[44px] rounded-lg border border-white/15 text-sm text-muted">
                {t.notNow}
              </button>
              <button type="button" onClick={onAccept} data-testid="online-gate-accept" className="min-h-[44px] rounded-lg bg-xo-x text-sm font-bold text-canvas">
                {t.acceptAndContinue}
              </button>
            </div>
          </>
        )}
        {gate.kind === "update" && (
          <>
            <h2 id="online-gate-title" className="font-serif text-lg font-bold">{t.updateTitle}</h2>
            <p className="mt-2 text-[13px] text-fg">{t.updateDesc}</p>
            <button type="button" onClick={onClose} className="mt-4 w-full min-h-[44px] rounded-lg bg-xo-x text-sm font-bold text-canvas">{t.ok}</button>
          </>
        )}
        {gate.kind === "maintenance" && (
          <>
            <h2 id="online-gate-title" className="font-serif text-lg font-bold">{t.maintenanceTitle}</h2>
            <p className="mt-2 text-[13px] text-fg">{gate.message || t.maintenanceFallback}</p>
            <button type="button" onClick={onClose} className="mt-4 w-full min-h-[44px] rounded-lg bg-xo-x text-sm font-bold text-canvas">{t.ok}</button>
          </>
        )}
      </div>
    </div>
  );
}

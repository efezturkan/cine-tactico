"use client";

import React, { useState } from "react";
import { online } from "./client";
import { getOnlineDict } from "../../i18n/onlineDict";

type Reason = "nickname" | "cheating" | "abuse" | "other";
const REASON_IDS: Reason[] = ["nickname", "cheating", "abuse", "other"];

/**
 * Maç sonu "Şikâyet et ve engelle" (Apple 1.2 / Google UGC). Rakip bu oyuncuyla bir daha eşleşmez.
 * Maç dışında kullanıcı üretimi içerik yok (sohbet yok); yalnızca takma ad ve oda adı.
 */
export function ReportOpponent({ matchId, isEn }: { matchId: string; isEn: boolean }) {
  const [step, setStep] = useState<"idle" | "choose" | "busy" | "done" | "error">("idle");
  const t = getOnlineDict(isEn).report;

  const send = async (reason: Reason) => {
    setStep("busy");
    try {
      await online.report(matchId, reason);
      setStep("done");
    } catch {
      setStep("error");
    }
  };

  if (step === "done") {
    return (
      <p data-testid="report-done" role="status" className="text-[11px] text-muted text-center py-1">
        {t.done}
      </p>
    );
  }

  if (step === "idle") {
    return (
      <button
        type="button"
        data-testid="report-open"
        onClick={() => setStep("choose")}
        className="text-[11px] text-muted underline underline-offset-2 hover:text-fg py-1 self-center"
      >
        {t.openBtn}
      </button>
    );
  }

  return (
    <div data-testid="report-choices" className="flex flex-col gap-1.5 bg-canvas border border-white/10 rounded-lg p-2">
      <p className="text-[11px] text-muted text-center">
        {step === "error" ? t.errorPrompt : t.choosePrompt}
      </p>
      <div className="grid grid-cols-2 gap-1.5">
        {REASON_IDS.map((rid) => (
          <button
            key={rid}
            type="button"
            disabled={step === "busy"}
            data-testid={`report-reason-${rid}`}
            onClick={() => send(rid)}
            className="text-[11px] font-semibold text-fg border border-white/15 rounded-lg py-2 px-2 hover:border-white/30 disabled:opacity-40"
          >
            {t.reasons[rid]}
          </button>
        ))}
      </div>
      <button
        type="button"
        onClick={() => setStep("idle")}
        className="text-[11px] text-muted underline underline-offset-2 self-center py-0.5"
      >
        {t.cancel}
      </button>
    </div>
  );
}

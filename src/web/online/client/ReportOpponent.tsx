"use client";

import React, { useState } from "react";
import { online } from "./client";

type Reason = "nickname" | "cheating" | "abuse" | "other";

const REASONS: { id: Reason; tr: string; en: string }[] = [
  { id: "nickname", tr: "Uygunsuz takma ad", en: "Inappropriate nickname" },
  { id: "cheating", tr: "Hile şüphesi", en: "Suspected cheating" },
  { id: "abuse", tr: "Kötü davranış", en: "Abusive behavior" },
  { id: "other", tr: "Diğer", en: "Other" },
];

/**
 * Maç sonu "Şikâyet et ve engelle" (Apple 1.2 / Google UGC). Rakip bu oyuncuyla bir daha eşleşmez.
 * Maç dışında kullanıcı üretimi içerik yok (sohbet yok); yalnızca takma ad ve oda adı.
 */
export function ReportOpponent({ matchId, isEn }: { matchId: string; isEn: boolean }) {
  const [step, setStep] = useState<"idle" | "choose" | "busy" | "done" | "error">("idle");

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
      <p data-testid="report-done" role="status" className="text-[11px] text-[#8A8F9A] text-center py-1">
        {isEn ? "Reported and blocked. You won't be matched again." : "Bildirildi ve engellendi. Bir daha eşleşmezsiniz."}
      </p>
    );
  }

  if (step === "idle") {
    return (
      <button
        type="button"
        data-testid="report-open"
        onClick={() => setStep("choose")}
        className="text-[11px] text-[#8A8F9A] underline underline-offset-2 hover:text-[#E8E6E1] py-1 self-center"
      >
        {isEn ? "Report and block opponent" : "Rakibi şikâyet et ve engelle"}
      </button>
    );
  }

  return (
    <div data-testid="report-choices" className="flex flex-col gap-1.5 bg-[#0F1115] border border-white/10 rounded-lg p-2">
      <p className="text-[11px] text-[#8A8F9A] text-center">
        {step === "error"
          ? (isEn ? "Could not send. Try again." : "Gönderilemedi. Tekrar dene.")
          : (isEn ? "What's the problem?" : "Sorun ne?")}
      </p>
      <div className="grid grid-cols-2 gap-1.5">
        {REASONS.map((r) => (
          <button
            key={r.id}
            type="button"
            disabled={step === "busy"}
            data-testid={`report-reason-${r.id}`}
            onClick={() => send(r.id)}
            className="text-[11px] font-semibold text-[#E8E6E1] border border-white/15 rounded-lg py-2 px-2 hover:border-white/30 disabled:opacity-40"
          >
            {isEn ? r.en : r.tr}
          </button>
        ))}
      </div>
      <button
        type="button"
        onClick={() => setStep("idle")}
        className="text-[11px] text-[#8A8F9A] underline underline-offset-2 self-center py-0.5"
      >
        {isEn ? "Cancel" : "Vazgeç"}
      </button>
    </div>
  );
}

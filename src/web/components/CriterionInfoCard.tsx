"use client";

import React, { useEffect, useRef } from "react";
import { X } from "lucide-react";
import type { Criterion } from "@/core";
import { useTranslation } from "@/i18n";
import { criterionInfo } from "../criterionInfo";

/** Kriter başlığına dokununca açılan küçük bilgi kartı (sözlük). ESC ve dış dokunuş kapatır. */
export function CriterionInfoCard({ crit, onClose }: { crit: Criterion; onClose: () => void }) {
  const { locale, tCriterion, tSubLabel } = useTranslation();
  const en = locale === "en";
  const info = criterionInfo(crit, tCriterion(crit.label), en ? "en" : "tr");
  const sub = tSubLabel(crit.subLabel);
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    closeRef.current?.focus();
  }, []);

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/60"
      onClick={onClose}
      data-testid="criterion-info-backdrop"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`${info.kind}: ${tCriterion(crit.label)}`}
        data-testid="criterion-info"
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-[340px] rounded-2xl bg-[#14171D] border border-white/10 p-5 shadow-2xl"
      >
        <button
          ref={closeRef}
          type="button"
          onClick={onClose}
          aria-label={en ? "Close" : "Kapat"}
          className="absolute top-2 right-2 w-10 h-10 rounded-lg flex items-center justify-center text-[#8A8F9A] hover:text-[#F1EEE7] hover:bg-white/5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#D9A441]"
        >
          <X className="w-4 h-4" />
        </button>
        <p className="text-[11px] font-semibold text-[#8A8F9A]">{info.kind}</p>
        <h2 className="mt-1 text-xl font-serif font-bold text-[#F1EEE7] text-balance pr-8">{tCriterion(crit.label)}</h2>
        {sub && <p className="mt-1 text-xs text-[#8A8F9A]">{sub}</p>}
        <p className="mt-3 text-sm text-[#E8E6E1]">{info.rule}</p>
        <p className="mt-2 text-xs text-[#8A8F9A]">{info.tip}</p>
      </div>
    </div>
  );
}

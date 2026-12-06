"use client";

import React from "react";
import type { GateResult } from "./onlineGate";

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
  const t = (tr: string, en: string) => (isEn ? en : tr);
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="online-gate-title"
      data-testid="online-entry-gate"
      className="fixed inset-0 z-[70] flex items-end sm:items-center justify-center bg-black/80 p-3"
    >
      <div className="w-full max-w-sm rounded-2xl border border-white/10 bg-[#14171D] p-5 text-left text-[#E8E6E1]">
        {gate.kind === "terms" && (
          <>
            <h2 id="online-gate-title" className="font-serif text-lg font-bold">
              {t("Çevrimiçi oynamadan önce", "Before you play online")}
            </h2>
            <ul className="mt-3 space-y-1.5 text-[13px] leading-snug text-[#C9C6BF] list-disc pl-4">
              <li>{t("Sohbet yok. Rakibin yalnızca takma adını ve oda adını görürsün.", "There is no chat. Opponents only see your nickname and room name.")}</li>
              <li>{t("Küfür, taciz, kişisel bilgi ve taklit yasaktır; maç sonunda rakibi şikâyet edip engelleyebilirsin.", "Abuse, harassment, personal data and impersonation are not allowed. You can report and block an opponent after a match.")}</li>
              <li>{t("Takma adın, maç sonuçların ve (verirsen) e-postan sunucuda saklanır. Sinefil Kartı > Hesabı Sil ile hepsini silebilirsin.", "Your nickname, match results and (if you add one) email are stored on our server. Delete everything from Cinephile Card > Delete account.")}</li>
              <li>{t("Çevrimdışı bot oyunu ağ olmadan çalışmaya devam eder.", "Offline bot play keeps working without a network.")}</li>
            </ul>
            <p className="mt-3 text-xs text-[#8A8F9A]">
              <a href={termsUrl} data-testid="online-gate-terms-link" className="text-[#D9A441] underline">{t("Kullanım Koşulları ve Topluluk Kuralları", "Terms of Use and Community Rules")}</a>
              {" · "}
              <a href={privacyUrl} className="text-[#D9A441] underline">{t("Gizlilik", "Privacy")}</a>
            </p>
            <div className="mt-4 grid grid-cols-2 gap-2">
              <button type="button" onClick={onClose} data-testid="online-gate-decline" className="min-h-[44px] rounded-lg border border-white/15 text-sm text-[#A5A8B0]">
                {t("Vazgeç", "Not now")}
              </button>
              <button type="button" onClick={onAccept} data-testid="online-gate-accept" className="min-h-[44px] rounded-lg bg-[#D9A441] text-sm font-bold text-[#0B0D12]">
                {t("Kabul et ve devam", "Accept and continue")}
              </button>
            </div>
          </>
        )}
        {gate.kind === "update" && (
          <>
            <h2 id="online-gate-title" className="font-serif text-lg font-bold">{t("Güncelleme gerekli", "Update required")}</h2>
            <p className="mt-2 text-[13px] text-[#C9C6BF]">{t("Çevrimiçi oynamak için uygulamanın son sürümü gerekir. Çevrimdışı oyun etkilenmez.", "Online play needs the latest version of the app. Offline play is not affected.")}</p>
            <button type="button" onClick={onClose} className="mt-4 w-full min-h-[44px] rounded-lg bg-[#D9A441] text-sm font-bold text-[#0B0D12]">{t("Tamam", "OK")}</button>
          </>
        )}
        {gate.kind === "maintenance" && (
          <>
            <h2 id="online-gate-title" className="font-serif text-lg font-bold">{t("Bakım", "Maintenance")}</h2>
            <p className="mt-2 text-[13px] text-[#C9C6BF]">{gate.message || t("Çevrimiçi oyun kısa süreliğine kapalı. Botla oynayabilirsin.", "Online play is briefly unavailable. You can still play against the bot.")}</p>
            <button type="button" onClick={onClose} className="mt-4 w-full min-h-[44px] rounded-lg bg-[#D9A441] text-sm font-bold text-[#0B0D12]">{t("Tamam", "OK")}</button>
          </>
        )}
      </div>
    </div>
  );
}

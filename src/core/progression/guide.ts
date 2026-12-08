import type { ProgressView } from "./view";

export interface GuideStep { id: string; done: boolean; tr: string; en: string }

/** Başlangıç rehberi: yalnız sunucunun verdiği görünümden türetilir; ayrı durum tutmaz. */
export function buildGuide(p: ProgressView): GuideStep[] {
  const ach = (id: string) => p.achievements.find((a) => a.id === id);
  const played = (ach("a_matches")?.step ?? 0) > 0 || (ach("a_matches")?.next?.value ?? 0) > 0 || p.placement.done > 0 || p.level.level > 1 || p.level.into > 0;
  const anyClaimed = p.quests.some((q) => q.claimed) || Boolean(p.weekly?.claimed);
  return [
    { id: "first", done: played, tr: "İlk online maçını oyna", en: "Play your first online match" },
    { id: "placement", done: p.placement.done >= p.placement.total, tr: `Seçme maçlarını bitir (${p.placement.total})`, en: `Finish your placement matches (${p.placement.total})` },
    { id: "quest", done: anyClaimed, tr: "Bir görev ödülü al", en: "Claim a quest reward" },
    { id: "cosmetic", done: p.owned.length > 0, tr: "İlk kozmetiğini edin", en: "Get your first cosmetic" },
    { id: "ach", done: p.achievements.some((a) => a.step > 0), tr: "İlk başarımını aç", en: "Unlock your first achievement" },
  ];
}
export const guideComplete = (steps: GuideStep[]) => steps.every((s) => s.done);

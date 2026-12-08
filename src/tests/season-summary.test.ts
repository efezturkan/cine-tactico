/* F8: sezon sonu özeti ve rütbe geçmişi. Yalnız yerleştirmesini bitirenler için, sunucuda, ham puan sızmadan. */
import { rollover, newProgress, toProgressView, seasonIdAt, TIERS } from "../core/progression";

let fail = 0;
const ok = (n: string, c: boolean) => { console.log(`  ${c ? "✓ PASS" : "✗ FAIL"}: ${n}`); if (!c) fail++; };
const T0 = Date.UTC(2026, 11, 8, 12, 0, 0);
const next = (() => { let t = T0; const s0 = seasonIdAt(T0); while (seasonIdAt(t) === s0) t += 86_400_000; return t; })();
const s0 = seasonIdAt(T0);

const placed = { ...rollover(newProgress(), "p", T0), mmr: 1330, mmrMatches: 5, peakTier: 4 };
const after = rollover(placed, "p", next);
ok("sezon değişince özet oluşur: biten sezon ve kademe", after.lastSeason?.seasonId === s0 && after.lastSeason?.tier === 4);
ok("geçmişe eklenir", JSON.stringify(after.history) === JSON.stringify([{ seasonId: s0, tier: 4 }]));
ok("hediye unvan kimliği özette", after.lastSeason?.gift === `title_s${s0}_t4` && after.owned.includes(`title_s${s0}_t4`));
ok("aynı sezonda tekrar rollover geçmişi çoğaltmaz", rollover(after, "p", next + 1000).history?.length === 1);

const unplaced = { ...rollover(newProgress(), "q", T0), mmr: 1500, mmrMatches: 1 };
const u2 = rollover(unplaced, "q", next);
ok("yerleştirmesini bitirmeyen için özet ve geçmiş yok", u2.lastSeason === undefined && (u2.history ?? []).length === 0);

const nextSeasonStart = (from: number) => { let x = from; const c = seasonIdAt(from); while (seasonIdAt(x) === c) x += 86_400_000; return x; };
let st = placed, t = T0;
for (let i = 0; i < 15; i++) { t = nextSeasonStart(t); st = { ...rollover(st, "p", t), mmrMatches: 5 }; }
ok("geçmiş en çok 12 sezon tutar", (st.history ?? []).length === 12);

const v = toProgressView(after);
ok("görünüm: kademe adı var, ham puan yok", v.lastSeason?.nameTr === TIERS[3].tr && !/mmr|1330/.test(JSON.stringify(v)));
ok("görünüm: geçmiş satırları", v.seasonHistory.length === 1 && v.seasonHistory[0].nameEn === TIERS[3].en);
ok("özetsiz oyuncu için null", toProgressView(newProgress()).lastSeason === null && toProgressView(newProgress()).seasonHistory.length === 0);
console.log(fail ? `\n${fail} kaldı` : "\nHEPSİ GEÇTİ"); if (fail) process.exit(1);

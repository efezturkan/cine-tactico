import {
  START_MMR, expectedScore, kFactor, ratingDelta, tierOf, visibleRank, matchBand, isWithinBand, seasonIdAt, softReset,
  levelFromXp, xpToReach, levelProgress, baseMatchReward, applyDiminishing, MAX_LEVEL,
  pickDailyQuests, pickWeeklyQuest, weekKeyOf, QUEST_BY_ID, DAILY_QUESTS, CATALOG,
  newProgress, rollover, applyMatch, claimQuest, buyItem, equipItem,
  type PlayerProgress, type MatchContext,
} from "../core/progression";

let passed = 0, failed = 0;
function assert(c: boolean, m: string) { if (c) { passed++; console.log(`  ✓ PASS: ${m}`); } else { failed++; console.error(`  ✗ FAIL: ${m}`); } }

const T0 = Date.UTC(2026, 11, 8, 12, 0, 0); // Salı, sezon 1
console.log("İLERLEME MOTORU");

// ── Elo ──
assert(Math.abs(expectedScore(1200, 1200) - 0.5) < 1e-9, "eşit puanda beklenen skor 0,5");
assert(expectedScore(1400, 1200) > 0.75 && expectedScore(1200, 1400) < 0.25, "güçlü rakip beklenen skoru yönlendirir");
assert(kFactor(0) === 40 && kFactor(9) === 40 && kFactor(10) === 24 && kFactor(29) === 24 && kFactor(30) === 16, "K 40/24/16 eşikleri");
assert(ratingDelta(1200, 1200, 1, 0) === 20 && ratingDelta(1200, 1200, 0, 0) === -20 && ratingDelta(1200, 1200, 0.5, 0) === 0, "eşit rakipte ±K/2, beraberlik 0");
assert(ratingDelta(1500, 1200, 1, 40) < ratingDelta(1200, 1500, 1, 40), "favoriyi yenmek az, sürprizle yenmek çok puan verir");
// toplam korunum (aynı K ile sıfır toplamlı)
{
  const a = ratingDelta(1300, 1250, 1, 40), b = ratingDelta(1250, 1300, 0, 40);
  assert(Math.abs(a + b) <= 1, "aynı K'de iki tarafın değişimi (yuvarlama payıyla) sıfır toplamlı");
}

// ── Rank ──
assert(tierOf(1099) === 1 && tierOf(1100) === 2 && tierOf(1200) === 3 && tierOf(1399) === 4 && tierOf(1400) === 5 && tierOf(1500) === 6, "kademe eşikleri");
assert(visibleRank(1200, 3, 2) === null, "yerleştirme bitmeden rank görünmez");
{
  const r = visibleRank(1200, 3, 3)!;
  assert(r.tier === 3 && r.division === 3 && r.progress === 0, "1200 Kademe 3 bölüm III başlar");
  const hi = visibleRank(1299, 3, 3)!;
  assert(hi.tier === 3 && hi.division === 1 && hi.progress > 0.9, "kademenin üst ucu bölüm I");
  const floor = visibleRank(1150, 4, 5)!;
  assert(floor.tier === 4 && floor.progress === 0, "kademe tabanı: gizli puan düşse de rozet düşmez");
  assert(!("mmr" in (r as object)), "görünen rankta ham puan alanı yok");
}

// ── Eşleşme bandı ──
assert(matchBand(0) === 100 && matchBand(5000) === 150 && matchBand(14_999) === 200, "bant ±100, 5 sn'de +50");
assert(isWithinBand(1200, 1290, 0) && !isWithinBand(1200, 1350, 0) && isWithinBand(1200, 1350, 10_000), "bant bekledikçe genişler");

// ── Sezon ──
assert(seasonIdAt(Date.UTC(2026, 11, 7)) === 1 && seasonIdAt(Date.UTC(2027, 0, 31)) === 1 && seasonIdAt(Date.UTC(2027, 1, 2)) === 2, "sezon 56 günde bir döner");
assert(softReset(1600) === 1500 && softReset(1200) === 1200 && softReset(1000) === 1050, "yumuşak sıfırlama %75 koruma");

// ── XP / seviye ──
assert(xpToReach(1) === 0 && levelFromXp(0) === 1 && levelFromXp(xpToReach(2)) === 2 && levelFromXp(xpToReach(2) - 1) === 1, "seviye sınırı");
assert(levelFromXp(10_000_000) === MAX_LEVEL, "seviye 50'de durur");
assert(xpToReach(10) > 800 && xpToReach(10) < 1300, "ilk 10 seviye yaklaşık ilk haftalık oyunda");
{
  const lp = levelProgress(xpToReach(5) + 10);
  assert(lp.level === 5 && lp.into === 10 && lp.ratio > 0 && lp.ratio < 1, "seviye ilerleme oranı");
}
assert(applyDiminishing({ xp: 40, makara: 10 }, 9).xp === 40 && applyDiminishing({ xp: 40, makara: 10 }, 10).xp === 10, "10. maçtan sonra %25");
assert(baseMatchReward("win", true).xp > baseMatchReward("loss", false).xp, "galibiyet ve günün ilki bonus verir");

// ── Görev ──
{
  const a = pickDailyQuests("p1", "2026-12-08"), b = pickDailyQuests("p1", "2026-12-08"), c = pickDailyQuests("p2", "2026-12-08");
  assert(a.length === 3 && JSON.stringify(a) === JSON.stringify(b), "günlük görevler deterministik, 3 adet");
  assert(new Set(a.map((q) => QUEST_BY_ID.get(q.id)!.kind)).size === 3, "aynı türden görev tekrarlanmaz");
  assert(c.length === 3 && new Set(c.map((q) => q.id)).size === 3, "başka oyuncuya da 3 farklı görev");
  assert(weekKeyOf(T0) === "2026-12-07" && weekKeyOf(Date.UTC(2026, 11, 13, 23, 59)) === "2026-12-07" && weekKeyOf(Date.UTC(2026, 11, 14)) === "2026-12-14", "hafta anahtarı Pazartesi");
  assert(pickWeeklyQuest("p1", "2026-12-07").id.startsWith("w_"), "haftalık görev");
}

// ── Maç uygulama ──
const ctx = (o: Partial<MatchContext> = {}): MatchContext => ({
  playerId: "pA", nowMs: T0, outcome: "win", oppMmr: 1200, ranked: true, validMoves: 5, reverse: false, room: false, ...o,
});
{
  const r = applyMatch(newProgress(), ctx());
  assert(r.state.mmr === 1220 && r.state.mmrMatches === 1, "ilk sıralı galibiyet K=40: +20");
  assert(r.summary.xp > 0 && r.summary.makara > 0 && r.state.makara === r.summary.makara + 25 * r.summary.levelsGained.length, "ödül (ve seviye bonusu) cüzdana yazılır");
  assert(!("mmr" in (r.summary as object)), "maç özetinde ham puan yok");
  assert(r.summary.rankAfter === null, "yerleştirme sürerken rank yok");
}
{
  // sıralı olmayan maç puan yazmaz ama XP/Makara verir
  const r = applyMatch(newProgress(), ctx({ ranked: false }));
  assert(r.state.mmr === START_MMR && r.state.mmrMatches === 0 && r.state.xp > 0, "bot/oda maçı puan yazmaz, XP verir");
  const few = applyMatch(newProgress(), ctx({ validMoves: 3 }));
  assert(few.state.mmr === START_MMR, "4'ten az geçerli hamle puan yazmaz");
  const none = applyMatch(newProgress(), ctx({ validMoves: 1 }));
  assert(none.state.xp === 0 && none.state.makara === 0, "2'den az hamlede ödül yok (terk çiftliği)");
}
{
  // yerleştirme 3 maç, sonra rank görünür
  let s = newProgress();
  for (let i = 0; i < 3; i++) s = applyMatch(s, ctx({ nowMs: T0 + i * 1000 })).state;
  const r = applyMatch(s, ctx({ nowMs: T0 + 5000 }));
  assert(r.summary.rankBefore !== null && r.summary.rankAfter !== null, "yerleştirme sonrası maç özeti rank önce/sonra içerir");
  assert(visibleRank(s.mmr, s.peakTier, s.mmrMatches) !== null, "3 sıralı maç sonrası rank görünür");
}
{
  // günlük Makara tavanı ve azalan getiri
  let s = newProgress(); let total = 0;
  for (let i = 0; i < 60; i++) { const r = applyMatch(s, ctx({ ranked: false, nowMs: T0 + i * 1000 })); s = r.state; total += r.summary.makara; }
  assert(s.dayMakara <= 120 && total <= 120, "maçlardan günlük Makara tavanı 120");
  const before = s.xp;
  const r2 = applyMatch(s, ctx({ ranked: false, nowMs: T0 + 90_000 }));
  assert(r2.summary.xp <= Math.round(baseMatchReward("win", false).xp * 0.25), "tavandan sonra XP %25");
  assert(r2.state.xp > before, "XP tamamen durmaz");
  // ertesi gün sıfırlanır
  const nd = applyMatch(r2.state, ctx({ ranked: false, nowMs: T0 + 86_400_000 }));
  assert(nd.state.dayMatches === 1 && nd.state.day !== r2.state.day, "ertesi gün sayaçlar sıfırlanır");
}

// ── Görev alma: tek kullanım ──
{
  let s = rollover(newProgress(), "pA", T0);
  const q = s.quests[0]; const def = QUEST_BY_ID.get(q.id)!;
  const early = claimQuest(s, "pA", q.id, T0);
  assert(!early.ok && early.code === "not_done", "tamamlanmamış görev alınamaz");
  // görevi tamamla
  for (let i = 0; i < 10 && (s.quests.find((x) => x.id === q.id)!.progress < def.target); i++) {
    s = applyMatch(s, ctx({ nowMs: T0 + i * 1000, reverse: true, room: true })).state;
  }
  const first = claimQuest(s, "pA", q.id, T0 + 20_000);
  assert(first.ok === true, "tamamlanan görev alınır");
  if (first.ok) {
    const again = claimQuest(first.state, "pA", q.id, T0 + 21_000);
    assert(!again.ok && again.code === "claimed", "aynı görev ikinci kez alınamaz");
    assert(first.state.makara === s.makara + def.makara, "ödül tam bir kez eklenir");
  }
  const bad = claimQuest(s, "pA", "d_olmayan", T0);
  assert(!bad.ok && bad.code === "not_found", "bilinmeyen görev reddedilir");
}

// ── Dükkân ──
{
  const base: PlayerProgress = { ...newProgress(), xp: xpToReach(10), makara: 500 };
  const it = CATALOG.find((i) => i.id === "frame_film")!;
  const ok = buyItem(base, it.id);
  assert(ok.ok && ok.state.makara === 500 - it.price + ok.achievements.reduce((n, u) => n + u.makara, 0) && ok.state.owned.includes(it.id), "satın alma Makara düşer (yalnız başarım ödülü eklenir), öğe eklenir");
  if (ok.ok) {
    assert(!buyItem(ok.state, it.id).ok && (buyItem(ok.state, it.id) as any).code === "owned", "aynı öğe iki kez alınamaz");
    assert(equipItem(ok.state, it.id, "frame")?.equipped.frame === it.id, "sahip olunan öğe takılır");
    assert(equipItem(ok.state, it.id, "title") === null, "yanlış yuvaya takılamaz");
  }
  assert((buyItem({ ...base, makara: 10 }, it.id) as any).code === "funds", "yetersiz Makara reddedilir");
  assert((buyItem({ ...base, xp: 0 }, "frame_gold") as any).code === "level", "seviye şartı");
  assert((buyItem(base, "yok") as any).code === "unknown_item", "bilinmeyen öğe");
  assert(equipItem(base, "frame_film", "frame") === null, "sahip olunmayan öğe takılamaz");
  assert(CATALOG.every((i) => (i.earned ? i.price === 0 : i.price > 0)), "satılan öğe bedava/negatif fiyatlı değil; kazanılan öğe fiyatsız");
}

// ── Adversarial TDD: LEVEL_GIFTS çift-sahiplik iadesi & w_room3 solo online ──
{
  // LEVEL_GIFTS[5] = "seal_clap" (fiyat 120): oyuncu bunu marketten aldıysa Sv.5'te 120 Makara iade almalı
  const sealPrice = CATALOG.find((i) => i.id === "seal_clap")!.price;
  const preLvl5: PlayerProgress = {
    ...rollover(newProgress(), "pGift", T0),
    xp: xpToReach(5) - 5,
    makara: 100,
    owned: ["seal_clap"],
  };
  const lvlUp = applyMatch(preLvl5, ctx({ playerId: "pGift", ranked: false, nowMs: T0 + 1000 }));
  assert(
    lvlUp.summary.levelsGained.includes(5) &&
      lvlUp.state.makara === 100 + lvlUp.summary.makara + 25 + sealPrice,
    `LEVEL_GIFTS önceden sahip olunan öge için %100 Makara iadesi (${sealPrice}) verir`
  );

  // w_room3: solo hızlı eşleşme (room: false) haftalık görevi ilerletir
  const baseWeekly: PlayerProgress = {
    ...rollover(newProgress(), "pSoloW", T0),
    weekly: { id: "w_room3", progress: 0, claimed: false },
  };
  const afterSoloQuick = applyMatch(baseWeekly, ctx({ playerId: "pSoloW", ranked: true, room: false, nowMs: T0 + 2000 }));
  assert(afterSoloQuick.state.weekly?.progress === 1, "w_room3 hızlı eşleşmede (room: false) ilerler");
}

// ── Sezon geçişi ──
{
  let s: PlayerProgress = { ...rollover(newProgress(), "pA", T0), mmr: 1420, mmrMatches: 8, peakTier: 5 };
  const nextSeason = rollover(s, "pA", Date.UTC(2027, 1, 3));
  assert(nextSeason.seasonId === 2 && nextSeason.mmr === softReset(1420) && nextSeason.owned.includes("title_s1_t5"), "sezon sonu: yumuşak sıfırlama + unvan");
  assert(equipItem({ ...nextSeason }, "title_s1_t5", "title")?.equipped.title === "title_s1_t5", "sezon unvanı takılabilir");
}

// ── Simülasyon: 400 oyuncu, gizli gerçek beceri; puan sıralaması gerçek beceriyle uyuşmalı ──
{
  let seed = 12345; const rnd = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
  const N = 400;
  const skill = Array.from({ length: N }, () => 1200 + (rnd() + rnd() + rnd() - 1.5) * 400);
  const st: PlayerProgress[] = Array.from({ length: N }, () => newProgress());
  let t = T0;
  for (let round = 0; round < 60; round++) {
    const idx = Array.from({ length: N }, (_, i) => i).sort(() => rnd() - 0.5);
    for (let k = 0; k + 1 < N; k += 2) {
      const a = idx[k], b = idx[k + 1];
      // basit eşleşme: puan bandı dışındaysa atla
      if (!isWithinBand(st[a].mmr, st[b].mmr, 15_000)) continue;
      const pa = 1 / (1 + Math.pow(10, (skill[b] - skill[a]) / 400));
      const aWins = rnd() < pa;
      t += 1000;
      const ra = applyMatch(st[a], { playerId: `p${a}`, nowMs: t, outcome: aWins ? "win" : "loss", oppMmr: st[b].mmr, ranked: true, validMoves: 6, reverse: false, room: false });
      const rb = applyMatch(st[b], { playerId: `p${b}`, nowMs: t, outcome: aWins ? "loss" : "win", oppMmr: st[a].mmr, ranked: true, validMoves: 6, reverse: false, room: false });
      st[a] = ra.state; st[b] = rb.state;
    }
  }
  const mean = (xs: number[]) => xs.reduce((p, c) => p + c, 0) / xs.length;
  const ms = mean(skill), mm = mean(st.map((x) => x.mmr));
  let cov = 0, vs = 0, vm = 0;
  for (let i = 0; i < N; i++) { cov += (skill[i] - ms) * (st[i].mmr - mm); vs += (skill[i] - ms) ** 2; vm += (st[i].mmr - mm) ** 2; }
  const corr = cov / Math.sqrt(vs * vm);
  assert(corr > 0.85, `simülasyon: gizli puan gerçek beceriyle güçlü ilişkili (r=${corr.toFixed(3)})`);
  assert(Math.abs(mm - START_MMR) < 15, `simülasyon: ortalama puan korunur (${mm.toFixed(1)})`);
  assert(st.every((x) => x.mmr >= 0 && Number.isFinite(x.mmr)), "simülasyon: puanlar sonlu ve negatif değil");
}

console.log(`\n${passed} geçti, ${failed} kaldı`);
if (failed > 0) process.exit(1);

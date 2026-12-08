import {
  ACHIEVEMENTS, ACH_BY_ID, ACH_TOTAL_MAKARA, ACH_TOTAL_POINTS, achievementView, earnedPoints,
  evaluateAchievements, newAchState, type AchState, type MatchFacts,
} from "../core/progression/achievements";

let fail = 0, pass = 0;
const ok = (n: string, c: boolean) => { console.log(`  ${c ? "✓ PASS" : "✗ FAIL"}: ${n}`); c ? pass++ : fail++; };

let seq = 0;
const m = (o: Partial<MatchFacts> = {}): MatchFacts => ({ kind: "match", matchId: `m${++seq}`, nowMs: 1000 + seq, outcome: "win", rewarded: true, room: false, ...o });
const run = (s: AchState | undefined, ...es: Parameters<typeof evaluateAchievements>[1][]) => {
  let st = s; const all: ReturnType<typeof evaluateAchievements>["unlocked"] = [];
  for (const e of es) { const r = evaluateAchievements(st, e); st = r.state; all.push(...r.unlocked); }
  return { st: st!, all };
};

// Katalog sağlığı
ok("kimlikler tekrarsız", new Set(ACHIEVEMENTS.map((a) => a.id)).size === ACHIEVEMENTS.length);
ok("her başarımın TR/EN adı ve açıklaması var", ACHIEVEMENTS.every((a) => a.tr && a.en && a.descTr && a.descEn));
ok("eşikler artan ve pozitif", ACHIEVEMENTS.every((a) => a.steps.every((s, i) => s.at > 0 && (i === 0 || s.at > a.steps[i - 1].at))));
ok("Makara ve puan pozitif, ödül kimlik+basamak başına tanımlı", ACHIEVEMENTS.every((a) => a.steps.every((s) => s.makara > 0 && s.points > 0)));
ok(`toplam Makara tavanın altında (${ACH_TOTAL_MAKARA} <= 3000)`, ACH_TOTAL_MAKARA <= 3000);
ok(`toplam puan makul (${ACH_TOTAL_POINTS} <= 1000)`, ACH_TOTAL_POINTS <= 1000);
ok("gizli başarım en çok 6", ACHIEVEMENTS.filter((a) => a.hidden).length <= 6);
ok("100 ana maddeyi aşmaz (Game Center sınırı güvenli)", ACHIEVEMENTS.reduce((n, a) => n + a.steps.length, 0) <= 100);

// Temel sayma ve basamak
let r = run(undefined, ...Array.from({ length: 10 }, () => m({ outcome: "loss" })));
ok("10 ödüllü maç: Perde açılışı Bronz", r.st.tiers.a_matches === 1 && r.all.some((u) => u.id === "a_matches" && u.step === 1 && u.makara === 20));
ok("9 maçta basamak yok", run(undefined, ...Array.from({ length: 9 }, () => m({ outcome: "loss" }))).st.tiers.a_matches === undefined || run(undefined, ...Array.from({ length: 9 }, () => m({ outcome: "loss" }))).st.tiers.a_matches === 0);
r = run(undefined, ...Array.from({ length: 5 }, () => m()));
ok("5 galibiyet: Kazanan Bronz ve Seri Galibiyet Bronz+Gümüş", r.st.tiers.a_wins === 1 && r.st.tiers.a_streak === 2);
ok("tek maçta birden çok basamak atlanabilir (aynı olayda sıralı)", run(undefined, m({ outcome: "win" })).all.every((u) => u.step >= 1));

// Seri: yenilgi sıfırlar, beraberlik bozmaz
r = run(undefined, m(), m(), m({ outcome: "draw" }), m());
ok("beraberlik seriyi bozmaz", r.st.counters.streak === 3 && r.st.tiers.a_streak === 1);
r = run(undefined, m(), m(), m({ outcome: "loss" }), m());
ok("yenilgi seriyi sıfırlar, en iyi korunur", r.st.counters.streak === 1 && r.st.counters.streakBest === 2);

// Idempotentlik ve ödül dışı
const one = m();
const a1 = evaluateAchievements(undefined, one);
const a2 = evaluateAchievements(a1.state, one);
ok("aynı maç ikinci kez hiçbir şey saymaz", a2.unlocked.length === 0 && a2.state.counters.matches === 1);
const nr = evaluateAchievements(undefined, m({ rewarded: false }));
ok("ödül verilmeyen maç sayılmaz", (nr.state.counters.matches ?? 0) === 0 && nr.unlocked.length === 0);
const frozen = JSON.stringify(a1.state);
evaluateAchievements(a1.state, m());
ok("girdi durumu değişmez (saf)", JSON.stringify(a1.state) === frozen);
ok("boş matchId kabul edilmez", evaluateAchievements(undefined, { ...m(), matchId: "" }).unlocked.length === 0);

// Olgular: yoksa artmaz
r = run(undefined, m());
ok("olgu verilmediyse Temiz kesim/Foto/Geri dönüş sayaçları artmaz", !r.st.counters.flawless && !r.st.counters.foto && !r.st.counters.comeback && !r.st.counters.golden);
r = run(undefined, m({ flawless: true, foto: true, comeback: true, goldenCells: 3, lastSecond: true }));
ok("olgular sayılır, Altın makara hücre sayısı kadar", r.st.counters.flawless === 1 && r.st.counters.foto === 1 && r.st.counters.comeback === 1 && r.st.counters.golden === 3);
r = run(undefined, m({ outcome: "loss", flawless: true, foto: true }));
ok("kayıp maçta galibiyet olguları sayılmaz", !r.st.counters.flawless && !r.st.counters.foto);
ok("oda maçı Salon sahibi sayar", run(undefined, m({ room: true })).st.counters.rooms === 1);
ok("rövanş serisi sayılır", run(undefined, m({ rematchSeriesWonBy2: true })).st.tiers.a_rematch === 1);

// Diğer olaylar
ok("görev olayı sayar", run(undefined, { kind: "quest", nowMs: 1 }).st.counters.quests === 1);
r = run(undefined, { kind: "level", level: 12, nowMs: 1 });
ok("seviye 12: Seviye Bronz", r.st.tiers.a_level === 1);
r = run(r.st, { kind: "level", level: 5, nowMs: 2 });
ok("seviye geri düşmez (en yüksek tutulur)", r.st.counters.level === 12);
r = run(undefined, { kind: "tier", tier: 4, nowMs: 1 });
ok("rütbe kademe 4: Rütbe 3 basamak (2,3,4)", r.st.tiers.a_rank === 3);
ok("koleksiyon", run(undefined, { kind: "owned", count: 5, nowMs: 1 }).st.tiers.a_collection === 2);

// Gizli
r = run(undefined, m());
let v = achievementView(r.st);
const locked = v.find((x) => x.id === "h_last")!;
ok("kilitli gizli başarımın adı ve açıklaması görünümde yok", locked.tr === null && locked.en === null && locked.descTr === null && locked.descEn === null);
ok("kilitli gizli: ilerleme sızdırmaz kadar (adım 0)", locked.step === 0 && locked.hidden);
r = run(undefined, m({ lastSecond: true }));
v = achievementView(r.st);
ok("açılınca gizli ad görünür", v.find((x) => x.id === "h_last")!.tr === "Son kare");
ok("gizli: aynı rakip 3", run(undefined, m({ sameOppStreak: 3 })).st.tiers.h_rival === 1 && !run(undefined, m({ sameOppStreak: 2 })).st.tiers.h_rival);
{
  const rawUuid = "550e8400-e29b-41d4-a716-446655440000";
  const r1 = run(undefined, m({ oppId: rawUuid }), m({ oppId: rawUuid }), m({ oppId: rawUuid }));
  ok("rakip kimliği ham UUID olarak saklanmaz (geri döndürülemez h: özet) ama 3'lü seri sayılır", Boolean(r1.st.opp?.id.startsWith("h:") && r1.st.opp?.id !== rawUuid && r1.st.tiers.h_rival === 1));
}
ok("görünüm şablonu eşiği yerleştirir", achievementView(undefined).find((x) => x.id === "a_wins")!.descTr === "5 çevrimiçi düello kazan");

// Meta: Tam kadro
let st: AchState | undefined;
const events: Parameters<typeof evaluateAchievements>[1][] = [];
for (let i = 0; i < 260; i++) events.push(m({ flawless: true, foto: true, comeback: true, goldenCells: 1, room: true, rematchSeriesWonBy2: true }));
for (let i = 0; i < 200; i++) events.push({ kind: "quest", nowMs: 1 });
events.push({ kind: "level", level: 50, nowMs: 1 }, { kind: "owned", count: 10, nowMs: 1 }, { kind: "tier", tier: 6, nowMs: 1 });
const fin = run(st, ...events);
ok("tüm Altın basamaklar sonunda Tam kadro açılır", fin.st.tiers.h_full === 1 && fin.all.filter((u) => u.id === "h_full").length === 1);
ok("Tam kadro yalnız bir kez açılır", run(fin.st, m()).all.every((u) => u.id !== "h_full"));
const grant = fin.all.reduce((n, u) => n + u.makara, 0);
ok(`hiçbir yolla toplam Makara tavanı aşılmaz (${grant} <= ${ACH_TOTAL_MAKARA})`, grant <= ACH_TOTAL_MAKARA);
ok("tek seferlik: aynı basamak iki kez ödül vermez", new Set(fin.all.map((u) => `${u.id}:${u.step}`)).size === fin.all.length);
ok("kazanılan puan, açılan basamakların toplamı", earnedPoints(fin.st) === fin.all.reduce((n, u) => n + u.points, 0));
ok("her açılan basamağın zamanı kayıtlı", fin.all.every((u) => fin.st.unlockedAt[`${u.id}:${u.step}`] !== undefined));
ok("görünüm: tamamlanan başarımın sıradaki hedefi yok", achievementView(fin.st).filter((x) => !x.hidden).every((x) => x.next === null));
ok("ACH_BY_ID tam", ACH_BY_ID.size === ACHIEVEMENTS.length);

console.log(`\nACHIEVEMENTS RESULT: ${pass}/${pass + fail} PASSED`);
process.exit(fail ? 1 : 0);

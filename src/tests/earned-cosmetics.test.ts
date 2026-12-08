/* F7: kazanılan unvanlar yalnız Altın basamakla gelir, satın alınamaz, avantaj vermez. */
import { CATALOG, ITEM_BY_ID, ACH_ITEM_REWARDS, ACH_BY_ID, buyItem, equipItem, newProgress, rollover, awardAchievements, toProgressView, xpToReach } from "../core/progression";

let fail = 0;
const ok = (n: string, c: boolean) => { console.log(`  ${c ? "✓ PASS" : "✗ FAIL"}: ${n}`); if (!c) fail++; };
const NOW = Date.UTC(2026, 11, 8, 12, 0, 0);

const earned = CATALOG.filter((i) => i.earned);
ok("kazanılan kalemler var ve yalnız unvan", earned.length === 3 && earned.every((i) => i.slot === "title" && i.price === 0));
ok("her ödül gerçek bir başarım basamağına ve kalemine bağlı", Object.entries(ACH_ITEM_REWARDS).every(([k, item]) => { const [id, step] = k.split(":"); const d = ACH_BY_ID.get(id); return d && Number(step) === d.steps.length && ITEM_BY_ID.get(item)?.earned === true; }));
ok("ödüller yalnız Altın (son) basamaktan gelir ve gizli başarımdan gelmez", Object.keys(ACH_ITEM_REWARDS).every((k) => !ACH_BY_ID.get(k.split(":")[0])!.hidden));
ok("kazanılan kalemlerin hepsi bir ödüle bağlı (ulaşılamaz kalem yok)", earned.every((i) => Object.values(ACH_ITEM_REWARDS).includes(i.id)));

const rich = { ...rollover(newProgress(), "p", NOW), makara: 99999, xp: xpToReach(50) };
const b = buyItem(rich, "title_flawless", NOW);
ok("para ve seviye ne olursa olsun satın alınamaz", !b.ok && b.code === "earned");
ok("tek başına takılamaz (sahip değil)", equipItem(rich, "title_flawless", "title") === null);

// a_flawless 3. basamak: 20 temiz galibiyet
const near = { ...rich, makara: 0, ach: { counters: { flawless: 19 }, tiers: { a_flawless: 2 }, unlockedAt: {}, lastMatchId: "" } };
const r = awardAchievements(near, [{ kind: "match", matchId: "z1", nowMs: NOW, outcome: "win", rewarded: true, room: false, flawless: true }]);
ok("Altın basamak açılınca unvan sahipliğe girer", r.unlocked.some((u) => u.id === "a_flawless" && u.step === 3) && r.state.owned.includes("title_flawless"));
ok("sonra takılabilir", equipItem(r.state, "title_flawless", "title")?.equipped.title === "title_flawless");
ok("ikinci kez ödül vermez (aynı maç)", awardAchievements(r.state, [{ kind: "match", matchId: "z1", nowMs: NOW, outcome: "win", rewarded: true, room: false, flawless: true }]).state.owned.filter((x) => x === "title_flawless").length === 1);
ok("görünümde earned bayrağı", toProgressView(r.state).shop.filter((s) => s.earned).length === 3);
ok("kazanılan kalem koleksiyon sayacını artırır", (r.state.ach?.counters.owned ?? 0) === r.state.owned.length);
console.log(fail ? `\n${fail} kaldı` : "\nHEPSİ GEÇTİ"); if (fail) process.exit(1);

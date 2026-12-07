import { levelUpMoment } from "../core/progression/levelUp";
import { LEVEL_UP_MAKARA } from "../core/progression/rewards";

let fail = 0;
const ok = (c: boolean, m: string) => { console.log(`  ${c ? "✓ PASS" : "✗ FAIL"}: ${m}`); if (!c) fail++; };
const shop = [
  { id: "a", minLevel: 3, tr: "A", en: "A" },
  { id: "b", minLevel: 6, tr: "B", en: "B" },
  { id: "c", minLevel: 10, tr: "C", en: "C" },
];

ok(levelUpMoment(null, 5, shop) === null, "ilk açılışta kutlama yok");
ok(levelUpMoment(4, 4, shop) === null, "aynı seviye: yok");
ok(levelUpMoment(5, 4, shop) === null, "seviye düştü: yok");
ok(levelUpMoment(NaN, 4, shop) === null, "bozuk kayıt: yok");
const one = levelUpMoment(2, 3, shop)!;
ok(one.to === 3 && one.from === 2 && one.makara === LEVEL_UP_MAKARA, "tek seviye: Makara bir kez");
ok(one.unlocked.length === 1 && one.unlocked[0].id === "a", "yeni seviyede açılan kalem");
const many = levelUpMoment(2, 7, shop)!;
ok(many.makara === 5 * LEVEL_UP_MAKARA, "çok seviye: Makara toplanır");
ok(many.unlocked.map((u) => u.id).join() === "a,b", "aralıktaki kalemlerin hepsi, üstündekiler yok");
ok(levelUpMoment(3, 4, shop)!.unlocked.length === 0, "önceden açık kalem tekrar söylenmez");
console.log(fail ? `${fail} kaldı` : "hepsi geçti");
process.exit(fail ? 1 : 0);

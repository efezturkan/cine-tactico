/* Kilometre taşı deposu: sessiz tohumlama, tek seferlik duyuru, ek değerler (seviye/koleksiyon). */
const mem = new Map<string, string>();
const events: string[] = [];
(globalThis as unknown as { window: unknown }).window = {
  localStorage: { getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => { mem.set(k, v); } },
  dispatchEvent: (e: { type: string }) => { events.push(e.type); return true; },
};
(globalThis as unknown as { CustomEvent: unknown }).CustomEvent = class { constructor(public type: string, public init?: unknown) {} };
(globalThis as unknown as { Event: unknown }).Event = class { constructor(public type: string) {} };

import { reconcileMilestones, readMilestoneExtra, writeMilestoneExtra, announceMilestones } from "../utils/milestoneStore";

let pass = 0, fail = 0;
const ok = (c: boolean, n: string) => { if (c) { pass++; console.log(`  ✓ PASS: ${n}`); } else { fail++; console.log(`  ✗ FAIL: ${n}`); } };

const base = { matches: 12, wins: 3, streak: 0, combo: 0 };
const a = reconcileMilestones(base);
ok(a.fresh.length === 0, "ilk açılışta eski başarılar sessiz işlenir");
const b = reconcileMilestones({ ...base, matches: 50 });
ok(b.fresh.includes("matches_50") && b.fresh.length === 1, "yeni eşik tek kez duyurulur");
ok(reconcileMilestones({ ...base, matches: 50 }).fresh.length === 0, "aynı eşik tekrar duyurulmaz");
const c = reconcileMilestones({ ...base, matches: 50 }, false);
ok(c.states.some((s) => s.id === "matches_50" && s.done), "announce=false yalnız okur, durumu verir");
reconcileMilestones({ ...base, matches: 100 }, false);
ok(reconcileMilestones({ ...base, matches: 100 }).fresh.includes("matches_100"), "announce=false duyuru tüketmez");

ok(Object.keys(readMilestoneExtra()).every((k) => readMilestoneExtra()[k as "level"] === undefined), "ek değer yokken boş");
writeMilestoneExtra(11, 4);
const ex = readMilestoneExtra();
ok(ex.level === 11 && ex.owned === 4, "ek değer yazılır ve okunur");
ok(events.includes("crosscut:milestones-extra"), "ek değer yazılınca olay yayılır");
mem.set("crosscut.milestones.extra.v1", "bozuk{");
ok(readMilestoneExtra().level === undefined, "bozuk kayıt sessizce yok sayılır");

const before = events.length;
announceMilestones([]);
ok(events.length === before, "boş duyuru olay üretmez");
announceMilestones(["wins_1"]);
ok(events[events.length - 1] === "crosscut:milestones", "duyuru olayı yayılır");

console.log(`\nMILESTONE STORE RESULT: ${pass}/${pass + fail} PASSED`);
process.exit(fail ? 1 : 0);

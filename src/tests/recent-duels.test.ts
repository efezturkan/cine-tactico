import { pushRecent } from "../features/profile/recent";
import { recordOnlineResult, onOnlineResult } from "../web/online/client/onlineRecord";

let passed = 0, failed = 0;
function assert(c: boolean, m: string) { if (c) { passed++; console.log(`  ✓ PASS: ${m}`); } else { failed++; console.error(`  ✗ FAIL: ${m}`); } }

const store = new Map<string, string>();
(globalThis as unknown as { localStorage: Storage }).localStorage = {
  getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => { store.set(k, v); },
  removeItem: (k: string) => { store.delete(k); }, clear: () => store.clear(), key: () => null, length: 0,
} as Storage;

console.log("SON 5 DÜELLO: ONLINE SONUÇLAR DA YAZILIR");
assert(JSON.stringify(pushRecent(undefined, "W")) === '["W"]', "boş listeye ilk sonuç eklenir");
assert(JSON.stringify(pushRecent(["W", "L", "W", "W", "L"], "D")) === '["L","W","W","L","D"]', "6. sonuç en eskiyi atar (en çok 5)");

const seen: string[] = [];
const off = onOnlineResult((o) => seen.push(o));
recordOnlineResult("a".repeat(16), "WIN");
recordOnlineResult("a".repeat(16), "WIN");
recordOnlineResult("b".repeat(16), "LOSS");
recordOnlineResult("c".repeat(16), "DRAW");
assert(seen.join("") === "WLD", "aynı maç iki kez sayılmaz; WIN→W, LOSS→L, DRAW→D sırayla bildirilir");
off();
recordOnlineResult("d".repeat(16), "WIN");
assert(seen.length === 3, "abonelik iptalinden sonra bildirim gelmez");

console.log(`\n${passed} geçti, ${failed} kaldı`);
if (failed > 0) process.exit(1);

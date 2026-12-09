import { evaluatePreflight } from "../../scripts/release-preflight.mjs";

let passed = 0, failed = 0;
function assert(c: boolean, m: string) { if (c) { passed++; console.log(`  ✓ PASS: ${m}`); } else { failed++; console.error(`  ✗ FAIL: ${m}`); } }

const ok = { branch: "main", head: "abc123", originMain: "abc123", dirty: false, busyProcesses: [] as string[], defaultTarget: "ios-offline" };
console.log("YAYIN ÖN KONTROLÜ (release-preflight)");
assert(evaluatePreflight(ok).length === 0, "temiz, main, origin/main ile aynı: sorun yok");
assert(evaluatePreflight({ ...ok, branch: "feat/x" }).some((p: string) => /main/.test(p)), "main dışı dal reddedilir");
assert(evaluatePreflight({ ...ok, originMain: "def456" }).some((p: string) => /origin\/main/.test(p)), "HEAD origin/main'den farklıysa reddedilir (eski build faciası)");
assert(evaluatePreflight({ ...ok, dirty: true }).some((p: string) => /commit/i.test(p)), "commit'lenmemiş değişiklik reddedilir");
assert(evaluatePreflight({ ...ok, busyProcesses: ["xcodebuild"] }).some((p: string) => /paralel/i.test(p)), "çalışan xcodebuild/next dev varsa paralel yayın reddedilir");
assert(evaluatePreflight({ ...ok, defaultTarget: "ios-online" }).some((p: string) => /ios-offline/.test(p)), "depodaki varsayılan hedef ios-offline değilse reddedilir");
assert(evaluatePreflight({ ...ok, branch: "feat/x", dirty: true, originMain: "z" }).length === 3, "birden çok sorun birlikte raporlanır");

console.log(`\n${passed} geçti, ${failed} kaldı`);
if (failed > 0) process.exit(1);

import fs from "node:fs";
import path from "node:path";
import { evaluateAudit } from "../../scripts/audit-gate.mjs";

let passed = 0, failed = 0;
function assert(cond: boolean, msg: string) {
  if (cond) { passed++; console.log(`  ✓ PASS: ${msg}`); } else { failed++; console.error(`  ✗ FAIL: ${msg}`); }
}
console.log("BAĞIMLILIK GÜVENLİK KAPISI: YENİ YÜKSEK/KRİTİK AÇIK YAKALANIR");

const adv = (source: number, severity: string) => ({ source, name: "pkg", title: `t${source}`, severity });
const report = (via: unknown[]) => ({ auditReportVersion: 2, vulnerabilities: { pkg: { name: "pkg", severity: "high", via } } });

assert(evaluateAudit({ auditReportVersion: 2, vulnerabilities: {} }, []).ok === true, "açık yoksa geçer");
assert(evaluateAudit(report([adv(1, "high")]), []).ok === false, "kabul edilmemiş yüksek açık kapıyı kırar");
assert(evaluateAudit(report([adv(1, "critical")]), []).ok === false, "kabul edilmemiş kritik açık kapıyı kırar");
assert(evaluateAudit(report([adv(1, "high")]), [1]).ok === true, "baz listedeki yüksek açık kabul edilir");
assert(evaluateAudit(report([adv(1, "high")]), [1]).accepted.length === 1, "kabul edilenler ayrıca raporlanır");
assert(evaluateAudit(report([adv(1, "high"), adv(2, "critical")]), [1]).newFindings.length === 1, "baz listede olmayan YENİ açık ayrıca bulunur");
assert(evaluateAudit(report([adv(1, "moderate"), adv(3, "low")]), []).ok === true, "orta ve düşük açıklar kapıyı kırmaz");
assert(evaluateAudit(report(["next", adv(1, "high")]), [1]).ok === true, "via içindeki paket adı (metin) yok sayılır");
assert(evaluateAudit(report([adv(1, "high"), adv(1, "high")]), []).newFindings.length === 1, "aynı açık iki kez sayılmaz");
assert(evaluateAudit(report([adv(11, "high")]), [1]).ok === false, "baz liste tam kimlikle eşleşir (1, 11'i kabul etmez)");

// Düşmanca girdi: denetim çalışamadıysa sessizce geçmez
assert(evaluateAudit({ error: { code: "ENOTFOUND", summary: "ağ yok" } }, []).ok === false, "npm audit hata döndürdüyse kapı kapanır");
assert(evaluateAudit(null, []).ok === false, "boş çıktı kapıyı kapatır");
assert(evaluateAudit("bozuk", []).ok === false, "metin çıktı kapıyı kapatır");
assert(evaluateAudit({}, []).ok === false, "vulnerabilities alanı yoksa kapıyı kapatır");

// Baz dosya: biçim ve gerekçe zorunlu
const base = JSON.parse(fs.readFileSync(path.join(process.cwd(), "scripts/audit-baseline.json"), "utf8"));
assert(Array.isArray(base.ids) && base.ids.every((n: unknown) => Number.isInteger(n)), "baz dosyada yalnızca tam sayı advisory kimlikleri var");
assert(typeof base.reason === "string" && base.reason.length > 30, "baz dosyada yazılı gerekçe var");
assert(/^\d{4}-\d{2}-\d{2}$/.test(base.reviewed), "baz dosyada inceleme tarihi var");

console.log(`\nAUDIT GATE RESULT: ${passed}/${passed + failed} PASSED`);
if (failed > 0) process.exit(1);

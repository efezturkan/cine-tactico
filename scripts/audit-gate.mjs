// Bağımlılık güvenlik kapısı: `npm audit --omit=dev --json` çıktısını değerlendirir.
// Yüksek/kritik her advisory, scripts/audit-baseline.json içinde tam kimlikle (GHSA kaynak no) kabul edilmemişse kapıyı kırar.
// Denetim çalışamazsa (ağ yok, bozuk çıktı) kapı sessizce geçmez, kapanır.
import { execSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const BLOCKING = new Set(["high", "critical"]);

/** @param {unknown} report npm audit --json çıktısı (ayrıştırılmış) @param {number[]} acceptedIds */
export function evaluateAudit(report, acceptedIds) {
  if (!report || typeof report !== "object" || report.error || typeof report.vulnerabilities !== "object" || report.vulnerabilities === null) {
    return { ok: false, reason: "npm audit çalışmadı ya da çıktısı okunamadı", newFindings: [], accepted: [] };
  }
  const accepted = new Set(acceptedIds);
  const seen = new Map();
  for (const vuln of Object.values(report.vulnerabilities)) {
    for (const via of vuln?.via ?? []) {
      if (via && typeof via === "object" && BLOCKING.has(via.severity) && Number.isInteger(via.source)) seen.set(via.source, via);
    }
  }
  const newFindings = [];
  const acc = [];
  for (const [id, via] of seen) (accepted.has(id) ? acc : newFindings).push({ id, name: via.name, severity: via.severity, title: via.title });
  return { ok: newFindings.length === 0, reason: newFindings.length ? "kabul edilmemiş yüksek/kritik açık var" : "", newFindings, accepted: acc };
}

/** Gate için: npm audit'i çalıştırır, baz dosyayla karşılaştırır. */
export function runAuditGate(root = process.cwd()) {
  const base = JSON.parse(fs.readFileSync(path.join(root, "scripts", "audit-baseline.json"), "utf8"));
  let out = "";
  try {
    out = execSync("npm audit --omit=dev --json", { cwd: root, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"], maxBuffer: 64 * 1024 * 1024 });
  } catch (e) {
    out = typeof e?.stdout === "string" ? e.stdout : ""; // npm audit açık varken 1 ile çıkar; çıktı yine geçerli JSON
  }
  let report = null;
  try { report = JSON.parse(out); } catch { /* evaluateAudit kapıyı kapatır */ }
  return evaluateAudit(report, base.ids);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const r = runAuditGate();
  for (const a of r.accepted) console.log(`  kabul (baz): ${a.severity} ${a.name} #${a.id}`);
  for (const f of r.newFindings) console.error(`  ✗ YENİ ${f.severity} ${f.name} #${f.id}: ${f.title}`);
  if (!r.ok) { console.error(`  ✗ ${r.reason}`); process.exit(1); }
  console.log(`  ✓ yeni yüksek/kritik açık yok (${r.accepted.length} kabul edilmiş)`);
}

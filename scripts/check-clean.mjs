#!/usr/bin/env node
/**
 * Temiz depo kontrolü: depoda yalnızca sahibinin (Efe Öztürkan) izi bulunur.
 *
 * Denetler:
 *   1. Takip edilen dosyaların içeriği (yapay zekâ araç/sağlayıcı adı ve "AI üretti" işaretleri)
 *   2. Takip edilen yollar (araç yapılandırma klasörleri: .cursor/, .claude/, AGENTS.md ...)
 *   3. Commit mesajları ve yazar/işleyici kimlikleri (Co-Authored-By satırı, yabancı yazar)
 *
 * Kullanım:
 *   node scripts/check-clean.mjs                 tüm takip edilen dosyalar + HEAD geçmişi
 *   node scripts/check-clean.mjs --staged        yalnızca hazırlanan (staged) dosyalar
 *   node scripts/check-clean.mjs --msg <dosya>   tek bir commit mesajı dosyası (commit-msg kancası)
 *   node scripts/check-clean.mjs --range A..B    yalnızca bu aralıktaki commit'ler (CI)
 *
 * Çıkış kodu 1: iz bulundu. Veri dosyaları (film ve oyuncu adları) taramaya girmez.
 */
import { execFileSync } from "node:child_process";
import fs from "node:fs";

const argv = process.argv.slice(2);
const flag = (n) => argv.includes(n);
const val = (n) => (argv.includes(n) ? argv[argv.indexOf(n) + 1] : null);

// Sağlayıcı ve araç adları (tam kelime). "cursor" CSS özelliği olduğu için yalnızca yol olarak denetlenir.
const NAMES = /\b(claude|anthropic|openai|chatgpt|gemini|copilot|antigravity|codex|windsurf|codeium)\b/i;
const MARKERS = /co-authored-by:|generated (with|by) (an? )?(ai|claude|chatgpt|gemini|copilot)|ai[- ]generated|\bllm\b|\bchatbot\b/i;
const BAD_PATHS = /^(AGENTS\.md|CLAUDE\.md|GEMINI\.md|\.cursor\/|\.claude\/|\.agents\/|\.gemini\/|\.windsurf\/|\.github\/copilot)/;
const ALLOWED_AUTHORS = /^(Efe Öztürkan|efe öztürkan|efezturkan|dependabot\[bot\]|GitHub)$/i; // efezturkan: sahibin GitHub kullanıcı adı (PR birleştirme commit'i bu adla yazılır)

// Gerçek film ve kişi adları (ör. "Claude Rains", "Gemini Man") ve bağımlılık kilidi taranmaz
const SKIP_FILES = /^(vercel\.json$|src\/data\/|src\/content\/|package-lock\.json$|\.gitignore$|scripts\/check-clean\.mjs$|\.githooks\/|.*\.(png|jpe?g|webp|gif|ico|mp4|mov|woff2?|ttf|pdf|xcarchive)$)/i;
const MAX_BYTES = 1_000_000;
const MAX_LINE = 2000; // base64 ve minify satırları

const git = (args, opts = {}) => execFileSync("git", args, { encoding: "utf8", maxBuffer: 256 * 1024 * 1024, ...opts });

let hits = 0;
function report(where, why, text) {
  hits++;
  console.error(`  ✗ ${where}: ${why}${text ? `  →  ${text.trim().slice(0, 120)}` : ""}`);
}

function scanText(where, text) {
  const lines = text.split("\n");
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (line.length > MAX_LINE) continue;
    if (NAMES.test(line)) report(`${where}:${i + 1}`, "yapay zekâ araç/sağlayıcı adı", line);
    else if (MARKERS.test(line)) report(`${where}:${i + 1}`, "yapay zekâ işareti", line);
  }
}

// --- commit mesajı kancası ---
if (val("--msg")) {
  const msg = fs.readFileSync(val("--msg"), "utf8").replace(/^#.*$/gm, "");
  const before = hits;
  scanText("commit mesajı", msg);
  if (hits > before) {
    console.error("\nCommit reddedildi: mesajda yapay zekâ izi var. İmza ve sahiplik yalnızca sahibine aittir.");
    process.exit(1);
  }
  process.exit(0);
}

console.log("TEMİZ DEPO KONTROLÜ: yalnızca sahibin izi");

// --- dosyalar ---
let files;
if (flag("--staged")) {
  files = git(["diff", "--cached", "--name-only", "--diff-filter=ACMR"]).split("\n").filter(Boolean);
} else {
  files = git(["ls-files"]).split("\n").filter(Boolean);
}
for (const f of files) {
  if (BAD_PATHS.test(f)) report(f, "araç yapılandırma yolu takip ediliyor");
}
for (const f of files) {
  if (BAD_PATHS.test(f) || SKIP_FILES.test(f)) continue;
  let text;
  try {
    if (flag("--staged")) {
      text = git(["show", `:${f}`]);
    } else {
      if (!fs.existsSync(f) || fs.statSync(f).size > MAX_BYTES) continue;
      text = fs.readFileSync(f, "utf8");
    }
  } catch {
    continue;
  }
  if (text.includes("\u0000")) continue;
  scanText(f, text);
}

// --- commit geçmişi ---
if (!flag("--staged")) {
  const range = val("--range") || "HEAD";
  let log = "";
  try {
    log = git(["log", range, "--format=%H%x1f%an%x1f%ae%x1f%cn%x1f%ce%x1f%B%x1e"]);
  } catch {
    console.warn("  ⚠ commit geçmişi okunamadı, atlandı");
  }
  for (const rec of log.split("\x1e").map((r) => r.trim()).filter(Boolean)) {
    const [hash, an, ae, cn, ce, body] = rec.split("\x1f");
    const short = hash.slice(0, 7);
    for (const [who, mail] of [[an, ae], [cn, ce]]) {
      if (!ALLOWED_AUTHORS.test(who)) report(`commit ${short}`, `yazar/işleyici sahibi değil: ${who} <${mail}>`);
      if (NAMES.test(`${who} ${mail}`)) report(`commit ${short}`, "yazar kimliğinde yapay zekâ adı", `${who} <${mail}>`);
    }
    scanText(`commit ${short}`, body || "");
  }
}

if (hits > 0) {
  console.error(`\n❌ ${hits} iz bulundu.`);
  process.exit(1);
}
console.log(`  ✓ temiz (${files.length} dosya${flag("--staged") ? ", staged" : ", HEAD geçmişi dahil"})`);

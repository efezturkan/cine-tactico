#!/usr/bin/env node
/**
 * Crosscut v1.0.1 — Deterministic Asset Pack & Anti-Slop Auditor (sloplint + HIG)
 *
 * Herhangi bir dış ajan (Ajan, Cursor, Antigravity) tek komutla çalıştırabilir:
 *   node docs/updates/v1.0.1/asset-pack/audit-asset-pack.mjs
 */

import fs from "fs";
import path from "path";
import { execFileSync } from "child_process";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
let pass = 0;
let fail = 0;

function check(label, ok, detail = "") {
  if (ok) {
    pass++;
    console.log(`  ✓ PASS: ${label}${detail ? ` (${detail})` : ""}`);
  } else {
    fail++;
    console.error(`  ✗ FAIL: ${label}${detail ? ` (${detail})` : ""}`);
  }
}

function sipsMeta(filePath) {
  const out = execFileSync("sips", ["-g", "pixelWidth", "-g", "pixelHeight", "-g", "hasAlpha", filePath], {
    encoding: "utf8",
  });
  const w = Number(/pixelWidth:\s*(\d+)/.exec(out)?.[1] || 0);
  const h = Number(/pixelHeight:\s*(\d+)/.exec(out)?.[1] || 0);
  const hasAlpha = /hasAlpha:\s*yes/i.test(out);
  return { w, h, hasAlpha };
}

console.log("=== CROSSCUT v1.0.1 ASSET PACK & ANTI-SLOP AUDIT ===");

// 1. Brand PNG Dimensions & Apple HIG Alpha Compliance
const pngSpecs = [
  ["brand/icon-option-1-3A-remastered-1024.png", 1024, 1024, false],
  ["brand/icon-option-2-editorial-cut-1024.png", 1024, 1024, false],
  ["brand/icon-option-3-3B-tactile-1024.png", 1024, 1024, false],
  ["brand/icon-editorial-dark-1024.png", 1024, 1024, true], // iOS 18 Dark MUST have transparent alpha
  ["brand/icon-editorial-tinted-1024.png", 1024, 1024, false],
  ["brand/icon-3A-tinted-1024.png", 1024, 1024, false],
  ["brand/favicon-32.png", 32, 32, false],
  ["brand/splash-2732x2732.png", 2732, 2732, false],
  ["brand/og-image-1200x630.png", 1200, 630, false],
];

for (const [rel, ew, eh, eAlpha] of pngSpecs) {
  const full = path.join(__dirname, rel);
  const exists = fs.existsSync(full);
  if (!exists) {
    check(`${rel} exists`, false, "missing");
    continue;
  }
  const m = sipsMeta(full);
  check(`${rel}`, m.w === ew && m.h === eh && m.hasAlpha === eAlpha, `${m.w}x${m.h}, alpha=${m.hasAlpha}`);
}

// 2. Xcode iOS 18 AppIcon-Contents.json validity
const contentsPath = path.join(__dirname, "brand/AppIcon-Contents.json");
const contents = JSON.parse(fs.readFileSync(contentsPath, "utf8"));
const appearances = contents.images.map((i) => i.appearances?.[0]?.value || "default");
check("AppIcon-Contents.json has default + dark + tinted", appearances.includes("default") && appearances.includes("dark") && appearances.includes("tinted"), appearances.join(", "));

// 3. Anti-Slop SVG Lint (Zero 4-point AI sparkles, zero SaaS indigo/cyan gradients, valid viewBox)
const svgDir = path.join(__dirname, "icons-svg");
const svgFiles = fs.readdirSync(svgDir).filter((f) => f.endsWith(".svg"));
check("SVG icon inventory complete (>=12)", svgFiles.length >= 12, `${svgFiles.length} SVGs`);
let slopHits = [];
for (const f of svgFiles) {
  const txt = fs.readFileSync(path.join(svgDir, f), "utf8");
  if (/✦|sparkle|#6366f1|#8b5cf6/i.test(txt)) slopHits.push(f);
  if (!txt.includes("viewBox=")) slopHits.push(`${f}:no-viewBox`);
}
check("Anti-slop SVG lint (zero AI sparkles / SaaS indigo / missing viewBox)", slopHits.length === 0, slopHits.join(", ") || "clean");

// 4. All 12 Kodak 2383 35mm WebP Avatars & Bundle Budget (<165 KB total, each <20 KB)
const REQUIRED_AVATARS = [
  "avatar_director", "avatar_actor", "avatar_lens", "avatar_scifi",
  "avatar_noir", "avatar_popcorn", "avatar_camera", "avatar_oscar",
  "avatar_ticket", "avatar_3dglasses", "avatar_totem", "avatar_vhs",
];
let totalBytes = 0;
let missingAv = [];
let oversizedAv = [];
for (const id of REQUIRED_AVATARS) {
  const p = path.join(__dirname, "avatars-35mm", `${id}.webp`);
  if (!fs.existsSync(p)) {
    missingAv.push(id);
  } else {
    const sz = fs.statSync(p).size;
    totalBytes += sz;
    if (sz > 20 * 1024) oversizedAv.push(`${id}:${(sz / 1024).toFixed(1)}KB`);
  }
}
check("All 12 avatars-35mm WebP files present", missingAv.length === 0, `${REQUIRED_AVATARS.length - missingAv.length}/12`);
check("Avatar bundle budget (<165 KB total, <20 KB each)", totalBytes < 165 * 1024 && oversizedAv.length === 0, `${(totalBytes / 1024).toFixed(1)} KB total`);

// 5. Proof Boards & CinemaIcons.tsx Present
const proofs = ["01-aso-brand-and-viral-card.jpg", "02-unified-icons-and-35mm-portraits.jpg", "03-whole-machine-screen-harmony.jpg", "04-ios18-icons-and-gameplay-continuity.jpg"];
check("All 4 visual proof boards present", proofs.every((p) => fs.existsSync(path.join(__dirname, "proofs", p))), "4/4");
check("CinemaIcons.tsx generated & free of sparkles", fs.existsSync(path.join(__dirname, "CinemaIcons.tsx")) && !/✦|brandSplice/i.test(fs.readFileSync(path.join(__dirname, "CinemaIcons.tsx"), "utf8")));

console.log(`\nAUDIT SUMMARY: ${pass} PASSED, ${fail} FAILED`);
process.exit(fail > 0 ? 1 : 0);

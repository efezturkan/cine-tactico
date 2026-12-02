#!/usr/bin/env node
/**
 * Crosscut v1.0.1 — App Icon Exporter
 *
 * Seçilen finalist ikonu (1A, 1B, 3A veya 3B) tek komutla hem iOS Xcode AppIcon
 * kataloğuna hem web/PWA public/ ikonlarına 24-bit RGB (hasAlpha: no) olarak uygular.
 *
 * Kullanım:
 *   node docs/updates/v1.0.1/app-icon/apply-icon.mjs 1A
 *   node docs/updates/v1.0.1/app-icon/apply-icon.mjs 1B
 *   node docs/updates/v1.0.1/app-icon/apply-icon.mjs 3A
 *   node docs/updates/v1.0.1/app-icon/apply-icon.mjs 3B
 */

import fs from "fs";
import path from "path";
import { execFileSync } from "child_process";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "../../../..");

const MAP = {
  "1A": "1A-clapper-viewfinder-x.png",
  "1B": "1B-clapper-snap-x.png",
  "3A": "3A-clapper-grid-flat.png",
  "3B": "3B-clapper-grid-tactile.png",
};

const choice = (process.argv[2] || "").toUpperCase();
if (!MAP[choice]) {
  console.error("Kullanım: node docs/updates/v1.0.1/app-icon/apply-icon.mjs <1A|1B|3A|3B>");
  process.exit(1);
}

const masterPath = path.join(__dirname, "masters-1024", MAP[choice]);
if (!fs.existsSync(masterPath)) {
  console.error(`Master dosya bulunamadı: ${masterPath}`);
  process.exit(1);
}

const TARGETS = [
  { size: 1024, dest: path.join(ROOT, "ios/App/App/Assets.xcassets/AppIcon.appiconset/AppIcon-512@2x.png") },
  { size: 1024, dest: path.join(ROOT, "public/icon-1024.png") },
  { size: 512,  dest: path.join(ROOT, "public/icon-512.png") },
  { size: 192,  dest: path.join(ROOT, "public/icon-192.png") },
  { size: 180,  dest: path.join(ROOT, "public/apple-touch-icon.png") },
];

for (const t of TARGETS) {
  const tmpOut = `${t.dest}.tmp.png`;
  execFileSync(
    "ffmpeg",
    ["-loglevel", "error", "-y", "-i", masterPath, "-vf", `scale=${t.size}:${t.size}:flags=lanczos`, "-pix_fmt", "rgb24", tmpOut],
    { stdio: "inherit" }
  );
  fs.renameSync(tmpOut, t.dest);

  const info = execFileSync("sips", ["-g", "pixelWidth", "-g", "pixelHeight", "-g", "hasAlpha", t.dest], {
    encoding: "utf8",
  });
  const hasAlpha = /hasAlpha:\s*yes/i.test(info);
  if (hasAlpha) {
    throw new Error(`Beklenmeyen alfa kanalı: ${t.dest}`);
  }
  console.log(`✓ ${path.relative(ROOT, t.dest)} (${t.size}×${t.size}, hasAlpha: no)`);
}

console.log(`\nTamamlandı: ${choice} (${MAP[choice]}) tüm iOS ve web ikon hedeflerine uygulandı.`);

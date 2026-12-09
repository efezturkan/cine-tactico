#!/usr/bin/env node
// Brand system orchestrator: one command builds every brand raster and vector from
// assets/brand/brand-tokens.json and the locked mark geometry.
//   npm run assets:brand-system            all stages
//   npm run assets:brand-system -- --only=vector|platforms|social
//   npm run assets:social                  alias for --only=social
// Stages: vector (scripts/build-brand-assets.mjs: marks, lockups, icons, web/PWA, Android, press kit),
//         platforms (scripts/brand-platforms.mjs: OG, platform matrix, Play/iOS cards, press-kit WebP),
//         growth (scripts/brand-growth.mjs: hook-3x3, craft-log, ritual-1v1 organic social formats, TR+EN),
//         social (scripts/build-social-kit.mjs: posts, stories, highlights from real screenshots).
import { execFileSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const STAGES = { vector: "build-brand-assets.mjs", platforms: "brand-platforms.mjs", growth: "brand-growth.mjs", social: "build-social-kit.mjs" };
const only = process.argv.find((a) => a.startsWith("--only="))?.split("=")[1];
if (only && !STAGES[only]) {
  console.error(`unknown stage "${only}" (vector | platforms | growth | social)`);
  process.exit(2);
}
for (const [name, file] of Object.entries(STAGES)) {
  if (only && only !== name) continue;
  console.log(`\n== brand-system: ${name} ==`);
  execFileSync("node", [path.join(ROOT, "scripts", file)], { cwd: ROOT, stdio: "inherit" });
}

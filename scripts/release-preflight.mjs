#!/usr/bin/env node
// Yayın ön kontrolü: arşive/yüklemeye geçmeden önce çalıştırılır; sorun varsa çıkış kodu 1.
// Amaç: paketlenen kodun origin/main'in tam kendisi olması, paralel oturum/derleme olmaması.
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

export function evaluatePreflight(s) {
  const problems = [];
  if (s.branch !== "main") problems.push(`dal main olmalı (şu an: ${s.branch})`);
  if (s.head !== s.originMain) problems.push(`HEAD (${String(s.head).slice(0, 7)}) origin/main (${String(s.originMain).slice(0, 7)}) ile aynı değil: önce push/merge`);
  if (s.dirty) problems.push("commit'lenmemiş değişiklik var: önce commit");
  if (s.busyProcesses.length) problems.push(`paralel iş çalışıyor (${s.busyProcesses.join(", ")}): tek seferde tek yayın oturumu`);
  if (s.defaultTarget !== "ios-offline") problems.push(`depodaki varsayılan hedef ios-offline olmalı (şu an: ${s.defaultTarget})`);
  return problems;
}

function sh(cmd, args) {
  return execFileSync(cmd, args, { encoding: "utf8" }).trim();
}

function collect() {
  sh("git", ["fetch", "-q", "origin", "main"]);
  const entitlements = readFileSync("ios/App/App/App.entitlements", "utf8");
  const offline = readFileSync("ios/entitlements/App.ios-offline.entitlements", "utf8");
  let busy = [];
  try {
    busy = sh("ps", ["-axo", "command"])
      .split("\n")
      .filter((l) => /(^|\/)xcodebuild( |$)|next dev|next build/.test(l) && !/grep/.test(l))
      .map((l) => l.trim().split(" ")[0].split("/").pop());
  } catch {}
  return {
    branch: sh("git", ["rev-parse", "--abbrev-ref", "HEAD"]),
    head: sh("git", ["rev-parse", "HEAD"]),
    originMain: sh("git", ["rev-parse", "origin/main"]),
    dirty: sh("git", ["status", "--porcelain"]).length > 0,
    busyProcesses: [...new Set(busy)],
    defaultTarget: entitlements === offline ? "ios-offline" : "ios-online",
  };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const state = collect();
  const problems = evaluatePreflight(state);
  console.log(`commit: ${state.head}`);
  if (problems.length) {
    for (const p of problems) console.error(`  ✗ ${p}`);
    process.exit(1);
  }
  console.log("release-preflight: temiz");
}

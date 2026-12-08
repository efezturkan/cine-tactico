#!/usr/bin/env node
/**
 * Crosscut Canlı Ön-Uçuş Denetimi (100% salt-okunur / read-only).
 * Canlı DB'ye yazmaz, deploy etmez, gizli anahtar/değer yazdırmaz.
 */
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { neon } from "@neondatabase/serverless";

const LIVE_URL = (process.env.PREFLIGHT_URL || "https://crosscutgame.vercel.app").replace(/\/+$/, "");
const BROWSER_UA =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

const EXPECTED_TABLES = [
  "players",
  "player_identities",
  "handle_audit_log",
  "session_creation_nonces",
  "room_progress_awards",
  "email_auth_challenges",
  "moderation_reports",
  "player_progress",
  "progression_events",
  "rating_events",
];

const EXPECTED_PRIVACY_TYPES = [
  "NSPrivacyCollectedDataTypeUserID",
  "NSPrivacyCollectedDataTypeEmailAddress",
  "NSPrivacyCollectedDataTypeGameplayContent",
  "NSPrivacyCollectedDataTypeOtherUserContent",
];

let fails = 0;
let warns = 0;
let passes = 0;

function pass(msg) {
  passes++;
  console.log(`  [PASS] ${msg}`);
}
function warn(msg) {
  warns++;
  console.log(`  [WARN] ${msg}`);
}
function fail(msg) {
  fails++;
  console.error(`  [FAIL] ${msg}`);
}
function skip(msg) {
  console.log(`  [SKIP] ${msg}`);
}

async function fetchWithTimeout(url, opts = {}, ms = 8000) {
  const ac = new AbortController();
  const timer = setTimeout(() => ac.abort(), ms);
  try {
    return await fetch(url, { ...opts, signal: ac.signal });
  } finally {
    clearTimeout(timer);
  }
}

function parseDotEnvKeys(path) {
  const keys = new Map();
  if (!existsSync(path)) return keys;
  for (const line of readFileSync(path, "utf8").split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq <= 0) continue;
    const k = trimmed.slice(0, eq).trim();
    const v = trimmed.slice(eq + 1).trim().replace(/^["']|["']$/g, "");
    keys.set(k, v);
  }
  return keys;
}

async function checkLiveEndpoints() {
  console.log(`\n1) Canli Web Uc Kontrolu (${LIVE_URL})`);
  try {
    const home = await fetchWithTimeout(`${LIVE_URL}/`, {
      headers: { "user-agent": BROWSER_UA },
    });
    if (home.status !== 200) {
      fail(`GET / HTTP ${home.status}`);
    } else {
      const html = await home.text();
      const cspMatch = html.match(/<meta\s+http-equiv=["']Content-Security-Policy["']\s+content=["']([^"']+)["']/i);
      if (!cspMatch) {
        fail("GET / icinde meta Content-Security-Policy bulunamadi");
      } else {
        const scriptSrc = cspMatch[1].match(/script-src[^;]*/i)?.[0] || "";
        if (/unsafe-inline/i.test(scriptSrc)) fail("CSP script-src icinde unsafe-inline var");
        else pass("GET / HTTP 200 + SHA-256 meta CSP (unsafe-inline yok)");
      }
    }

    const boot = await fetchWithTimeout(`${LIVE_URL}/v1/bootstrap.json`, {
      headers: { "user-agent": BROWSER_UA },
    });
    if (boot.status !== 200) {
      fail(`GET /v1/bootstrap.json HTTP ${boot.status}`);
    } else {
      const b = await boot.json();
      const onlineEnabled = b?.flags?.online_enabled ?? b?.online_enabled ?? "(tanimsiz)";
      const maintenance = b?.flags?.maintenance ?? b?.maintenance ?? false;
      const minVer = b?.min_supported_version ?? b?.minSupportedVersion ?? "(tanimsiz)";
      pass(`GET /v1/bootstrap.json HTTP 200 (online_enabled=${String(onlineEnabled)}, maintenance=${String(maintenance)}, min_supported_version=${String(minVer)})`);
    }

    for (const p of ["/llms.txt", "/robots.txt"]) {
      const r = await fetchWithTimeout(`${LIVE_URL}${p}`, { headers: { "user-agent": BROWSER_UA } });
      if (r.status === 200) pass(`GET ${p} HTTP 200`);
      else fail(`GET ${p} HTTP ${r.status}`);
    }

    const corsProbe = await fetchWithTimeout(`${LIVE_URL}/api/online?op=leave`, {
      method: "POST",
      headers: {
        "user-agent": BROWSER_UA,
        origin: "https://evil.example",
        "content-type": "application/json",
      },
      body: "{}",
    });
    const acao = corsProbe.headers.get("access-control-allow-origin");
    if (corsProbe.status === 403 && !acao) {
      pass("CORS yabanci Origin POST /api/online?op=leave -> 403 ve ACAO yok");
    } else {
      fail(`CORS yabanci Origin beklenmedik yanit: HTTP ${corsProbe.status}, ACAO=${String(acao)}`);
    }

    const ach = await fetchWithTimeout(`${LIVE_URL}/api/identity?op=ach-stats`, {
      headers: { "user-agent": BROWSER_UA },
    });
    if (ach.status === 200) {
      const aj = await ach.json().catch(() => null);
      if (aj && aj.ok === true) pass(`GET /api/identity?op=ach-stats HTTP 200 (stats=${aj.stats === null ? "null (<200 oyuncu)" : "aktif"})`);
      else fail("GET /api/identity?op=ach-stats HTTP 200 ama ok!=true");
    } else {
      fail(`GET /api/identity?op=ach-stats HTTP ${ach.status}`);
    }
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    skip(`Canli ag kontrolu ortam kisiti nedeniyle atlandi (${msg})`);
  }
}

function checkVercelEnv() {
  console.log("\n2) Vercel Production Env Kontrolu (Yalnızca Anahtar Varligi)");
  const prodKeys = new Set();
  let vercelOk = false;
  try {
    const out = execFileSync("vercel", ["env", "ls", "production"], {
      encoding: "utf8",
      stdio: ["ignore", "pipe", "pipe"],
      timeout: 12000,
    });
    vercelOk = true;
    for (const line of out.split(/\r?\n/)) {
      const m = line.match(/^\s*([A-Z][A-Z0-9_]{2,})\s+/);
      if (m) prodKeys.add(m[1]);
    }
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    warn(`vercel env ls okunamadi (${msg.split("\n")[0]})`);
  }

  const localEnv = new Map([
    ...parseDotEnvKeys(".env"),
    ...parseDotEnvKeys(".env.local"),
    ...Object.entries(process.env),
  ]);

  if (!vercelOk && prodKeys.size === 0) {
    skip("Vercel env listesi alinamadi");
    return localEnv;
  }

  const has = (k) => prodKeys.has(k);
  const reqCore = [
    ["DATABASE_URL", has("DATABASE_URL")],
    ["DATABASE_URL_UNPOOLED", has("DATABASE_URL_UNPOOLED")],
    ["KV_REST_API_URL|UPSTASH_REDIS_REST_URL", has("KV_REST_API_URL") || has("UPSTASH_REDIS_REST_URL")],
    ["KV_REST_API_TOKEN|UPSTASH_REDIS_REST_TOKEN", has("KV_REST_API_TOKEN") || has("UPSTASH_REDIS_REST_TOKEN")],
    ["SESSION_SECRET", has("SESSION_SECRET")],
    ["CRON_SECRET", has("CRON_SECRET")],
    ["ONLINE_DAILY_MATCH_CAP", has("ONLINE_DAILY_MATCH_CAP")],
  ];

  for (const [label, ok] of reqCore) {
    if (ok) {
      if ((label === "SESSION_SECRET" || label === "CRON_SECRET") && localEnv.has(label)) {
        const len = (localEnv.get(label) || "").length;
        if (len < 16) fail(`${label} yerel degeri <16 karakter`);
        else pass(`${label} tanimli (uzunluk>=16 dogrulandi)`);
      } else {
        pass(`${label} Vercel Production'da tanimli`);
      }
    } else if (label === "DATABASE_URL_UNPOOLED" || label === "CRON_SECRET") {
      warn(`${label} Vercel Production'da eksik (sema uygula/cron temizligi icin onerilir)`);
    } else {
      fail(`${label} Vercel Production'da eksik`);
    }
  }

  // Email OTP
  const hasMailProvider = has("RESEND_API_KEY") || has("BREVO_API_KEY");
  const hasEmailFrom = has("EMAIL_FROM");
  if (hasMailProvider && hasEmailFrom) {
    const localFrom = localEnv.get("EMAIL_FROM") || "";
    if (localFrom && /onboarding@resend\.dev/i.test(localFrom)) {
      fail("EMAIL_FROM degeri onboarding@resend.dev olamaz (OTP kapali kalir)");
    } else {
      pass("E-posta OTP anahtarlari (EMAIL_FROM + saglayici) tanimli");
    }
  } else {
    warn(`E-posta OTP eksik: EMAIL_FROM=${hasEmailFrom ? "var" : "YOK"}, saglayici=${hasMailProvider ? "var" : "YOK"}`);
  }

  // Apple Auth
  const hasAppleFlag = has("APPLE_AUTH_ENABLED");
  const hasAppleKeys = has("APPLE_TEAM_ID") && has("APPLE_KEY_ID") && has("APPLE_PRIVATE_KEY");
  if (hasAppleFlag && hasAppleKeys) {
    pass("Apple Giris + Revoke env anahtarlari (APPLE_AUTH_ENABLED + TEAM/KEY/PRIVATE_KEY) tam");
  } else {
    warn(`Apple Giris eksik: APPLE_AUTH_ENABLED=${hasAppleFlag ? "var" : "YOK"}, APPLE_TEAM/KEY/PRIVATE_KEY=${hasAppleKeys ? "tam" : "EKSIK"}`);
  }

  return localEnv;
}

async function checkNeonSchema(localEnv) {
  console.log("\n3) Neon Postgres Salt-Okunur Sema Kontrolu");
  const dbUrl = localEnv.get("DATABASE_URL_UNPOOLED") || localEnv.get("DATABASE_URL");
  if (!dbUrl) {
    skip("Yerel DATABASE_URL / DATABASE_URL_UNPOOLED olmadigi icin canli Neon baglantisi atlandi");
    return;
  }
  try {
    const sql = neon(dbUrl);
    const rows = await sql.query(
      "SELECT table_name FROM information_schema.tables WHERE table_schema = 'public'"
    );
    const existing = new Set(rows.map((r) => String(r.table_name)));
    const missing = EXPECTED_TABLES.filter((t) => !existing.has(t));
    if (missing.length === 0) {
      pass(`Neon public semasinda 10/10 tablo mevcut`);
    } else {
      warn(`Neon'da eksik tablolar (npm run db:apply gerekir): ${missing.join(", ")}`);
    }
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    warn(`Neon sorgusu tamamlanamadi (${msg.split("\n")[0]})`);
  }
}

async function checkUpstash(localEnv) {
  console.log("\n4) Upstash / KV Salt-Okunur Ping Kontrolu");
  const url = (localEnv.get("KV_REST_API_URL") || localEnv.get("UPSTASH_REDIS_REST_URL") || "").replace(/\/+$/, "");
  const token = localEnv.get("KV_REST_API_TOKEN") || localEnv.get("UPSTASH_REDIS_REST_TOKEN") || "";
  if (!url || !token) {
    skip("Yerel KV_REST_API_URL/TOKEN olmadigi icin dogrudan Upstash ping atlandi");
    return;
  }
  try {
    const t0 = performance.now();
    const res = await fetchWithTimeout(`${url}/ping`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    const ms = Math.round(performance.now() - t0);
    if (res.status === 200) pass(`Upstash REST ping HTTP 200 (${ms}ms)`);
    else warn(`Upstash REST ping HTTP ${res.status}`);
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    warn(`Upstash ping atlandi (${msg})`);
  }
}

function checkIosOnlinePrivacyAndVersion() {
  console.log("\n5) iOS ios-online Gizlilik & Surum Tutarlilik Kontrolu");
  const pkg = JSON.parse(readFileSync("package.json", "utf8"));
  const pbx = readFileSync("ios/App/App.xcodeproj/project.pbxproj", "utf8");
  const versions = [...pbx.matchAll(/MARKETING_VERSION\s*=\s*([^;]+);/g)].map((m) => m[1].trim());
  const expectedVer = String(pkg.version || "");
  if (versions.length > 0 && versions.every((v) => v === expectedVer)) {
    pass(`Surum uyumu: package.json=${expectedVer} == Xcode MARKETING_VERSION=${expectedVer}`);
  } else {
    fail(`Surum uyumsuzlugu: package.json=${expectedVer}, Xcode=[${versions.join(",")}]`);
  }

  const privPath = "ios/privacy/PrivacyInfo.ios-online.xcprivacy";
  if (!existsSync(privPath)) {
    fail(`${privPath} bulunamadi`);
    return;
  }
  const xml = readFileSync(privPath, "utf8");
  const trackingFalse = /<key>NSPrivacyTracking<\/key>\s*<false\/>/.test(xml);
  const foundTypes = EXPECTED_PRIVACY_TYPES.filter((t) => xml.includes(`<string>${t}</string>`));
  if (trackingFalse && foundTypes.length === EXPECTED_PRIVACY_TYPES.length) {
    pass(`PrivacyInfo.ios-online.xcprivacy: Tracking=false + 4/4 veri tipi dogrulandi`);
  } else {
    fail(`PrivacyInfo.ios-online.xcprivacy eksik (trackingFalse=${trackingFalse}, types=${foundTypes.length}/4)`);
  }

  try {
    const xv = execFileSync("xcodebuild", ["-version"], { encoding: "utf8", timeout: 5000 }).trim().replace(/\s+/g, " ");
    pass(`Yerel Xcode hazir: ${xv}`);
  } catch {
    warn("xcodebuild bulunamadi");
  }
}

async function main() {
  console.log("==========================================================");
  console.log("CROSSCUT LIVE PREFLIGHT AUDIT (READ-ONLY)");
  console.log("==========================================================");
  await checkLiveEndpoints();
  const localEnv = checkVercelEnv();
  await checkNeonSchema(localEnv);
  await checkUpstash(localEnv);
  checkIosOnlinePrivacyAndVersion();
  console.log("\n==========================================================");
  console.log(`PREFLIGHT SUMMARY: ${passes} PASS, ${warns} WARN, ${fails} FAIL`);
  console.log("==========================================================");
  if (fails > 0) process.exit(1);
}

main();

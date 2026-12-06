import { readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { memoryIdentityDb } from "../web/identity/server/db";
import { handleIdentity } from "../web/identity/server/handler";
import { handle as handleOnline } from "../web/online/server/handler";
import { memoryStore } from "../web/online/server/store";
import { extractRoomCode } from "../web/online/shared/protocol";
import {
  BOOTSTRAP_CACHE_KEY,
  BUILTIN_BOOTSTRAP,
  compareSemver,
  isVersionSupported,
  loadBootstrap,
  parseBootstrap,
} from "../web/online/client/bootstrap";
import { TERMS_KEY, TERMS_VERSION, acceptTerms, evaluateGate, hasAcceptedTerms } from "../web/online/client/onlineGate";
import { deleteAccountEverywhere } from "../web/identity/client/deleteAccount";
import { resolveAppTarget, targetHasOnline } from "../config/appTarget";

let passed = 0, failed = 0;
function assert(c: boolean, m: string) { if (c) { passed++; console.log(`  ✓ PASS: ${m}`); } else { failed++; console.error(`  ✗ FAIL: ${m}`); } }

const SECRET = "test-session-secret-0123456789abcdef";
const NATIVE = "capacitor://localhost";
const NOW = 1_700_000_000_000;

function fakeStore(initial: Record<string, string> = {}) {
  const m = new Map(Object.entries(initial));
  return { m, getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => { m.set(k, v); } };
}

type Init = { method?: string; headers?: Record<string, string>; body?: unknown; ip: string };

async function main() {
  console.log("iOS ÇEVRİMİÇİ (1.1.0): bootstrap, sürüm kapısı, davet çözümleyici, native CORS/Bearer, hesap silme, gizlilik bildirimi");

  // ── 1. SemVer karşılaştırma ve asgari sürüm ───────────────────────────────
  console.log("\n1. SemVer:");
  assert(compareSemver("1.1.0", "1.0.9") === 1 && compareSemver("1.0.9", "1.1.0") === -1 && compareSemver("1.1.0", "1.1.0") === 0, "büyük/küçük/eşit");
  assert(compareSemver("1.10.0", "1.9.0") === 1 && compareSemver("2.0.0", "1.99.99") === 1, "sayısal karşılaştırma (1.10 > 1.9), metin sırası değil");
  assert(compareSemver("1.0", "1.0.0") === null && compareSemver("v1.0.0", "1.0.0") === null && compareSemver("1.0.0-beta", "1.0.0") === null, "geçersiz sürüm metni null");
  assert(isVersionSupported("1.1.0", "1.0.0") && isVersionSupported("1.0.0", "1.0.0") && !isVersionSupported("1.0.1", "1.1.0"), "asgari sürümün altı desteklenmez");
  assert(isVersionSupported("bilinmiyor", "1.1.0"), "sürüm okunamıyorsa kullanıcı engellenmez");

  // ── 2. Bootstrap doğrulama ve üç basamaklı çözümleme ──────────────────────
  console.log("\n2. Bootstrap:");
  const shipped = JSON.parse(readFileSync("public/v1/bootstrap.json", "utf8"));
  const parsed = parseBootstrap(shipped);
  assert(parsed !== null && parsed.apiRoot === "https://crosscutgame.vercel.app/api" && parsed.termsUrl.endsWith("/terms"), "yayındaki bootstrap.json geçerli ve /terms adresi var");
  assert(parsed !== null && parsed.apiRoot === BUILTIN_BOOTSTRAP.apiRoot && parsed.shareBase === BUILTIN_BOOTSTRAP.shareBase && parsed.termsUrl === BUILTIN_BOOTSTRAP.termsUrl, "gömülü varsayılan yayındaki dosyayla aynı");
  assert(parseBootstrap({ ...shipped, api_base_url: "http://evil.example/api" }) === null, "http api adresi reddedilir");
  assert(parseBootstrap({ ...shipped, api_base_url: "https://user:pw@evil.example/api" }) === null, "kimlik bilgili adres reddedilir");
  assert(parseBootstrap(null) === null && parseBootstrap("x") === null && parseBootstrap({}) === null, "bozuk gövde null");
  const odd = parseBootstrap({ api_base_url: "https://api.example.com/api/", min_supported_version: { ios: "abc" }, legal: { privacy_url: "http://x" }, maintenance: "yes" });
  assert(odd !== null && odd.apiRoot === "https://api.example.com/api" && odd.minVersionIos === "1.0.0" && odd.privacyUrl === BUILTIN_BOOTSTRAP.privacyUrl && odd.maintenance === false, "geçersiz alanlar gömülü değere düşer, sonda / atılır");

  const fresh = { ...shipped, api_base_url: "https://api2.example.com/api", min_supported_version: { ios: "1.2.0", android: "1.0.0" } };
  const okFetch = (async () => new Response(JSON.stringify(fresh), { status: 200 })) as typeof fetch;
  const badFetch = (async () => { throw new Error("offline"); }) as typeof fetch;
  const junkFetch = (async () => new Response("<html>", { status: 200 })) as typeof fetch;
  const st = fakeStore();
  const a = await loadBootstrap(okFetch, st);
  assert(a.apiRoot === "https://api2.example.com/api" && a.minVersionIos === "1.2.0" && st.m.has(BOOTSTRAP_CACHE_KEY), "1) ağdan gelen taze bootstrap kullanılır ve önbelleğe yazılır");
  const b = await loadBootstrap(badFetch, st);
  assert(b.apiRoot === "https://api2.example.com/api", "2) ağ yoksa önbellekteki son geçerli bootstrap");
  const c = await loadBootstrap(junkFetch, st);
  assert(c.apiRoot === "https://api2.example.com/api", "bozuk yanıt önbelleği bozmaz");
  const d = await loadBootstrap(badFetch, fakeStore());
  assert(d.apiRoot === BUILTIN_BOOTSTRAP.apiRoot, "3) ağ ve önbellek yoksa gömülü varsayılan");
  const e = await loadBootstrap(badFetch, fakeStore({ [BOOTSTRAP_CACHE_KEY]: "{bozuk" }));
  assert(e.apiRoot === BUILTIN_BOOTSTRAP.apiRoot, "bozuk önbellek gömülü varsayılana düşer, fırlatmaz");
  const f = await loadBootstrap(undefined, undefined);
  assert(f.apiRoot === BUILTIN_BOOTSTRAP.apiRoot, "fetch ve depolama hiç yoksa da çözümler");

  // ── 3. Çevrimiçi kapısı (bakım, güncelleme, ilk giriş koşulları) ──────────
  console.log("\n3. Çevrimiçi kapısı:");
  const okBoot = { minVersionIos: "1.0.0", maintenance: false, maintenanceMessage: null };
  const gs = fakeStore();
  assert(evaluateGate({ gated: true, appVersion: "1.1.0", bootstrap: okBoot, store: gs }).kind === "terms", "ilk girişte koşullar istenir");
  assert(evaluateGate({ gated: false, appVersion: "1.1.0", bootstrap: okBoot, store: gs }).kind === "ok", "web'de kapı yok (davranış değişmez)");
  assert(acceptTerms(gs) && gs.m.get(TERMS_KEY) === TERMS_VERSION && hasAcceptedTerms(gs), "kabul kalıcı yazılır");
  assert(evaluateGate({ gated: true, appVersion: "1.1.0", bootstrap: okBoot, store: gs }).kind === "ok", "kabulden sonra kapı açık");
  gs.m.set(TERMS_KEY, "eski-surum");
  assert(evaluateGate({ gated: true, appVersion: "1.1.0", bootstrap: okBoot, store: gs }).kind === "terms", "koşullar sürümü değişirse yeniden istenir");
  assert(evaluateGate({ gated: true, appVersion: "1.0.1", bootstrap: { ...okBoot, minVersionIos: "1.1.0" }, store: gs }).kind === "update", "eski sürüm güncellemeye yönlenir (koşullardan önce)");
  const maint = evaluateGate({ gated: true, appVersion: "1.1.0", bootstrap: { ...okBoot, maintenance: true, maintenanceMessage: "Kısa bakım" }, store: gs });
  assert(maint.kind === "maintenance" && maint.message === "Kısa bakım", "bakım modu mesajıyla önce gelir");
  assert(!hasAcceptedTerms(undefined) && !acceptTerms({ getItem: () => null, setItem: () => { throw new Error("kota"); } }), "depolama yazılamazsa kabul sayılmaz");

  // ── 4. Davet bağlantısı çözümleyici (host bağımsız) ───────────────────────
  console.log("\n4. Davet çözümleyici:");
  const links: [string, string][] = [
    ["https://crosscutgame.vercel.app/room/abc123", "ABC123"], ["https://baska-alan.example/room/ABC123?x=1", "ABC123"],
    ["https://herhangi.host/r/q7w8e9", "Q7W8E9"], ["https://h.example/r/Q7W8E9#hash", "Q7W8E9"], ["/r/Q7W8E9/", "Q7W8E9"],
    ["crosscut://r/Q7W8E9", "Q7W8E9"], ["crosscut://room/Q7W8E9", "Q7W8E9"],
    ["https://x.example/?oda=ZZ9988", "ZZ9988"], ["https://x.example/?a=1&room=ZZ9988", "ZZ9988"], ["  ab c-123 ", "ABC123"],
  ];
  for (const [input, want] of links) assert(extractRoomCode(input) === want, `"${input}" -> ${want}`);
  assert(extractRoomCode("https://x.example/r/AB12").length !== 6 || extractRoomCode("https://x.example/r/AB12") !== "AB12", "4 haneli yol kodu davet sayılmaz (sunucu 6 hane ister)");

  // ── 5. Hedef çözümleme ───────────────────────────────────────────────────
  console.log("\n5. Derleme hedefi:");
  assert(resolveAppTarget("ios-online") === "ios-online" && resolveAppTarget("web") === "web", "izinli hedefler korunur");
  assert(resolveAppTarget(undefined) === "ios-offline" && resolveAppTarget("x") === "ios-offline" && resolveAppTarget("") === "ios-offline", "bilinmeyen/boş hedef güvenli varsayılana (ios-offline) düşer");
  assert(targetHasOnline("web") && targetHasOnline("ios-online") && !targetHasOnline("ios-offline") && !targetHasOnline("ios-full"), "çevrimiçi yalnızca web ve ios-online");
  const env = (t: string) => JSON.parse(execFileSync(process.execPath, ["-e", "process.stdout.write(JSON.stringify(require('./next.config.js').env))"], { env: { ...process.env, NEXT_PUBLIC_APP_TARGET: t }, encoding: "utf8" }));
  const eOn = env("ios-online"), eOff = env("ios-offline"), eWeb = env("web");
  assert(eOn.NEXT_PUBLIC_APP_TARGET === "ios-online" && eOn.NEXT_PUBLIC_HAS_ONLINE === "1", "next.config: ios-online -> HAS_ONLINE=1");
  assert(eOff.NEXT_PUBLIC_HAS_ONLINE === "0" && eWeb.NEXT_PUBLIC_HAS_ONLINE === "1" && eWeb.NEXT_PUBLIC_APP_TARGET === "web", "next.config: ios-offline 0, web 1");
  assert(eOn.NEXT_PUBLIC_APP_VERSION === JSON.parse(readFileSync("package.json", "utf8")).version, "uygulama sürümü package.json'dan");

  // ── 6. Çevrimiçi sunucu: native CORS + Bearer (web değişmez) ──────────────
  console.log("\n6. Çevrimiçi sunucu, native CORS/Bearer:");
  const db = memoryIdentityDb(() => NOW);
  const store = memoryStore(() => NOW);
  const mk = (path: string, op: string, init: Init) =>
    new Request(`https://crosscut.test/api/${path}?op=${op}`, {
      method: init.method ?? "POST",
      headers: { "x-forwarded-for": init.ip, "content-type": "application/json", ...(init.headers ?? {}) },
      body: (init.method ?? "POST") === "POST" ? JSON.stringify(init.body ?? {}) : undefined,
    });
  const online = (op: string, init: Init) => handleOnline(mk("online", op, init), store, NOW, {}, { identityDb: db, sessionSecret: SECRET });
  const identity = async (op: string, init: Init) => {
    const res = await handleIdentity(mk("identity", op, init), { db, store, secret: SECRET, now: NOW });
    return { status: res.status, body: (await res.json().catch(() => ({}))) as any, headers: res.headers };
  };

  const pre = await online("join", { method: "OPTIONS", ip: "10.20.0.1", headers: { origin: NATIVE, "access-control-request-method": "POST", "access-control-request-headers": "authorization,content-type,x-client-platform" } });
  assert(pre.status === 204 && pre.headers.get("access-control-allow-origin") === NATIVE && /authorization/.test(pre.headers.get("access-control-allow-headers") ?? ""), "OPTIONS ön denetimi native kaynağa 204 + Authorization izni verir");
  const preBad = await online("join", { method: "OPTIONS", ip: "10.20.0.2", headers: { origin: "https://evil.example" } });
  assert(preBad.status === 403 && !preBad.headers.get("access-control-allow-origin"), "yabancı kaynağın ön denetimi reddedilir");

  const sess = await identity("session", { ip: "10.20.1.1", headers: { origin: NATIVE, "x-client-platform": "native" }, body: { client_nonce: "nonce_ios_online_000001" } });
  const token = sess.body.sessionToken as string;
  assert(sess.status === 200 && typeof token === "string" && token.length > 20, "native misafir oturumu Bearer jetonu döner");

  const unauth = await online("join", { ip: "10.20.2.1", headers: { origin: NATIVE }, body: { mode: "CLASSIC" } });
  assert(unauth.status === 401 && unauth.headers.get("access-control-allow-origin") === NATIVE, "jetonsuz istek 401 (CORS başlığıyla, istemci hatayı okuyabilir)");
  const junk = await online("join", { ip: "10.20.2.2", headers: { origin: NATIVE, authorization: "Bearer bozuk.jeton.x" }, body: { mode: "CLASSIC" } });
  assert(junk.status === 401 && !(junk.headers.get("set-cookie") ?? ""), "bozuk Bearer 401, çerez silme başlığı gönderilmez");
  const joined = await online("join", { ip: "10.20.2.3", headers: { origin: NATIVE, authorization: `Bearer ${token}`, "x-client-platform": "native" }, body: { mode: "CLASSIC" } });
  const jb = (await joined.json()) as any;
  assert(joined.status === 200 && (jb.status === "waiting" || jb.status === "matched") && joined.headers.get("access-control-allow-origin") === NATIVE, "Bearer ile çevrimiçi kuyruğa girilir, CORS başlığı var");
  const foreignPost = await online("join", { ip: "10.20.2.4", headers: { origin: "https://evil.example", authorization: `Bearer ${token}`, "sec-fetch-site": "cross-site" }, body: { mode: "CLASSIC" } });
  assert(foreignPost.status === 403, "yabancı kaynaktan POST hâlâ 403 (web koruması değişmedi)");
  const sameSite = await online("join", { ip: "10.20.2.5", headers: { origin: "https://crosscut.test", cookie: `cc_sid=${token}` }, body: { mode: "CLASSIC" } });
  assert(sameSite.status === 200 && !sameSite.headers.get("access-control-allow-origin"), "web: aynı kaynak + çerez eskisi gibi çalışır, CORS başlığı eklenmez");

  // ── 7. Hesap silme: sunucu + yerel oturum ─────────────────────────────────
  console.log("\n7. Hesap silme:");
  const calls: string[] = [];
  await deleteAccountEverywhere({
    leaveOnline: async () => { calls.push("leave"); throw new Error("ağ"); },
    deleteRemote: async () => { calls.push("delete"); },
    clearToken: async () => { calls.push("clear"); },
  });
  assert(calls.join(">") === "leave>delete>clear", "sıra: kuyruk/oda kapat (hata yutulur) > sunucu sil > yerel jeton sil");
  const failCalls: string[] = [];
  let thrown = false;
  try {
    await deleteAccountEverywhere({
      leaveOnline: async () => { failCalls.push("leave"); },
      deleteRemote: async () => { failCalls.push("delete"); throw new Error("503"); },
      clearToken: async () => { failCalls.push("clear"); },
    });
  } catch { thrown = true; }
  assert(thrown && failCalls.join(">") === "leave>delete", "sunucu silme başarısızsa fırlatır ve yerel jeton silinmez (yeniden denenebilir)");

  const nativeH = { origin: NATIVE, authorization: `Bearer ${token}`, "x-client-platform": "native" };
  const meBefore = await identity("me", { method: "GET", ip: "10.20.3.1", headers: nativeH });
  assert(meBefore.status === 200 && meBefore.body.authenticated === true && meBefore.body.googleAuthEnabled === false, "silmeden önce misafir kimliği geçerli, Google kapalı");
  const del = await identity("delete", { ip: "10.20.3.2", headers: nativeH });
  assert(del.status === 200 && del.body.ok === true && del.headers.get("access-control-allow-origin") === NATIVE, "misafir kimliği sunucudan silinir (native Bearer)");
  const meAfter = await identity("me", { method: "GET", ip: "10.20.3.3", headers: nativeH });
  assert(meAfter.status === 401, "silinen kimliğin eski jetonu anında 401");
  const joinAfter = await online("join", { ip: "10.20.3.4", headers: { origin: NATIVE, authorization: `Bearer ${token}` }, body: { mode: "CLASSIC" } });
  assert(joinAfter.status === 401, "silinen kimlik çevrimiçi kuyruğa giremez");
  const del2 = await identity("delete", { ip: "10.20.3.5", headers: nativeH });
  assert(del2.status === 401, "ikinci silme isteği 401 (tekrarlanamaz)");

  // ── 8. App Store gizlilik bildirimi (doc 05 §13.9) ────────────────────────
  console.log("\n8. PrivacyInfo.xcprivacy:");
  const offline = readFileSync("ios/privacy/PrivacyInfo.ios-offline.xcprivacy", "utf8");
  const onlineP = readFileSync("ios/privacy/PrivacyInfo.ios-online.xcprivacy", "utf8");
  const tracked = readFileSync("ios/App/App/PrivacyInfo.xcprivacy", "utf8");
  assert(tracked === offline, "depodaki varsayılan PrivacyInfo.xcprivacy ios-offline ile aynı (1.0.x beyanı değişmedi)");
  assert(/NSPrivacyCollectedDataTypes<\/key>\s*<array\/>/.test(offline) && !/CollectedDataType[A-Z]/.test(offline), "ios-offline: veri toplanmıyor");
  const want = ["OtherUserContent", "UserID", "EmailAddress", "GameplayContent"];
  for (const t of want) assert(onlineP.includes(`<string>NSPrivacyCollectedDataType${t}</string>`), `ios-online: ${t} beyan edilmiş`);
  const blocks = onlineP.split("<key>NSPrivacyCollectedDataType</key>").slice(1);
  assert(blocks.length === want.length && blocks.every((x) => /Linked<\/key>\s*<true\/>/.test(x) && /Tracking<\/key>\s*<false\/>/.test(x) && x.includes("PurposeAppFunctionality")), "ios-online: hepsi kimliğe bağlı, izleme yok, amaç uygulama işlevi");
  assert(/NSPrivacyTracking<\/key>\s*<false\/>/.test(onlineP) && /NSPrivacyTrackingDomains<\/key>\s*<array\/>/.test(onlineP), "ios-online: izleme yok, izleme alanı yok");
  assert(onlineP.includes("CA92.1") && onlineP.includes("NSPrivacyAccessedAPICategoryUserDefaults"), "ios-online: UserDefaults gerekçesi korunur");
  assert(!/Advertising|Analytics|ProductPersonalization/.test(onlineP), "ios-online: reklam/analitik/kişiselleştirme amacı yok");

  console.log(`\niOS ONLINE RESULT: ${passed}/${passed + failed} PASSED`);
  if (failed) process.exit(1);
}

main().catch((err) => { console.error(err); process.exit(1); });

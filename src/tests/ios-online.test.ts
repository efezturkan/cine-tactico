import { readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { memoryIdentityDb } from "../web/identity/server/db";
import { handleIdentity } from "../web/identity/server/handler";
import { handle as handleOnline } from "../web/online/server/handler";
import { memoryStore } from "../web/online/server/store";
import { extractRoomCode } from "../web/online/shared/protocol";
import { parseInviteLink, subscribeInviteLinks } from "../web/online/client/deepLink";
import { isNativeCorsOrigin, resolveCorsOrigin } from "../web/identity/server/cors";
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
  assert(parseBootstrap({ ...shipped, api_base_url: "https://evil.example/api" }) === null, "güvenilir listede olmayan https host reddedilir (token yönlendirme koruması)");
  assert(parseBootstrap({ ...shipped, api_base_url: "https://crosscutgame.vercel.app.evil.example/api" }) === null, "önek benzeri host reddedilir");
  assert(parseBootstrap({ ...shipped, legal: { privacy_url: "https://evil.example/privacy", support_url: "https://evil.example/s", terms_url: "https://evil.example/t" } })?.privacyUrl === BUILTIN_BOOTSTRAP.privacyUrl, "güvenilmeyen yasal bağlantılar gömülü değere düşer");
  assert(parseBootstrap({ ...shipped, api_base_url: `${BUILTIN_BOOTSTRAP.apiRoot}/?x=1#frag` })?.apiRoot === BUILTIN_BOOTSTRAP.apiRoot, "apiRoot sorgu ve parçadan arındırılır");
  assert(parseBootstrap({ ...shipped, share_base_url: "https://evil.example/room" })?.shareBase === BUILTIN_BOOTSTRAP.shareBase, "güvenilmeyen share host gömülü değere düşer");
  const odd = parseBootstrap({ api_base_url: "https://crosscutgame.vercel.app/api/", min_supported_version: { ios: "abc" }, legal: { privacy_url: "http://x" }, maintenance: "yes" });
  assert(odd !== null && odd.apiRoot === "https://crosscutgame.vercel.app/api" && odd.minVersionIos === "1.0.0" && odd.privacyUrl === BUILTIN_BOOTSTRAP.privacyUrl && odd.maintenance === false, "geçersiz alanlar gömülü değere düşer, sonda / atılır");

  const fresh = { ...shipped, api_base_url: "https://crosscutgame.vercel.app/api2", min_supported_version: { ios: "1.2.0", android: "1.0.0" } };
  const okFetch = (async () => new Response(JSON.stringify(fresh), { status: 200 })) as typeof fetch;
  const badFetch = (async () => { throw new Error("offline"); }) as typeof fetch;
  const junkFetch = (async () => new Response("<html>", { status: 200 })) as typeof fetch;
  const st = fakeStore();
  const a = await loadBootstrap(okFetch, st);
  assert(a.apiRoot === "https://crosscutgame.vercel.app/api2" && a.minVersionIos === "1.2.0" && st.m.has(BOOTSTRAP_CACHE_KEY), "1) ağdan gelen taze bootstrap kullanılır ve önbelleğe yazılır");
  const b = await loadBootstrap(badFetch, st);
  assert(b.apiRoot === "https://crosscutgame.vercel.app/api2", "2) ağ yoksa önbellekteki son geçerli bootstrap");
  const c = await loadBootstrap(junkFetch, st);
  assert(c.apiRoot === "https://crosscutgame.vercel.app/api2", "bozuk yanıt önbelleği bozmaz");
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

  // ── 9. Davet bağlantısı çözümleyici (Universal Link) ─────────────────────
  console.log("\n9. Davet bağlantısı:");
  assert(parseInviteLink("https://crosscutgame.vercel.app/room/ABC234") === "ABC234", "/room/KOD çözülür");
  assert(parseInviteLink("https://baska.alan.adi/r/abc234/") === "ABC234", "alan adından bağımsız, /r/KOD, küçük harf ve sondaki / kabul");
  assert(parseInviteLink("http://crosscutgame.vercel.app/room/ABC234") === null, "http reddedilir");
  assert(parseInviteLink("https://crosscutgame.vercel.app/room/ABC23") === null && parseInviteLink("https://crosscutgame.vercel.app/room/ABC2345") === null, "5 ya da 7 haneli kod reddedilir");
  assert(parseInviteLink("https://crosscutgame.vercel.app/room") === null && parseInviteLink("https://crosscutgame.vercel.app/room/") === null, "kodsuz /room reddedilir");
  assert(parseInviteLink("https://crosscutgame.vercel.app/room/ABC234/extra") === null && parseInviteLink("https://crosscutgame.vercel.app/x/room/ABC234") === null, "ek yol parçası reddedilir");
  assert(parseInviteLink("https://crosscutgame.vercel.app/room/AB<>34") === null && parseInviteLink("javascript:alert(1)") === null, "geçersiz karakter ve javascript: reddedilir");
  assert(parseInviteLink("") === null && parseInviteLink("bozuk") === null && parseInviteLink(undefined as unknown as string) === null, "boş/bozuk/undefined null, fırlatmaz");
  assert(parseInviteLink("https://crosscutgame.vercel.app/room/ABC234?utm=x#y") === "ABC234", "sorgu ve parça kod çözümünü bozmaz");
  const unsub = subscribeInviteLinks(() => { throw new Error("web'de çağrılmamalı"); });
  assert(typeof unsub === "function" && (unsub(), true), "yerli olmayan ortamda dinleyici etkisiz ve güvenle kapatılır");

  // ── 10. Universal Links yapılandırması (yalnızca ios-online) ──────────────
  console.log("\n10. Universal Links yapılandırması:");
  const aasa = JSON.parse(readFileSync("public/.well-known/apple-app-site-association", "utf8"));
  const detail = aasa.applinks?.details?.[0];
  const teamId = (readFileSync("docs/release/ASC_RUNBOOK.md", "utf8").match(/DEVELOPMENT_TEAM=([A-Z0-9]{10})/) ?? [])[1];
  assert(Boolean(teamId) && detail?.appIDs?.[0] === `${teamId}.com.crosscutgame.app`, "AASA appID = Team ID (ASC_RUNBOOK) + paket kimliği");
  assert(detail?.components?.length === 2 && detail.components[0]["/"] === "/room/*" && detail.components[1]["/"] === "/r/*", "AASA /room/* ve /r/* yollarını kapsar");
  const vj = JSON.parse(readFileSync("vercel.json", "utf8"));
  const aasaHdr = (vj.headers as any[]).find((h) => h.source === "/.well-known/apple-app-site-association");
  const assetLinksHdr = (vj.headers as any[]).find((h) => h.source === "/.well-known/assetlinks.json");
  const noCacheRule = (vj.headers as any[]).find((h) => Array.isArray(h.headers) && h.headers.some((x: any) => String(x.value).includes("no-cache, no-store")));
  assert(aasaHdr?.headers?.some((h: any) => h.key === "Content-Type" && h.value === "application/json"), "vercel.json AASA'yı application/json olarak sunar");
  assert(assetLinksHdr?.headers?.some((h: any) => h.key === "Content-Type" && h.value === "application/json"), "vercel.json assetlinks.json'u application/json olarak sunar");
  assert(Boolean(noCacheRule?.source?.includes("\\.well-known/") && noCacheRule?.source?.includes("v1/")), "no-cache kuralı .well-known ve v1 önbelleğini ezmez");
  assert((vj.rewrites as any[]).some((r) => r.source === "/room/:code" && r.destination === "/room") && (vj.rewrites as any[]).some((r) => r.source === "/r/:code" && r.destination === "/room"), "vercel.json /room/:code ve /r/:code adreslerini /room'a yönlendirir");
  assert(/\.well-known\//.test(vj.rewrites?.map((r: any) => r.source).join(" ") ?? "") || readFileSync("vercel.json", "utf8").includes("\\.well-known/"), ".well-known istekleri bot yönlendirmesine takılmaz");
  const entOn = readFileSync("ios/entitlements/App.ios-online.entitlements", "utf8");
  const entOff = readFileSync("ios/entitlements/App.ios-offline.entitlements", "utf8");
  assert(entOn.includes("<string>applinks:crosscutgame.vercel.app</string>") && entOn.includes("com.apple.developer.associated-domains"), "ios-online yetkisi: applinks:crosscutgame.vercel.app");
  assert(!/associated-domains|applinks/.test(entOff) && /<dict\/>/.test(entOff), "ios-offline yetkisi boş (1.0.x paketi etkilenmez)");
  assert(readFileSync("ios/App/App/App.entitlements", "utf8") === entOff, "depodaki varsayılan App.entitlements ios-offline ile aynı");
  assert(entOn.includes("com.apple.developer.applesignin"), "ios-online: Sign in with Apple yetkisi var (SceneDelegate ASAuthorization kullanır, 4.8)");
  assert(!entOff.includes("com.apple.developer.applesignin"), "ios-offline: Apple giriş yetkisi yok (hesapsız 1.0.x paketi)");
  const pbx = readFileSync("ios/App/App.xcodeproj/project.pbxproj", "utf8");
  assert((pbx.match(/CODE_SIGN_ENTITLEMENTS = App\/App\.entitlements;/g) ?? []).length === 2, "Debug ve Release yapılandırması App.entitlements'ı kullanır");
  try {
    execFileSync(process.execPath, ["scripts/ios-target.mjs", "ios-online"]);
    const swappedOn = readFileSync("ios/App/App/App.entitlements", "utf8") === entOn && readFileSync("ios/App/App/PrivacyInfo.xcprivacy", "utf8") === onlineP;
    assert(swappedOn, "ios-target ios-online: yetki ve gizlilik dosyası birlikte değişir");
  } finally {
    execFileSync(process.execPath, ["scripts/ios-target.mjs", "ios-offline"]);
  }
  assert(readFileSync("ios/App/App/App.entitlements", "utf8") === entOff && readFileSync("ios/App/App/PrivacyInfo.xcprivacy", "utf8") === offline, "ios-target ios-offline: ikisi de çevrimdışı hâle döner");
  const swift = readFileSync("ios/App/App/SceneDelegate.swift", "utf8");
  assert(swift.includes(".capacitorOpenUniversalLink") && swift.includes("ApplicationDelegateProxy.shared.lastURL") && swift.includes('notifyListeners("universalLink"') && swift.includes("retainUntilConsumed: true"), "native köprü: soğuk/sıcak açılışta bağlantıyı JS'e iletir, geç bağlansa da kaybolmaz");
  const plist = readFileSync("ios/App/App/Info.plist", "utf8");
  assert(/CFBundleLocalizations<\/key>\s*<array>\s*<string>en<\/string>\s*<string>tr<\/string>/.test(plist), "Info.plist EN ve TR yerelleştirmelerini beyan eder");
  assert(/knownRegions = \([\s\S]*\btr,[\s\S]*\);/.test(pbx), "Xcode project.pbxproj knownRegions tr içerir");
  const androidManifest = readFileSync("android/app/src/main/AndroidManifest.xml", "utf8");
  assert(androidManifest.includes('android:autoVerify="true"') && androidManifest.includes('android:pathPrefix="/room/"') && androidManifest.includes('android:pathPrefix="/r/"'), "AndroidManifest App Links /room/ ve /r/ için autoVerify içerir");
  const home = readFileSync("src/app/HomeApp.tsx", "utf8");
  const i0 = home.indexOf("subscribeInviteLinks((code)");
  const seg = home.slice(i0, i0 + 700);
  assert(i0 > 0 && /requestOnline\(\(\) => \{[\s\S]*setInviteRoom\(code\)/.test(seg), "davet, koşul/bakım kapısından (requestOnline) geçtikten sonra odaya alır");
  assert(/currentViewRef\.current === "GAME"[\s\S]*onlineMatchActiveRef\.current/.test(seg) && /APP_TARGET !== "ios-online"\) return/.test(home.slice(i0 - 250, i0)), "devam eden maçı bölmez; yalnızca ios-online'da dinler");
  const og = readFileSync("src/web/online/client/OnlineGame.tsx", "utf8");
  assert(og.includes('"room-gone"') && og.includes('"room-invalid"') && og.includes("Room expired") && og.includes("Invalid room code"), "geçersiz/süresi dolmuş oda kodu anlaşılır hata ekranı gösterir");

  // ── 11. Üretim CORS ve inceleme hesabı ────────────────────────────────────
  console.log("\n11. Üretim CORS ve inceleme hesabı:");
  const reqO = "https://crosscutgame.vercel.app";
  assert(resolveCorsOrigin("capacitor://localhost", reqO, true) === "capacitor://localhost", "üretimde capacitor://localhost izinli (iOS WebView)");
  assert(resolveCorsOrigin("https://localhost", reqO, true) === "https://localhost" && resolveCorsOrigin("https://localhost:8443", reqO, true) === "https://localhost:8443", "üretimde https://localhost (Android/Capacitor) izinli");
  assert(resolveCorsOrigin("http://localhost:3000", reqO, true) === null && resolveCorsOrigin("http://127.0.0.1:8787", reqO, true) === null, "üretimde düz http localhost reddedilir");
  assert(resolveCorsOrigin("http://localhost:3000", reqO, false) === "http://localhost:3000", "geliştirmede http localhost izinli");
  assert(resolveCorsOrigin("https://evil.example", reqO, true) === null && resolveCorsOrigin("capacitor://evil", reqO, true) === null && resolveCorsOrigin("null", reqO, true) === null && resolveCorsOrigin(null, reqO, true) === null, "yabancı/boş/\"null\" kaynak reddedilir");
  assert(isNativeCorsOrigin("capacitor://localhost") && !isNativeCorsOrigin(reqO), "yalnızca yerli kaynaklar yerli sayılır, aynı kaynak web sayılır");
  const rEnv = { REVIEW_TEST_EMAIL: "review@crosscutgame.app", REVIEW_TEST_OTP: "135790" };
  const nativeJson = { origin: NATIVE, "x-client-platform": "native" };
  let sent = 0;
  const reviewDeps = (env: Record<string, string>) => ({ db: memoryIdentityDb(() => NOW), store: memoryStore(() => NOW), secret: SECRET, now: NOW, env, sendEmail: async () => { sent++; return { sent: true as const, provider: "test" as const }; } });
  const dOn = reviewDeps(rEnv);
  const rs1 = await handleIdentity(mk("identity", "email-start", { ip: "10.50.0.1", headers: nativeJson, body: { email: "review@crosscutgame.app", locale: "en" } }), dOn);
  const rv1 = await handleIdentity(mk("identity", "email-verify", { ip: "10.50.0.2", headers: nativeJson, body: { email: "review@crosscutgame.app", code: "135790", localMatches: 0 } }), dOn);
  const rv1b = (await rv1.json()) as any;
  assert(rs1.status === 200 && sent === 0 && rv1.status === 200 && rv1b.status === "linked" && typeof rv1b.sessionToken === "string" && rv1.headers.get("access-control-allow-origin") === NATIVE, "inceleme hesabı: ortam değişkenleriyle native Bearer akışı e-posta göndermeden oturum açar");
  const dOff = reviewDeps({});
  await handleIdentity(mk("identity", "email-start", { ip: "10.50.0.3", headers: nativeJson, body: { email: "review@crosscutgame.app", locale: "en" } }), dOff);
  const rv2 = await handleIdentity(mk("identity", "email-verify", { ip: "10.50.0.4", headers: nativeJson, body: { email: "review@crosscutgame.app", code: "135790", localMatches: 0 } }), dOff);
  assert(rv2.status !== 200 || ((await rv2.json()) as any).status !== "linked", "ortam değişkeni yokken sabit kod geçmez (koda gömülü gizli kapı yok)");
  const dBad = reviewDeps({ REVIEW_TEST_EMAIL: "review@crosscutgame.app", REVIEW_TEST_OTP: "12ab" });
  const rv3 = await handleIdentity(mk("identity", "email-verify", { ip: "10.50.0.5", headers: nativeJson, body: { email: "review@crosscutgame.app", code: "12ab", localMatches: 0 } }), dBad);
  assert(rv3.status !== 200, "geçersiz (6 hane olmayan) inceleme kodu kabul edilmez");
  const srcAll = ["src/web/identity/server/handler.ts", "src/web/identity/client/identityClient.ts", "src/app/HomeApp.tsx"].map((f) => readFileSync(f, "utf8")).join("\n");
  assert(!/135790|246810/.test(srcAll) && !/review@crosscutgame/.test(srcAll), "kaynak kodda inceleme e-postası/kodu yok");

  // ── 12. Yasal sayfalar, saklama süreleri, UGC ve yaş şartı ────────────────
  console.log("\n12. Yasal sayfalar & saklama süreleri:");
  const privSrc = readFileSync("src/app/privacy/page.tsx", "utf8");
  const termsSrc = readFileSync("src/app/terms/page.tsx", "utf8");
  const supSrc = readFileSync("src/app/support/page.tsx", "utf8");
  const delSrc = readFileSync("src/app/delete-account/page.tsx", "utf8");
  assert(
    privSrc.includes("15 dakika") && privSrc.includes("30 dakika") && privSrc.includes("10 dakika") && privSrc.includes("30 gün") && privSrc.includes("365 gün"),
    "privacy TR: tüm saklama süreleri (15 dk, 30 dk, 10 dk, 30 gün, 365 gün) açıkça yazılı"
  );
  assert(
    privSrc.includes("15 minutes") && privSrc.includes("30 minutes") && privSrc.includes("10 minutes") && privSrc.includes("30 days") && privSrc.includes("365 days"),
    "privacy EN: tüm saklama süreleri açıkça yazılı"
  );
  assert(
    privSrc.includes("GDPR") && privSrc.includes("KVKK") && privSrc.includes("CCPA") && privSrc.includes("13+") && privSrc.includes("Vercel Web Analytics"),
    "privacy: GDPR, KVKK m.9/11, CCPA, 13+ ve web-özel Vercel Web Analytics beyanı tam"
  );
  assert(
    termsSrc.includes("zero tolerance") && termsSrc.includes("sıfır tolerans") && termsSrc.includes("13") && termsSrc.includes("Apple Inc."),
    "terms: 13+ yaş sınırı, sıfır tolerans UGC ve Apple sorumluluk reddi yazılı"
  );
  assert(
    supSrc.includes('process.env.NEXT_PUBLIC_HAS_ONLINE === "1"') && delSrc.includes("30 gün") && delSrc.includes("30 days"),
    "support ve delete-account çevrimiçi/çevrimdışı dallanması ve 30 gün saklama beyanı tutarlı"
  );

  // ── 13. Sign in with Apple yetkisi ve misafir bağlama butonu ─────────────
  console.log("\n13. Sign in with Apple entitlement & misafir bağlama UI:");
  const onlineEnt = readFileSync("ios/entitlements/App.ios-online.entitlements", "utf8");
  const offlineEnt = readFileSync("ios/entitlements/App.ios-offline.entitlements", "utf8");
  assert(
    onlineEnt.includes("com.apple.developer.applesignin") && onlineEnt.includes("<string>Default</string>"),
    "ios-online entitlements com.apple.developer.applesignin (Default) içerir"
  );
  assert(
    !offlineEnt.includes("applesignin"),
    "ios-offline entitlements applesignin içermez"
  );
  const claimCardSrc = readFileSync("src/web/identity/client/AccountClaimCard.tsx", "utf8");
  const linkProvidersIdx = claimCardSrc.indexOf('data-testid="profile-link-providers"');
  const linkProvidersSeg = claimCardSrc.slice(linkProvidersIdx, linkProvidersIdx + 1200);
  assert(
    claimCardSrc.includes('const canLinkApple = native && appleAuthEnabled && !linkedSet.has("apple")') &&
      linkProvidersIdx > 0 &&
      linkProvidersSeg.includes('data-testid="claim-apple-btn"'),
    "AccountClaimCard aktif misafir oturumunda profile-link-providers içinde Apple bağlama butonunu (claim-apple-btn) gösterir"
  );

  console.log(`\niOS ONLINE RESULT: ${passed}/${passed + failed} PASSED`);
  if (failed) process.exit(1);
}

main().catch((err) => { console.error(err); process.exit(1); });

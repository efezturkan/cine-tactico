import * as fs from "fs";
import * as path from "path";

/**
 * RELEASE PAKETİ TARAMASI (Apple Guideline 5.6: gizlenmiş özellik izi yok)
 *
 * Derlenmiş çıktının (out/ ve varsa ios/App/App/public) HAM METNİNİ tarar. Minify edilmiş pakette bileşen adı
 * aramak işe yaramaz; bu yüzden özellik bayrağı adları, işlev adları, sunucu adresleri ve eski marka
 * kalıntıları büyük/küçük harf duyarsız aranır.
 *
 * Çalıştırma:  npx tsx src/tests/release-bundle.test.ts            -> out/ yoksa ATLAR (geliştirme)
 *              npx tsx src/tests/release-bundle.test.ts --strict   -> out/ yoksa HATA (release gate)
 *              --target=ios-online                                 -> 1.1.x çevrimiçi paket: kendi izinli listesi (sunucu adresi
 *                                                                    yalnızca bizimki, Google girişi/web kabuğu/Android metni yok)
 * Varsayılan hedef ios-offline: 1.0.x paketinde hiçbir çevrimiçi iz bulunamaz (sıkı tarama, aşağıdaki FORBIDDEN).
 */
let passed = 0, failed = 0;
function assert(cond: boolean, msg: string) {
  if (cond) { passed++; console.log(`  ✓ PASS: ${msg}`); } else { failed++; console.error(`  ✗ FAIL: ${msg}`); }
}

const strict = process.argv.includes("--strict");
const targetArg = process.argv.find((a) => a.startsWith("--target="))?.slice("--target=".length) ?? "ios-offline";
if (targetArg !== "ios-offline" && targetArg !== "ios-online") {
  console.error(`Bilinmeyen --target=${targetArg} (ios-offline | ios-online)`);
  process.exit(1);
}
const online = targetArg === "ios-online";
console.log(
  online
    ? "RELEASE PAKETİ (ios-online): izinli sunucu adresleri, Google girişi/web kabuğu/Android metni ve eski marka izi yok"
    : "RELEASE PAKETİ: derlenmiş çıktıda kapalı/gizli özellik, çevrimiçi kod ve eski marka izi yok"
);

const root = path.join(__dirname, "..", "..");
const targets = [path.join(root, "out"), path.join(root, "ios", "App", "App", "public")].filter((d) =>
  fs.existsSync(path.join(d, "index.html"))
);

if (targets.length === 0) {
  if (strict) {
    console.error("  ✗ FAIL: out/ yok. Önce `npx next build` çalıştır (gate bunu kendisi yapar).");
    console.log("\nRELEASE BUNDLE RESULT: 0/1 PASSED");
    process.exit(1);
  }
  console.log("  ⚠ ATLANDI: out/ yok. Bu test derlenmiş pakete bakar; sayıma dahil değildir.");
  console.log("\nRELEASE BUNDLE RESULT: SKIPPED (out/ yok)");
  process.exit(0);
}

/** iOS betikleri (`build:ios*`, `ios:sim`) bu girdileri `cap sync` sonrası siler; `out/` taraması da bunları paketin parçası saymaz. */
const WEB_ONLY = ["robots.txt", "sitemap.xml", "llms.txt", "_headers", "ai.txt", ".well-known", "v1"];

function walk(dir: string, acc: string[] = [], top = true): string[] {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (top && WEB_ONLY.includes(e.name)) continue;
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p, acc, false);
    else if (/\.(js|mjs|html|json|txt|css|map|xml|webmanifest)$/i.test(e.name) || e.name === "_headers") acc.push(p);
  }
  return acc;
}

/**
 * Katalogdaki gerçek film başlıkları özellik izi değildir. Yalnızca bunlar taramadan önce ayıklanır;
 * listeye ekleme yapılırsa gerekçesi (hangi film) yoruma yazılmalıdır.
 */
const ALLOWED_FILM_TITLES = [
  "Justice League", // film (2017)
  "A League of Their Own", // film (1992)
];

/** [ad, desen]: desenlerin hepsi büyük/küçük harf duyarsızdır. ios-offline: çevrimiçi dahil her iz yasak. */
const FORBIDDEN_OFFLINE: [string, RegExp][] = [
  ["Supabase (istemci, adres ya da ad)", /supabase/i],
  ["Cloudflare Turnstile / harici güvenlik uzantısı", /challenges\.cloudflare/i],
  ["kapalı özellik bayrakları (SHOW_*)", /show_(online|coin|league|daily|notif|probab|new_f|points|header)/i],
  ["özel oda / çevrimiçi oda", /custom_?room|online_room|live online|canlı çevrimiçi/i],
  ["gerçek zamanlı kanal", /realtime/i],
  ["hesap / bulut işlevleri", /ensureAnonymous|linkAnonymousAccount|deleteUserAccount|syncProfileTo|updateUsernameWith/i],
  ["liderlik / lig", /leaderboard|\bleague\b|\blig\b/i],
  ["coin / makara ekonomisi", /\bcoins?\b|reelsBalance|diamondsBalance|rewardReels|DAILY_REWARD/i],
  ["VIP / jokerler", /\bisPro\b|powerups|streakProtected/i],
  ["'yakında' ya da 'coming soon' ibaresi", /coming soon|yakında/i],
  ["eski marka (CINE·XOX / cinexox / cinetactico)", /cine[·\-.\s]?xox|cinetactico|cine-tactico/i],
  ["web misafir çevrimiçi API", /\/api\/online|\/api\/identity|room-create|rooms-list|room-join|cc_sid/i],
  ["Neon veritabanı sürücüsü", /@neondatabase|neondatabase/i],
  ["Redis / Upstash izi", /\bupstash\b|\bredis\b/i],
  ["çevrimiçi hesap ve topluluk metni (/terms, /delete-account)", /Community rules|Topluluk kuralları|Delete your Crosscut account|Crosscut hesabını sil/i],
  ["web kabuk / masaüstü / online CTA", /web-footer|mobile-online-btn|Play online, no sign-in|Online oyna, giriş yok|Get the iOS app|crosscut-xover-9f3c|DesktopHome|OnlineGame|OnlineLobby|WebPlayHub|WebTopNav|QuickIdentityCard|AccountClaimCard|handle_canonical|crosscut_guest_pid|crosscut_active_match/i],
  ["harici App Store Smart App Banner / web footer bağlantısı", /apple-itunes-app|apps\.apple\.com\/app\/id6840294898/i],
];

/** ios-online: çevrimiçi kod serbest; web kabuğu, Google girişi, sunucu kodu, kapalı özellikler ve Android metni yasak. */
const FORBIDDEN_ONLINE: [string, RegExp][] = [
  ["Supabase (istemci, adres ya da ad)", /supabase/i],
  ["Cloudflare Turnstile / harici güvenlik uzantısı", /challenges\.cloudflare/i],
  ["kapalı özellik bayrakları (SHOW_*)", /show_(online|coin|league|daily|notif|probab|new_f|points|header)/i],
  ["coin / makara ekonomisi", /\bcoins?\b|reelsBalance|diamondsBalance|rewardReels|DAILY_REWARD/i],
  ["VIP / jokerler", /\bisPro\b|powerups|streakProtected/i],
  ["eski marka (CINE·XOX / cinexox / cinetactico)", /cine[·\-.\s]?xox|cinetactico|cine-tactico/i],
  ["sunucu kodu / veritabanı sürücüsü", /@neondatabase|neondatabase|@upstash|upstash\.io|handle_canonical/i],
  ["web kabuk / masaüstü", /web-footer|Get the iOS app|crosscut-xover-9f3c|DesktopHome|WebPlayHub|WebTopNav|IosLaunchModal|QrSvg/i],
  ["harici App Store Smart App Banner", /apple-itunes-app/i],
  ["Google girişi (iOS'ta gizli, Apple 4.8)", /claim-google-btn|google-start|Continue with Google|Google ile Devam|Link Google|Google ile Bağla/i],
  // Capacitor çekirdeği "androidBridge" ve emoji yazı tipi listesi "Android Emoji" içerir; yalnızca kullanıcıya görünen mağaza metni aranır
  ["Android / Google Play metni (iOS'ta görünmez)", /google play|play store|play\.google|for android|android (app|version|build)|android (uygulama|sürüm)/i],
  ["geliştirme API adresi (yalnızca yerel deneme)", /http:\/\/(localhost|127\.0\.0\.1)/i],
];
/** ios-online paketinde geçebilecek tek sunucu adresi; kütüphanelerin hata/doküman bağlantıları ayrıca listelenir. */
const ALLOWED_HOSTS = new Set([
  "crosscutgame.vercel.app", // API, bootstrap, yasal sayfalar, davet bağlantısı
  "www.w3.org", // SVG/XML ad alanları
  "reactjs.org", "react.dev", // React hata ileti bağlantıları
  "nextjs.org", // Next hata ileti bağlantıları
  "en.wikipedia.org", "commons.wikimedia.org", "www.wikidata.org", "creativecommons.org", // katalog/lisans atıfı
  "apps.apple.com", // paylaşım metnindeki kendi App Store bağlantımız
  "schema.org", // sayfa JSON-LD ad alanı
  // Framework iç metinleri (istek atılmaz): Next yazı tipi eniyilemesi listesi, polyfill yorumu, Tailwind CSS yorumu,
  // yönlendirici URL ayrıştırma yer tutucuları (http://n gibi tek harfli sahte adresler)
  "fonts.googleapis.com", "fonts.gstatic.com", "use.typekit.net", "github.com", "tailwindcss.com",
  "n", "f", "a", "x",
]);
const FORBIDDEN = online ? FORBIDDEN_ONLINE : FORBIDDEN_OFFLINE;

for (const dir of targets) {
  const label = path.relative(root, dir);
  const isWebOut = label === "out" && fs.existsSync(path.join(dir, "room.html"));
  if (!strict && isWebOut) {
    console.log(`\n  [${label}] ⚠ ATLANDI: out/ web hedefi için derlenmiş; ios-offline paket taraması --strict (gate) sırasında yapılır.`);
    continue;
  }
  const files = walk(dir);
  let text = files.map((f) => fs.readFileSync(f, "utf8")).join("\n");
  for (const title of ALLOWED_FILM_TITLES) text = text.split(title).join("");
  console.log(`\n  [${label}] ${files.length} dosya, ${(text.length / 1024).toFixed(0)} KB taranıyor`);

  // Test boşuna geçmesin: gerçek oyun içeriği paketin içinde olmalı
  assert(text.length > 200_000, `${label}: tarama gerçek bir paket üzerinde (>200 KB metin)`);
  assert(/Crosscut/.test(text) && /Reverse Frame|Ters Kadraj/.test(text), `${label}: oyunun kendi metinleri pakette (Crosscut, Reverse Frame)`);
  if (strict && label === "out") {
    assert(!fs.existsSync(path.join(dir, "room.html")), `${label}: web rotası yok (room.html)`);
  }

  if (label.startsWith("ios")) {
    for (const webOnly of WEB_ONLY) {
      assert(!fs.existsSync(path.join(dir, webOnly)), `${label}: web dosyası yok: ${webOnly}`);
    }
  }

  for (const [name, re] of FORBIDDEN) {
    const hit = text.match(new RegExp(re.source, re.flags.includes("g") ? re.flags : re.flags + "g"));
    assert(!hit, `${label}: pakette yok: ${name}${hit ? `  (ilk eşleşme: "${hit[0]}", ${hit.length} adet)` : ""}`);
  }

  if (online) {
    // Doğru hedef derlenmiş mi: çevrimiçi yüzeyler pakette olmalı (ios-offline paketi bu taramadan geçmemeli)
    const REQUIRED: [string, RegExp][] = [
      ["çevrimiçi API uçları (room-create)", /room-create/],
      ["bootstrap istemcisi (v1/bootstrap.json)", /v1\/bootstrap\.json/],
      ["kullanım koşulları kapısı (/terms bağlantısı)", /online-gate-terms-link/],
      ["şikâyet et ve engelle (Apple 1.2)", /Report and block opponent/],
      ["uygulama içi hesap silme (Apple 5.1.1(v))", /claim-delete-confirm-btn/],
    ];
    for (const [name, re] of REQUIRED) assert(re.test(text), `${label}: pakette var: ${name}`);

    // Sunucu adresi izinli listesi: pakette geçen her https/http adresin sunucusu listede olmalı
    const hosts = new Map<string, number>();
    for (const m of Array.from(text.matchAll(/https?:\/\/([A-Za-z0-9.-]+)/g))) {
      const host = m[1].toLowerCase().replace(/\.$/, "");
      hosts.set(host, (hosts.get(host) ?? 0) + 1);
    }
    const unknown = Array.from(hosts.keys()).filter((h) => !ALLOWED_HOSTS.has(h));
    assert(unknown.length === 0, `${label}: yalnızca izinli sunucu adresleri${unknown.length ? `  (listede olmayan: ${unknown.join(", ")})` : ""}`);
    assert(hosts.has("crosscutgame.vercel.app"), `${label}: API sunucusu (crosscutgame.vercel.app) gömülü varsayılan olarak var`);
  }
}

console.log(`\nRELEASE BUNDLE RESULT: ${passed}/${passed + failed} PASSED`);
if (failed > 0) process.exit(1);

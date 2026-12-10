import fs from "fs";
import path from "path";
import { applyDailyResultToProfile } from "../utils/dailyProfile";
import {
  PROFILE_SCHEMA_VERSION,
  parseStoredProfile,
  generatePlayerTag,
  PLAYER_TAG_RE,
  splitLegacyUsername,
} from "../utils/profileStore";
import { shouldTriggerStoreReview } from "../utils/storeReview";
import type { CellAnswer } from "../core";
import type { UserProfile } from "../types/profile";

let passed = 0;
let failed = 0;
function assert(cond: boolean, msg: string) {
  if (cond) {
    passed++;
    console.log(`  ✓ PASS: ${msg}`);
  } else {
    failed++;
    console.error(`  ✗ FAIL: ${msg}`);
  }
}

const root = path.join(__dirname, "..", "..");
const readSrc = (rel: string) => fs.readFileSync(path.join(root, rel), "utf8");

console.log("V1.0.1 STAGE 3A VERIFICATION SUITE");

// 1. Daily >=1 correct square rule (0/9 abandon must NOT increment streak)
{
  const xCell = (i: number): CellAnswer =>
    ({ movie: { id: "m" + i }, answeredBy: "X", timestamp: 0 } as unknown as CellAnswer);
  const base = { totalMatches: 5, wins: 3, losses: 2, dailyStreak: 4, lastStreakDateUtc: "2026-12-03" } as UserProfile;

  const abandonedZero = applyDailyResultToProfile(base, "O", Array(9).fill(null), "2026-12-04");
  assert(abandonedZero.dailyStreak === 4 && abandonedZero.lastStreakDateUtc === "2026-12-03", "0/9 Günlük terk seriyi ilerletmez");

  const oneCorrect = applyDailyResultToProfile(base, "O", [xCell(0), ...Array(8).fill(null)], "2026-12-04");
  assert(oneCorrect.dailyStreak === 5 && oneCorrect.lastStreakDateUtc === "2026-12-04", ">=1 doğru kare seriyi 1 artırır");
}

// 2. Profile v1 -> v2 migration + immutable CC-XXXXXX tag
{
  assert(PROFILE_SCHEMA_VERSION === 2, "PROFILE_SCHEMA_VERSION = 2");
  const split = splitLegacyUsername("Sinefil #3095");
  assert(split.guestName === "Sinefil" && split.hadSuffix === true, "v1 varsayılan ek ayrışır");
  const migrated = parseStoredProfile(JSON.stringify({ schemaVersion: 1, username: "Sinefil #3095", wins: 4 }));
  assert(migrated.guestName === "Sinefil" && PLAYER_TAG_RE.test(migrated.playerTag ?? ""), "v1 -> v2 göçü guestName ve CC-XXXXXX üretir");
  const tag = generatePlayerTag(() => 0.42);
  assert(PLAYER_TAG_RE.test(tag), "generatePlayerTag CC-XXXXXX biçiminde");
}

// 3. Smart AppStore.requestReview gating
{
  const now = Date.UTC(2026, 11, 4, 12, 0, 0);
  const DAY = 86_400_000;
  assert(!shouldTriggerStoreReview({ promptTimestamps: [] }, { event: "COLD_START", totalWins: 10, dailyFrames: 9, nowMs: now }), "ilk açılışta review açılmaz");
  assert(!shouldTriggerStoreReview({ promptTimestamps: [] }, { event: "LOSS", totalWins: 10, dailyFrames: 9, nowMs: now }), "mağlubiyette review açılmaz");
  assert(!shouldTriggerStoreReview({ promptTimestamps: [] }, { event: "BOT_WIN", totalWins: 2, dailyFrames: 0, nowMs: now }), "2. galibiyette henüz review açılmaz");
  assert(shouldTriggerStoreReview({ promptTimestamps: [] }, { event: "BOT_WIN", totalWins: 3, dailyFrames: 0, nowMs: now }), "3. galibiyette review açılır");
  assert(!shouldTriggerStoreReview({ promptTimestamps: [] }, { event: "DAILY_COMPLETE", totalWins: 0, dailyFrames: 1, nowMs: now }), "Günün Kadrajı 1/9 skorda review açılmaz");
  assert(shouldTriggerStoreReview({ promptTimestamps: [] }, { event: "DAILY_COMPLETE", totalWins: 0, dailyFrames: 5, nowMs: now }), "Günün Kadrajı >=5 karede review açılır");
  assert(!shouldTriggerStoreReview({ promptTimestamps: [now - 10 * DAY] }, { event: "BOT_WIN", totalWins: 5, dailyFrames: 0, nowMs: now }), "30 günden kısa sürede ikinci kez açılmaz");
  assert(!shouldTriggerStoreReview({ promptTimestamps: [now - 120 * DAY, now - 80 * DAY, now - 40 * DAY] }, { event: "BOT_WIN", totalWins: 15, dailyFrames: 0, nowMs: now }), "365 günde 3 gösterim sınırı korunur");
}

// 4. Option A on iOS + 1Hz timer + P-1..P-4 + radial z-0 glow + offline privacy
{
  const hook = readSrc("src/features/gameplay/hooks/useGameSession.ts");
  assert(!hook.includes("!(process.env.NEXT_PUBLIC_APP_TARGET === \"web\")"), "useGameSession içinde iOS eski deadlock ayrımı kaldırıldı (Option A ortak)");
  assert(hook.includes("if (remaining !== secondsRemainingRef.current)"), "useGameSession 4Hz -> 1Hz render koruması mevcut");
  assert(hook.includes("consecutiveMisses"), "useGameSession consecutiveMisses durumunu dışa verir");

  const atmos = readSrc("src/components/SalonAtmosphere.tsx");
  const css = readSrc("src/app/globals.css");
  assert(!atmos.includes("feTurbulence") && !css.includes("feTurbulence"), "feTurbulence tamamen kaldırıldı");
  assert(!css.includes("transform: scale(0.97) !important"), "global button:active !important kaldırıldı");
  assert(atmos.includes("z-0") && !atmos.includes("polygon(38% 0%"), "SalonAtmosphere z-0 simetrik radyal huzme kullanır");

  const audioSrc = readSrc("src/utils/audio.ts");
  assert(audioSrc.includes("suspendContext") && audioSrc.includes("visibilitychange"), "AudioContext boşta/arka planda suspend eder");

  const golden = readSrc("src/features/gameplay/components/GoldenReelModal.tsx");
  assert(golden.includes("isDocHidden") && golden.includes("visibilitychange"), "GoldenReel arka planda kilitlenir");

  const privacy = readSrc("src/app/privacy/page.tsx");
  assert(!/Bölüm 6'daki|steps in Section 6/.test(privacy.replace(/process\.env\.NEXT_PUBLIC_APP_TARGET\s*===\s*"web"\s*\?[^}]+/g, "")), "Offline Gizlilik metninde Bölüm 6 / Section 6 sızıntısı yok");

  const homeApp = readSrc("src/app/HomeApp.tsx");
  assert(homeApp.includes("activeDailyDateKeyRef") && homeApp.includes("hasRecordedMatchRef.current = true"), "UTC tarih kilidi ve surrender tek-kayıt koruması HomeApp içinde");

  const gView = readSrc("src/features/gameplay/components/GameView.tsx");
  assert(gView.includes("isIntro ? \"opacity-0\" : \"opacity-100\""), "Klaket sırasında tahta başlığı maskelenir");

  const homeScreen = readSrc("src/components/HomeScreen.tsx");
  assert(
    !homeScreen.includes("SURPRISE") &&
      homeScreen.includes("İki ipucu. Tek film.") &&
      !homeScreen.includes("REC · 35MM") &&
      !homeScreen.includes("3 Mod · Rastgele · 12 sn") &&
      !homeScreen.includes("Hızlı Eşleş") &&
      !homeScreen.includes("<OpeningLightLeak"),
    "Ana ekran varsayılan rastgele modda (Karışık kartı yok, 3 mod toggle + OpeningLightLeak kaldırıldı)"
  );

  const desktopHome = readSrc("src/components/DesktopHome.tsx");
  assert(
    desktopHome.includes("İki ipucu.") &&
      desktopHome.includes("Tek film.") &&
      desktopHome.includes('mode: activeMode ?? "RANDOM"'),
    "DesktopHome varsayılan rastgele mod ve RANDOM kuyruk ile uyumlu"
  );

  const vizyon = readSrc("src/components/GameSelectScreen.tsx");
  assert(
    !vizyon.includes("vizyon-mode-") && vizyon.includes("DECKS") && vizyon.includes("loadMastery") && !vizyon.includes("crosscut_board_progress_v1"),
    "Seçkiler 8 dinamik seçkiyi ve yerel ustalık basamağını gösterir (eski çözüldü sayacı yok)"
  );

  const bottomNav = readSrc("src/components/ui/BottomNav.tsx");
  assert(
    homeScreen.includes('process.env.NEXT_PUBLIC_HAS_ONLINE === "1" && webPlaySource === "online"') &&
      homeScreen.includes("mobile-play-mode-online") &&
      bottomNav.includes('"Salonlar"'),
    "Mobil web Online-First (RAKİP BUL varsayılan) ve alt sekme Salonlar; ios-offline hedefinde izole (HAS_ONLINE literal ile)"
  );
}

console.log(`\nSTAGE 3A RESULT: ${passed}/${passed + failed} PASSED`);
if (failed > 0) process.exit(1);

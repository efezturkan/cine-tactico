import { validateHandle, generateCuratedHandle, generatePublicCode, HANDLE_COOLDOWN_MS } from "../web/identity/shared/handle";
import { effectiveWins } from "../web/identity/shared/protocol";
import { memoryIdentityDb, type IdentityDb } from "../web/identity/server/db";
import { handleIdentity } from "../web/identity/server/handler";
import { memoryStore, storeFromEnv, type Store } from "../web/online/server/store";
import { handle as handleOnline } from "../web/online/server/handler";
import { extractRoomCode } from "../web/online/shared/protocol";
import { encodeQrMatrix } from "../web/online/client/QrSvg";
import { calculateRank } from "../types/profile";
import { currentEdition } from "../lib/webRoutes";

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

const SECRET = "test-session-secret-0123456789abcdef";

function extractCookie(res: Response): string {
  const sc = res.headers.get("set-cookie") || "";
  const m = sc.match(/(cc_sid=[^;]+)/);
  return m ? m[1] : "";
}

async function idCall(
  db: IdentityDb,
  store: Store,
  op: string,
  opts: {
    method?: "GET" | "POST";
    cookie?: string;
    ip?: string;
    body?: Record<string, unknown>;
    query?: Record<string, string>;
    now?: number;
  } = {}
) {
  const method = opts.method ?? (op === "me" || op === "handle-check" ? "GET" : "POST");
  const q = new URLSearchParams({ op, ...(opts.query ?? {}) });
  const headers: Record<string, string> = {
    "x-forwarded-for": opts.ip ?? "10.0.1.1",
  };
  if (opts.cookie) headers.cookie = opts.cookie;
  if (method === "POST") headers["content-type"] = "application/json";
  const req = new Request(`https://crosscut.test/api/identity?${q.toString()}`, {
    method,
    headers,
    body: method === "POST" ? JSON.stringify(opts.body ?? {}) : undefined,
  });
  const res = await handleIdentity(req, { db, store, secret: SECRET, now: opts.now ?? 1_700_000_000_000 });
  const body = (await res.json()) as any;
  return { status: res.status, body, cookie: extractCookie(res), rawSetCookie: res.headers.get("set-cookie") ?? "" };
}

async function main() {
  console.log("WEB OYUNCU KİMLİĞİ, OTURUM, ASCII @HANDLE VE ODA İLERLEMESİ");

  // 1. GET op=me çerezsizken 0 DB / 0 Redis çağrısı yapar
  {
    const baseDb = memoryIdentityDb();
    const baseStore = memoryStore();
    let dbCalls = 0;
    let storeCalls = 0;
    const spyDb: IdentityDb = new Proxy(baseDb, {
      get(target, prop, recv) {
        dbCalls++;
        return Reflect.get(target, prop, recv);
      },
    });
    const spyStore: Store = new Proxy(baseStore, {
      get(target, prop, recv) {
        storeCalls++;
        return Reflect.get(target, prop, recv);
      },
    });
    const me = await idCall(spyDb, spyStore, "me");
    assert(me.status === 200 && me.body.authenticated === false && dbCalls === 0 && storeCalls === 0,
      "GET op=me çerezsizken 0 DB ve 0 Redis çağrısı yapar");
  }

  // 2 & 3. Paralel POST op=session aynı nonce -> tek player_id; farklı IP -> 409; süresi dolunca yeni kayıt
  {
    const db = memoryIdentityDb();
    const store = memoryStore();
    const now = Date.UTC(2026, 11, 4, 12, 0, 0);
    const [r1, r2] = await Promise.all([
      idCall(db, store, "session", { ip: "10.1.0.1", body: { client_nonce: "nonce_parallel_123456" }, now }),
      idCall(db, store, "session", { ip: "10.1.0.1", body: { client_nonce: "nonce_parallel_123456" }, now }),
    ]);
    assert(
      r1.status === 200 &&
        r2.status === 200 &&
        r1.body.player.id === r2.body.player.id &&
        db._debug.players.size === 1,
      "paralel aynı client_nonce tek player_id ve 0 yetim satır üretir"
    );

    const diffIp = await idCall(db, store, "session", {
      ip: "10.1.0.99",
      body: { client_nonce: "nonce_parallel_123456" },
      now: now + 1000,
    });
    assert(diffIp.status === 409, "aynı canlı client_nonce farklı IP'den 409 alır");

    const expired = await idCall(db, store, "session", {
      ip: "10.1.0.99",
      body: { client_nonce: "nonce_parallel_123456" },
      now: now + 20_000,
    });
    assert(
      expired.status === 200 &&
        expired.body.created === true &&
        expired.body.player.id !== r1.body.player.id &&
        db._debug.players.size === 2,
      "süresi dolan nonce lazy temizlenir ve yeni oyuncu açılır"
    );
  }

  // 4. Paralel @handle yarışı & büyük/küçük harf tekilliği
  {
    const db = memoryIdentityDb();
    const store = memoryStore();
    const now = Date.UTC(2026, 11, 4, 12, 0, 0);
    const s1 = await idCall(db, store, "session", { ip: "10.2.0.1", body: { client_nonce: "nonce_race_player_1111" }, now });
    const s2 = await idCall(db, store, "session", { ip: "10.2.0.2", body: { client_nonce: "nonce_race_player_2222" }, now });
    const [h1, h2] = await Promise.all([
      idCall(db, store, "handle-set", { ip: "10.2.0.1", cookie: s1.cookie, body: { handle: "FrameNomad" }, now }),
      idCall(db, store, "handle-set", { ip: "10.2.0.2", cookie: s2.cookie, body: { handle: "framenomad" }, now }),
    ]);
    const winsCount = [h1.status, h2.status].filter((s) => s === 200).length;
    const conflictCount = [h1.status, h2.status].filter((s) => s === 409).length;
    assert(winsCount === 1 && conflictCount === 1, "paralel aynı/case-variant @handle yarışında yalnızca 1 istek kazanır");
  }

  // 5. Katı ASCII @handle kuralları
  {
    assert(!validateHandle("ab").ok, "3 karakter altı reddedilir");
    assert(!validateHandle("abcdefghijklmnopqrs").ok, "18 karakter üstü reddedilir");
    assert(!validateHandle("EfeŞahin").ok && !validateHandle("İbrahim").ok && !validateHandle("efekı").ok, "Türkçe harfler reddedilir");
    assert(!validateHandle("FrаmeNomad").ok, "Kiril homoglyph (а) reddedilir");
    assert(!validateHandle(".frame").ok && !validateHandle("frame.").ok && !validateHandle("fra..me").ok, "baş/son nokta ve .. reddedilir");
    assert(!validateHandle("admin").ok && !validateHandle("CrossCut").ok && !validateHandle("deleted_12ab").ok, "ayrılmış kelimeler reddedilir");
    assert(validateHandle("Reel_Nomad.7").ok, "geçerli ASCII @handle kabul edilir");
    for (const okName of ["Picture", "EpicFilm", "Oscarpick", "Topic35", "Aquaman"]) {
      assert(validateHandle(okName).ok, `masum sinema adı kabul edilir: ${okName}`);
    }
    for (const badName of ["pic", "pic_123", "my.pic", "aq_99", "mr.aq", "amk_test", "siktir"]) {
      const r = validateHandle(badName);
      assert(!r.ok && r.code === "profanity", `hakaret/kısaltma reddedilir (${badName})`);
    }
    assert(!validateHandle("aq").ok, "2 harfli aq reddedilir");
    const curated = generateCuratedHandle(() => 0.1, 0);
    assert(validateHandle(curated).ok && !/\d/.test(curated), "ilk küratörlü isim sayısal spam içermez");
    assert(/^CC-[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{6}$/.test(generatePublicCode()), "public_code 0/O/1/I içermez");
  }

  // 6. Auto-assigned devamında cooldown yok; ilk özel isim sonrası 7 gün cooldown
  {
    const db = memoryIdentityDb();
    const store = memoryStore();
    const now = Date.UTC(2026, 11, 4, 12, 0, 0);
    const s = await idCall(db, store, "session", { ip: "10.3.0.1", body: { client_nonce: "nonce_cool_1234567890" }, now });
    const initialHandle = s.body.player.handle;
    const confirmAuto = await idCall(db, store, "handle-set", {
      ip: "10.3.0.1",
      cookie: s.cookie,
      body: { handle: initialHandle },
      now: now + 1000,
    });
    assert(
      confirmAuto.status === 200 &&
        confirmAuto.body.player.handleIsCustom === true &&
        confirmAuto.body.player.handleChangedAt === null,
      "auto_assigned ismi 'Devam Et' ile onaylamak 7 gün cooldown başlatmaz"
    );

    const firstCustom = await idCall(db, store, "handle-set", {
      ip: "10.3.0.1",
      cookie: s.cookie,
      body: { handle: "KubrickFan" },
      now: now + 2000,
    });
    assert(firstCustom.status === 200 && firstCustom.body.player.handleChangedAt !== null, "ilk özel @handle hemen alınır");

    const tooSoon = await idCall(db, store, "handle-set", {
      ip: "10.3.0.1",
      cookie: s.cookie,
      body: { handle: "LynchWatcher" },
      now: now + 3_000,
    });
    assert(tooSoon.status === 429 && tooSoon.body.code === "cooldown" && tooSoon.body.retryAfterMs > 0, "7 gün dolmadan 2. değişiklik reddedilir");

    const afterCooldown = await idCall(db, store, "handle-set", {
      ip: "10.3.0.1",
      cookie: s.cookie,
      body: { handle: "LynchWatcher" },
      now: now + 2000 + HANDLE_COOLDOWN_MS + 1000,
    });
    assert(afterCooldown.status === 200 && afterCooldown.body.player.handle === "LynchWatcher", "7 gün sonra değişiklik açılır");
    const audits = db._debug.audits.filter((a) => a.playerId === s.body.player.id && a.reason === "user_change");
    assert(audits.length === 2, "kullanıcı değişiklikleri handle_audit_log'a yazılır");
  }

  // 7. Legacy progress migration (30 cap, career_wins ayrımı, Lv.4, streak, idempotency, 7 gün penceresi)
  {
    const db = memoryIdentityDb();
    const store = memoryStore();
    const now = Date.UTC(2026, 11, 4, 12, 0, 0);
    const todayUtc = new Date(now).toISOString().slice(0, 10);
    const ed = currentEdition(new Date(now));
    const s = await idCall(db, store, "session", { ip: "10.4.0.1", body: { client_nonce: "nonce_leg_1234567890" }, now });

    const badInput = await idCall(db, store, "progress-sync", {
      ip: "10.4.0.1",
      cookie: s.cookie,
      body: { wins: -5, matches: 10, dailyStreak: 1, lastStreakDateUtc: todayUtc },
      now,
    });
    assert(badInput.status === 400, "negatif legacy girdi 400 ile reddedilir");

    const badType = await idCall(db, store, "progress-sync", {
      ip: "10.4.0.1",
      cookie: s.cookie,
      body: { wins: "10", matches: 10, dailyStreak: 1, lastStreakDateUtc: todayUtc },
      now,
    });
    const badDate = await idCall(db, store, "progress-sync", {
      ip: "10.4.0.1",
      cookie: s.cookie,
      body: { wins: 10, matches: 10, dailyStreak: 1, lastStreakDateUtc: "not-a-date" },
      now,
    });
    assert(badType.status === 400 && badDate.status === 400, "bozuk tip veya geçersiz tarih formatı 400 döner");

    // wins > matches kırpması: legacyMatchesClaimed >= legacyWinsClaimed olur
    const clampSess = await idCall(db, store, "session", { ip: "10.4.0.3", body: { client_nonce: "nonce_leg_clamp_1234" }, now });
    const clampRes = await idCall(db, store, "progress-sync", {
      ip: "10.4.0.3",
      cookie: clampSess.cookie,
      body: { wins: 25, matches: 10, dailyStreak: 2, lastStreakDateUtc: todayUtc },
      now,
    });
    assert(
      clampRes.status === 200 &&
        clampRes.body.player.legacyWinsClaimed === 25 &&
        clampRes.body.player.legacyMatchesClaimed === 25,
      "wins > matches gönderildiğinde legacyMatchesClaimed en az wins kadar kırpılır"
    );

    // Eski tarihli lastStreakDateUtc seri aktarımını sıfırlar
    const staleSess = await idCall(db, store, "session", { ip: "10.4.0.4", body: { client_nonce: "nonce_leg_stale_1234" }, now });
    const staleRes = await idCall(db, store, "progress-sync", {
      ip: "10.4.0.4",
      cookie: staleSess.cookie,
      body: { wins: 5, matches: 10, dailyStreak: 12, lastStreakDateUtc: "2026-11-20" },
      now,
    });
    assert(
      staleRes.status === 200 && staleRes.body.player.dailyStreak === 0,
      "eski tarihli lastStreakDateUtc seri aktarımında 0 olarak reddedilir"
    );

    const sync1 = await idCall(db, store, "progress-sync", {
      ip: "10.4.0.1",
      cookie: s.cookie,
      body: { wins: 999, matches: 999, dailyStreak: 9999, lastStreakDateUtc: todayUtc },
      now,
    });
    const p = sync1.body.player;
    assert(
      sync1.status === 200 &&
        sync1.body.alreadyImported === false &&
        p.legacyWinsClaimed === 30 &&
        p.legacyMatchesClaimed === 100 &&
        p.careerWins === 0 &&
        p.dailyStreak === ed &&
        calculateRank(effectiveWins(p)).level === 4 &&
        calculateRank(effectiveWins(p)).title === "Usta Yönetmen",
      "legacy wins 30'a kırpılır, career_wins kirletilmez, calculateRank Lv.4 Usta Yönetmen açılır"
    );

    const sync2 = await idCall(db, store, "progress-sync", {
      ip: "10.4.0.1",
      cookie: s.cookie,
      body: { wins: 30, matches: 50, dailyStreak: 5, lastStreakDateUtc: todayUtc },
      now: now + 1000,
    });
    assert(sync2.status === 200 && sync2.body.alreadyImported === true, "2. legacy aktarımı idempotenttir");

    // 7 gün penceresi dışı oyuncu
    const oldPlayer = await idCall(db, store, "session", { ip: "10.4.0.2", body: { client_nonce: "nonce_old_1234567890" }, now });
    const syncLate = await idCall(db, store, "progress-sync", {
      ip: "10.4.0.2",
      cookie: oldPlayer.cookie,
      body: { wins: 10, matches: 20, dailyStreak: 2, lastStreakDateUtc: todayUtc },
      now: now + 8 * 86_400_000,
    });
    assert(
      syncLate.status === 200 &&
        syncLate.body.alreadyImported === true &&
        syncLate.body.player.legacyWinsClaimed === 0,
      "hesap açılışından 7 gün sonra legacy aktarımı yapılmaz"
    );
  }

  // 8. Eşzamanlı özel/açık oda ilerleme limitleri (eşik, 3/pair/gün, 10/oyuncu/gün, idempotency)
  {
    const db = memoryIdentityDb();
    const store = memoryStore();
    const now = Date.UTC(2026, 11, 4, 12, 0, 0);
    const utcDay = "2026-12-04";
    const sA = await idCall(db, store, "session", { ip: "10.5.0.1", body: { client_nonce: "nonce_room_A_1234567" }, now });
    const sB = await idCall(db, store, "session", { ip: "10.5.0.2", body: { client_nonce: "nonce_room_B_1234567" }, now });
    const sC = await idCall(db, store, "session", { ip: "10.5.0.3", body: { client_nonce: "nonce_room_C_1234567" }, now });
    const sD = await idCall(db, store, "session", { ip: "10.5.0.4", body: { client_nonce: "nonce_room_D_1234567" }, now });
    const sE = await idCall(db, store, "session", { ip: "10.5.0.5", body: { client_nonce: "nonce_room_E_1234567" }, now });
    const pA = sA.body.player.id;
    const pB = sB.body.player.id;
    const pC = sC.body.player.id;
    const pD = sD.body.player.id;
    const pE = sE.body.player.id;

    const shortMatch = await db.recordMatchProgress({
      matchId: "m_short",
      queueType: "room_private",
      utcDay,
      winnerId: pA,
      loserId: pB,
      validMoves: 2,
      durationMs: 25_000,
      endedBy: "forfeit",
      now,
    });
    assert(!shortMatch.awarded && shortMatch.reason === "below_threshold", "<3 hamle oda maçı 0 ilerleme verir");

    const fastMatch = await db.recordMatchProgress({
      matchId: "m_fast",
      queueType: "room_public",
      utcDay,
      winnerId: pA,
      loserId: pB,
      validMoves: 4,
      durationMs: 10_000,
      endedBy: "line",
      now,
    });
    assert(!fastMatch.awarded && fastMatch.reason === "below_threshold", "<20 sn oda maçı 0 ilerleme verir");

    // Paralel 5 aynı çift maçı: yalnızca 3'ü ödül almalı
    const pairResults = await Promise.all(
      [1, 2, 3, 4, 5].map((i) =>
        db.recordMatchProgress({
          matchId: `m_pair_${i}`,
          queueType: "room_private",
          utcDay,
          winnerId: pA,
          loserId: pB,
          validMoves: 4,
          durationMs: 30_000,
          endedBy: "line",
          now,
        })
      )
    );
    const pairAwarded = pairResults.filter((r) => r.awarded).length;
    assert(pairAwarded === 3 && pairResults.some((r) => r.reason === "pair_cap"), "aynı çift için günde maks 3 oda galibiyeti sayılır");

    // Duplicate matchId idempotency
    const dup = await db.recordMatchProgress({
      matchId: "m_pair_1",
      queueType: "room_private",
      utcDay,
      winnerId: pA,
      loserId: pB,
      validMoves: 4,
      durationMs: 30_000,
      endedBy: "line",
      now,
    });
    assert(dup.alreadyRecorded === true, "aynı match_id iki kez sayılmaz");

    // Eşzamanlı (Promise.all) duplicate match_id idempotency testi
    const concBefore = (await db.getPlayerById(pA))!.player.careerWins;
    const concDups = await Promise.all([
      db.recordMatchProgress({
        matchId: "m_conc_dup",
        queueType: "quick",
        utcDay,
        winnerId: pA,
        loserId: pB,
        validMoves: 4,
        durationMs: 30_000,
        endedBy: "line",
        now,
      }),
      db.recordMatchProgress({
        matchId: "m_conc_dup",
        queueType: "quick",
        utcDay,
        winnerId: pA,
        loserId: pB,
        validMoves: 4,
        durationMs: 30_000,
        endedBy: "line",
        now,
      }),
    ]);
    const concAfter = (await db.getPlayerById(pA))!.player.careerWins;
    assert(
      concDups.filter((r) => !r.alreadyRecorded).length === 1 &&
        concDups.filter((r) => r.alreadyRecorded).length === 1 &&
        concAfter === concBefore + 1,
      "Promise.all ile eşzamanlı duplicate match_id yalnızca 1 kez sayılır"
    );

    // Farklı rakiplerle pA'yı günlük 10 tavana ulaştır (1 + 3 + 3 + 3 + 3 = 13 -> maks 10 awarded + daily_cap)
    const dailyResults = await Promise.all([
      ...[1, 2, 3].map((i) => db.recordMatchProgress({ matchId: `m_c_${i}`, queueType: "room_public", utcDay, winnerId: pA, loserId: pC, validMoves: 4, durationMs: 30_000, endedBy: "line", now })),
      ...[1, 2, 3].map((i) => db.recordMatchProgress({ matchId: `m_d_${i}`, queueType: "room_public", utcDay, winnerId: pA, loserId: pD, validMoves: 4, durationMs: 30_000, endedBy: "line", now })),
      ...[1, 2, 3].map((i) => db.recordMatchProgress({ matchId: `m_e_${i}`, queueType: "room_public", utcDay, winnerId: pA, loserId: pE, validMoves: 4, durationMs: 30_000, endedBy: "line", now })),
    ]);
    const recA = await db.getPlayerById(pA);
    assert(
      recA?.player.careerWins === 11 && dailyResults.some((r) => !r.awarded && r.reason === "daily_cap"),
      "günlük oda tavanı (10) dolunca daily_cap döner (hızlı maç dahil toplam 11)"
    );
  }

  // 9. Oturum iptali (revoke) + online 0 DB kuralı vs maç başı token_version kontrolü
  {
    const db = memoryIdentityDb();
    const store = memoryStore();
    const now = Date.UTC(2026, 11, 4, 12, 0, 0);
    const sA = await idCall(db, store, "session", { ip: "10.6.0.1", body: { client_nonce: "nonce_rev_A_12345678" }, now });
    const sB = await idCall(db, store, "session", { ip: "10.6.0.2", body: { client_nonce: "nonce_rev_B_12345678" }, now });

    // İki oyuncu online maç başlatır (maç başı DB okur)
    let getPlayerCalls = 0;
    const spyDb: IdentityDb = new Proxy(db, {
      get(target, prop, recv) {
        if (prop === "getPlayerById") getPlayerCalls++;
        return Reflect.get(target, prop, recv);
      },
    });
    const j1 = await handleOnline(
      new Request("https://crosscut.test/api/online?op=join", {
        method: "POST",
        headers: { "x-forwarded-for": "10.6.0.1", cookie: sA.cookie, "content-type": "application/json" },
        body: JSON.stringify({ mode: "CLASSIC" }),
      }),
      store,
      now,
      {},
      { identityDb: spyDb, sessionSecret: SECRET }
    );
    const j2 = await handleOnline(
      new Request("https://crosscut.test/api/online?op=join", {
        method: "POST",
        headers: { "x-forwarded-for": "10.6.0.2", cookie: sB.cookie, "content-type": "application/json" },
        body: JSON.stringify({ mode: "CLASSIC" }),
      }),
      store,
      now,
      {},
      { identityDb: spyDb, sessionSecret: SECRET }
    );
    const j2Json = (await j2.json()) as { status: string; matchId: string };
    assert(j1.status === 200 && j2Json.status === "matched" && getPlayerCalls === 2, "online maç başlangıcında DB token_version doğrulanır");

    // Canlı maç yoklaması 0 DB sorgusu yapar
    const beforeMatchCalls = getPlayerCalls;
    const mRes = await handleOnline(
      new Request(`https://crosscut.test/api/online?op=match&id=${j2Json.matchId}`, {
        method: "GET",
        headers: { "x-forwarded-for": "10.6.0.1", cookie: sA.cookie },
      }),
      store,
      now + 1000,
      {},
      { identityDb: spyDb, sessionSecret: SECRET }
    );
    assert(mRes.status === 200 && getPlayerCalls === beforeMatchCalls, "canlı online match yoklaması 0 DB sorgusu yapar");

    // Legacy pid online üretim modunda reddedilir
    const legacyPidRejected = await handleOnline(
      new Request("https://crosscut.test/api/online?op=join", {
        method: "POST",
        headers: { "x-forwarded-for": "10.6.0.3", "content-type": "application/json" },
        body: JSON.stringify({ pid: "a".repeat(32), mode: "CLASSIC" }),
      }),
      store,
      now,
      {},
      { identityDb: spyDb, sessionSecret: SECRET }
    );
    assert(legacyPidRejected.status === 401, "üretim modunda imzasız legacy pid reddedilir");

    // Revoke -> eski cookie hem /api/identity hem online maç başlangıcında 401 alır
    const rev = await idCall(db, store, "revoke", { ip: "10.6.0.1", cookie: sA.cookie, now: now + 2000 });
    assert(rev.status === 200 && rev.rawSetCookie.includes("Max-Age=0"), "revoke çerezi sıfırlar");

    const meAfter = await idCall(db, store, "me", { ip: "10.6.0.1", cookie: sA.cookie, now: now + 3000 });
    assert(meAfter.status === 401, "revoke sonrası eski cc_sid /api/identity?op=me'de 401 alır");

    const joinAfter = await handleOnline(
      new Request("https://crosscut.test/api/online?op=join", {
        method: "POST",
        headers: { "x-forwarded-for": "10.6.0.1", cookie: sA.cookie, "content-type": "application/json" },
        body: JSON.stringify({ mode: "CLASSIC" }),
      }),
      store,
      now + 3000,
      {},
      { identityDb: spyDb, sessionSecret: SECRET }
    );
    const roomCreateAfter = await handleOnline(
      new Request("https://crosscut.test/api/online?op=room-create", {
        method: "POST",
        headers: { "x-forwarded-for": "10.6.0.1", cookie: sA.cookie, "content-type": "application/json" },
        body: JSON.stringify({ mode: "CLASSIC", lane: "SEYIRCI", clock: 12 }),
      }),
      store,
      now + 3000,
      {},
      { identityDb: spyDb, sessionSecret: SECRET }
    );
    const roomJoinAfter = await handleOnline(
      new Request("https://crosscut.test/api/online?op=room-join", {
        method: "POST",
        headers: { "x-forwarded-for": "10.6.0.1", cookie: sA.cookie, "content-type": "application/json" },
        body: JSON.stringify({ code: "ABCDEF" }),
      }),
      store,
      now + 3000,
      {},
      { identityDb: spyDb, sessionSecret: SECRET }
    );
    assert(
      joinAfter.status === 401 && roomCreateAfter.status === 401 && roomJoinAfter.status === 401,
      "revoke sonrası eski cc_sid join, room-create ve room-join'de 401 alır"
    );
  }

  // 10. Atomik hesap silme & anonimleştirme
  {
    const db = memoryIdentityDb();
    const store = memoryStore();
    const now = Date.UTC(2026, 11, 4, 12, 0, 0);
    const s1 = await idCall(db, store, "session", { ip: "10.7.0.1", body: { client_nonce: "nonce_del_1_12345678" }, now });
    await idCall(db, store, "handle-set", { ip: "10.7.0.1", cookie: s1.cookie, body: { handle: "KubrickFan" }, now });
    const pid = s1.body.player.id as string;

    const del = await idCall(db, store, "delete", { ip: "10.7.0.1", cookie: s1.cookie, now: now + 1000 });
    assert(del.status === 200 && del.rawSetCookie.includes("Max-Age=0"), "delete başarılı ve çerezi temizler");

    const rec = await db.getPlayerById(pid);
    const anon = `deleted_${pid.replace(/-/g, "").slice(-12)}`;
    assert(
      rec !== null &&
        rec.deletedAt !== null &&
        rec.player.handle === anon &&
        rec.player.handleCanonical === anon &&
        db._debug.identities.filter((x) => x.playerId === pid).length === 0 &&
        db._debug.audits.some((a) => a.playerId === pid && a.reason === "account_deleted" && a.oldHandle === null),
      "delete hesabı anonimleştirir, kimlikleri siler ve PII'siz audit kaydı düşer"
    );

    // Regresyon: aynı dakikada oluşan iki hesap da silinebilir (UUID v7 ön eki zaman damgası; anonim ad rastgele kuyruktan türer)
    {
      const dbR = memoryIdentityDb();
      const stR = memoryStore();
      const t0 = Date.UTC(2026, 11, 4, 13, 0, 0);
      const r1 = await idCall(dbR, stR, "session", { ip: "10.7.1.1", body: { client_nonce: "nonce_reg_1_12345678" }, now: t0 });
      const r2 = await idCall(dbR, stR, "session", { ip: "10.7.1.2", body: { client_nonce: "nonce_reg_2_12345678" }, now: t0 });
      const d1 = await idCall(dbR, stR, "delete", { ip: "10.7.1.1", cookie: r1.cookie, now: t0 + 1000 });
      const d2 = await idCall(dbR, stR, "delete", { ip: "10.7.1.2", cookie: r2.cookie, now: t0 + 1000 });
      assert(d1.status === 200 && d2.status === 200, "aynı anda oluşan iki hesap da silinir (anonim ad çakışmaz)");
    }

    // Eski @handle serbest kalmış olmalı
    const s2 = await idCall(db, store, "session", { ip: "10.7.0.2", body: { client_nonce: "nonce_del_2_12345678" }, now: now + 2000 });
    const reclaim = await idCall(db, store, "handle-set", { ip: "10.7.0.2", cookie: s2.cookie, body: { handle: "KubrickFan" }, now: now + 2000 });
    assert(reclaim.status === 200, "silinen hesabın eski @handle'ı başka oyuncu tarafından alınabilir");
  }

  // 11. Redis & DB fail-closed / fail-open davranışı
  {
    const db = memoryIdentityDb();
    const brokenStore: Store = {
      ...memoryStore(),
      async incr() { throw new Error("redis-down"); },
    };
    const meOk = await idCall(db, brokenStore, "me");
    assert(meOk.status === 200 && meOk.body.authenticated === false, "Redis kapalıyken GET op=me fail-open çalışır");

    const sess503 = await idCall(db, brokenStore, "session", { body: { client_nonce: "nonce_redis_down_1234" } });
    const chk503 = await idCall(db, brokenStore, "handle-check", { query: { handle: "FrameNomad" } });
    assert(sess503.status === 503 && chk503.status === 503, "Redis kapalıyken yazma/check uçları fail-closed 503 döner");

    const workingDb = memoryIdentityDb();
    const validSess = await idCall(workingDb, memoryStore(), "session", { body: { client_nonce: "nonce_db_down_12345" } });
    const brokenDb: IdentityDb = {
      ...workingDb,
      async getPlayerById() { throw new Error("db-down"); },
    };
    const me503 = await idCall(brokenDb, memoryStore(), "me", { cookie: validSess.cookie });
    assert(me503.status === 503 && me503.body.error === "IDENTITY_UNAVAILABLE", "DB kapalıyken sahte oturum yerine 503 IDENTITY_UNAVAILABLE döner");

    let previewThrew = false;
    try {
      storeFromEnv({ VERCEL_ENV: "preview" });
    } catch (err) {
      previewThrew = err instanceof Error && err.message === "missing-redis-store";
    }
    const localOk = storeFromEnv({});
    assert(previewThrew && typeof localOk.get === "function", "VERCEL_ENV=preview Redis yokken fail-closed, yerelde bellek deposu açar");
  }

  // 12. Oda kodu URL ayıklama + QR matris testi
  {
    assert(extractRoomCode("https://crosscutgame.vercel.app/room/7k9p2a") === "7K9P2A", "tam /room/ URL'sinden 6 haneli kodu ayıklar");
    assert(extractRoomCode("https://crosscutgame.vercel.app/?oda=abc234&x=1") === "ABC234", "?oda= parametresinden kodu ayıklar");
    assert(extractRoomCode("  xy78mn ") === "XY78MN", "ham kodu temizler");
    const qr = encodeQrMatrix("https://crosscutgame.vercel.app/room/7K9P2A");
    assert(qr.length === 33 && qr[0].length === 33 && qr[0][0] === true && qr[3][3] === true && qr[0][32] === true, "yerel SVG QR üretici geçerli 33×33 matris üretir");
  }

  console.log(`\nWEB IDENTITY RESULT: ${passed}/${passed + failed} PASSED`);
  if (failed > 0) process.exit(1);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});

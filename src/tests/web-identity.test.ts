import { validateHandle, generateCuratedHandle, generatePublicCode, HANDLE_COOLDOWN_MS } from "../web/identity/shared/handle";
import { effectiveWins } from "../web/identity/shared/protocol";
import { memoryIdentityDb, type IdentityDb } from "../web/identity/server/db";
import { handleIdentity } from "../web/identity/server/handler";
import { createOtpEmailSender, normalizeEmail } from "../web/identity/server/email";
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

  // 1b. Bozuk %-kodlu cc_sid çerezi 503 vermez: oturumsuz sayılır ve çerez temizlenir (kullanıcı kilitli kalmaz)
  {
    const db = memoryIdentityDb();
    const store = memoryStore();
    for (const bad of ["cc_sid=%", "cc_sid=%E0%A4%A", "cc_sid=%ZZ"]) {
      const me = await idCall(db, store, "me", { cookie: bad });
      assert(me.status === 200 && me.body.authenticated === false, `bozuk çerez (${bad}) op=me'de 503 değil, oturumsuz döner`);
      const ses = await idCall(db, store, "session", { cookie: bad, body: { client_nonce: "bozukCerezNonce_0123456789" } });
      assert(ses.status === 200 && ses.body.authenticated === true, `bozuk çerez (${bad}) yeni misafir oturumunu engellemez`);
    }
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

    const quickForfeit = await db.recordMatchProgress({
      matchId: "m_quick_forfeit",
      queueType: "quick",
      utcDay,
      winnerId: pA,
      loserId: pB,
      validMoves: 0,
      durationMs: 500,
      endedBy: "forfeit",
      now,
    });
    assert(!quickForfeit.awarded && quickForfeit.reason === "below_threshold", "0 hamlelik hızlı maç (forfeit çiftliği) 0 ilerleme verir");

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
    const concBefore = (await db.getPlayerById(pC))!.player.careerWins;
    const concDups = await Promise.all([
      db.recordMatchProgress({
        matchId: "m_conc_dup",
        queueType: "quick",
        utcDay,
        winnerId: pC,
        loserId: pD,
        validMoves: 4,
        durationMs: 30_000,
        endedBy: "line",
        now,
      }),
      db.recordMatchProgress({
        matchId: "m_conc_dup",
        queueType: "quick",
        utcDay,
        winnerId: pC,
        loserId: pD,
        validMoves: 4,
        durationMs: 30_000,
        endedBy: "line",
        now,
      }),
    ]);
    const concAfter = (await db.getPlayerById(pC))!.player.careerWins;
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
      recA?.player.careerWins === 10 && dailyResults.some((r) => !r.awarded && r.reason === "daily_cap"),
      "günlük oda tavanı (10) dolunca daily_cap döner (pA için toplam 10)"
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

    assert(
      rec !== null && rec.player.careerMatches === 0 && rec.player.careerWins === 0 && rec.player.dailyStreak === 0,
      "delete kullanıcıya ait sayaçları da sıfırlar"
    );
    assert(
      db._debug.audits.filter((a) => a.playerId === pid).length === 1 &&
        !db._debug.audits.some((a) => a.playerId === pid && (a.newHandle === "KubrickFan" || a.oldHandle === "KubrickFan")),
      "delete eski handle_audit_log kayıtlarını temizler (yalnız PII'siz account_deleted kalır)"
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

    const badDir = await idCall(db, store, "profile-update", { ip: "10.7.0.2", cookie: s2.cookie, body: { favoriteDirector: "Director bullshit" }, now: now + 2100 });
    const goodDir = await idCall(db, store, "profile-update", { ip: "10.7.0.2", cookie: s2.cookie, body: { favoriteDirector: "Stanley Kubrick" }, now: now + 2200 });
    assert(badDir.status === 400 && badDir.body.error === "profanity", "profile-update küfürlü favoriteDirector girişini reddeder");
    assert(goodDir.status === 200 && goodDir.body.player.favoriteDirector === "Stanley Kubrick", "profile-update temiz favoriteDirector değerini kaydeder");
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

  // 13. Birleşik 6 haneli E-posta OTP, 3 senaryolu hesap sahiplenme, Bearer oturum, Apple JWT & 5 hatalı deneme kilidi
  {
    const db = memoryIdentityDb();
    const now = 1_750_000_000_000;
    let mockClock = now;
    const store = memoryStore(() => mockClock);
    const sentCodes = new Map<string, string>();
    const sendEmail = async ({ to, code }: { to: string; code: string }) => {
      sentCodes.set(to, code);
      return { sent: true as const, provider: "test" as const };
    };
    const callClaim = async (
      op: string,
      opts: {
        method?: "GET" | "POST";
        cookie?: string;
        bearer?: string;
        origin?: string;
        ip?: string;
        body?: Record<string, unknown>;
        nowOffsetMs?: number;
        appleSub?: string;
      } = {}
    ) => {
      mockClock = now + (opts.nowOffsetMs ?? 0);
      const m = opts.method ?? (op === "me" ? "GET" : "POST");
      const headers: Record<string, string> = { "x-forwarded-for": opts.ip ?? "10.9.0.1" };
      if (opts.cookie) headers.cookie = opts.cookie;
      if (opts.bearer) {
        headers.authorization = `Bearer ${opts.bearer}`;
        headers["x-client-platform"] = "native";
      }
      if (opts.origin) headers.origin = opts.origin;
      if (m === "POST") headers["content-type"] = "application/json";
      const req = new Request(`https://crosscut.test/api/identity?op=${op}`, {
        method: m,
        headers,
        body: m === "POST" ? JSON.stringify(opts.body ?? {}) : undefined,
      });
      const res = await handleIdentity(req, {
        db,
        store,
        secret: SECRET,
        now: now + (opts.nowOffsetMs ?? 0),
        sendEmail,
        verifyAppleToken: async () =>
          opts.appleSub ? { ok: true, sub: opts.appleSub } : { ok: false, reason: "signature" },
      });
      return { status: res.status, headers: res.headers, cookie: extractCookie(res), body: (await res.json()) as any };
    };

    // OPTIONS CORS (Capacitor iOS/Android izinli)
    const preflight = await handleIdentity(
      new Request("https://crosscut.test/api/identity?op=me", {
        method: "OPTIONS",
        headers: { origin: "capacitor://localhost" },
      }),
      { db, store, secret: SECRET, now }
    );
    assert(
      preflight.status === 204 && preflight.headers.get("access-control-allow-origin") === "capacitor://localhost",
      "Capacitor iOS origin CORS preflight 204 döner"
    );

    // Senaryo 1: Misafir -> Yeni E-posta OTP -> yerel ilerleme 1 kez aktarılır
    const guest = await callClaim("session", { body: { client_nonce: "nonce_claim_g1_12345" } });
    const startOk = await callClaim("email-start", {
      cookie: guest.cookie,
      body: { email: "Efe@Example.com", locale: "tr" },
    });
    const captured = sentCodes.get("efe@example.com") ?? "";
    assert(startOk.status === 200 && /^\d{6}$/.test(captured), "6 haneli sayısal e-posta OTP üretilip gönderildi");

    const startCooldown = await callClaim("email-start", {
      body: { email: "efe@example.com", locale: "tr" },
      nowOffsetMs: 5_000,
    });
    assert(startCooldown.status === 429 && startCooldown.body.error === "cooldown", "60 sn içinde ikinci OTP isteği cooldown ile durdurulur");

    const linkRes = await callClaim("email-verify", {
      cookie: guest.cookie,
      body: { email: "efe@example.com", code: captured, localMatches: 4 },
      nowOffsetMs: 6_000,
    });
    assert(
      linkRes.status === 200 && linkRes.body.status === "linked" && linkRes.body.player.id === guest.body.player.id && linkRes.body.player.accountTier === "verified",
      "Senaryo 1: Misafir oturumu e-posta OTP ile aynı UUID altında sahiplenildi"
    );

    const sync1 = await callClaim("progress-sync", {
      cookie: guest.cookie,
      body: { wins: 3, matches: 4, dailyStreak: 2, lastStreakDateUtc: "2026-12-04" },
      nowOffsetMs: 7_000,
    });
    assert(sync1.status === 200 && sync1.body.alreadyImported === false && effectiveWins(sync1.body.player) === 3, "Misafir ilerlemesi sahiplenilen hesaba aktarıldı");

    // Senaryo 2: Yeni cihazda (0 yerel maç) doğrudan aynı e-posta OTP ile sessiz giriş
    const s2Start = await callClaim("email-start", {
      body: { email: "efe@example.com", locale: "tr" },
      nowOffsetMs: 65_000,
    });
    const code2 = sentCodes.get("efe@example.com") ?? "";
    assert(s2Start.status === 200 && /^\d{6}$/.test(code2), "60 sn dolunca yeni OTP gönderilebilir");
    const s2Verify = await callClaim("email-verify", {
      body: { email: "efe@example.com", code: code2, localMatches: 0 },
      nowOffsetMs: 66_000,
    });
    assert(
      s2Verify.status === 200 && s2Verify.body.status === "signed_in" && s2Verify.body.player.id === guest.body.player.id,
      "Senaryo 2: 0 yerel maçlı cihazda mevcut hesaba sessiz geçiş yapılır"
    );

    // Senaryo 3: Yerel maç (>0) varken mevcut hesaba giriş -> onay kartı (ezme yok) -> onay sonrası geçer + Bearer token
    await callClaim("email-start", {
      body: { email: "efe@example.com", locale: "tr" },
      nowOffsetMs: 130_000,
    });
    const code3 = sentCodes.get("efe@example.com") ?? "";
    const s3Confirm = await callClaim("email-verify", {
      origin: "capacitor://localhost",
      body: { email: "efe@example.com", code: code3, localMatches: 5 },
      nowOffsetMs: 131_000,
    });
    assert(
      s3Confirm.status === 200 &&
        s3Confirm.body.status === "confirm_switch" &&
        typeof s3Confirm.body.switchToken === "string" &&
        s3Confirm.body.existingPlayer.handle === guest.body.player.handle,
      "Senaryo 3: Cihazda >0 yerel maç varsa otomatik ezme yapılmaz, switchToken ile onay kartı döner"
    );

    const s3Confirmed = await callClaim("email-verify", {
      origin: "capacitor://localhost",
      body: { confirmSwitch: true, switchToken: s3Confirm.body.switchToken },
      nowOffsetMs: 135_000,
    });
    const bearerTok = s3Confirmed.body.sessionToken as string;
    assert(
      s3Confirmed.status === 200 && s3Confirmed.body.status === "signed_in" && typeof bearerTok === "string" && bearerTok.startsWith("v1."),
      "Senaryo 3 onayından sonra Bearer sessionToken ile mevcut hesaba geçilir"
    );

    // Bearer token GET ?op=me doğrular
    const meBearer = await callClaim("me", { bearer: bearerTok, origin: "capacitor://localhost", nowOffsetMs: 136_000 });
    assert(meBearer.status === 200 && meBearer.body.player.id === guest.body.player.id, "iOS Bearer token GET ?op=me doğrular");

    // 5 hatalı OTP denemesinde kilitlenir; süresi dolan OTP reddedilir
    await callClaim("email-start", { body: { email: "lock@example.com", locale: "tr" }, nowOffsetMs: 200_000 });
    for (let i = 1; i <= 4; i++) {
      const bad = await callClaim("email-verify", {
        body: { email: "lock@example.com", code: "000000", localMatches: 0 },
        nowOffsetMs: 201_000 + i * 100,
      });
      assert(bad.status === 400 && bad.body.error === "bad-code", `Hatalı OTP #${i} 400 bad-code döner`);
    }
    const fifth = await callClaim("email-verify", {
      body: { email: "lock@example.com", code: "000000", localMatches: 0 },
      nowOffsetMs: 202_000,
    });
    const afterLock = await callClaim("email-verify", {
      body: { email: "lock@example.com", code: sentCodes.get("lock@example.com") ?? "111111", localMatches: 0 },
      nowOffsetMs: 203_000,
    });
    assert(fifth.status === 429 && fifth.body.error === "locked" && afterLock.status === 410, "5. hatalı denemede OTP kilitlenir ve silinir");

    // Apple Sign-In native Bearer bağlantısı ve op=delete sonrası ANINDA 401 iptali
    const appleAuth = await callClaim("apple-auth", {
      origin: "capacitor://localhost",
      appleSub: "apple_user_sub_001",
      body: { identityToken: "mock.apple.jwt", nonce: "n".repeat(32), localMatches: 0 },
      nowOffsetMs: 210_000,
    });
    const appleBearer = appleAuth.body.sessionToken as string;
    const appleDel = await callClaim("delete", {
      origin: "capacitor://localhost",
      bearer: appleBearer,
      nowOffsetMs: 211_000,
    });
    const meAfterDel = await callClaim("me", {
      origin: "capacitor://localhost",
      bearer: appleBearer,
      nowOffsetMs: 212_000,
    });
    assert(appleAuth.status === 200 && appleDel.status === 200 && meAfterDel.status === 401, "Apple auth ve delete sonrası eski Bearer token anında 401 döner");
  }

  // 14. Resend Idempotency-Key + 5xx retry / 4xx no-retry + App Review sabit test OTP
  console.log("\n14. Resend İdempotency, Retry & App Review Test OTP:");
  {
    let reqCalls = 0;
    let capturedHeaders: Record<string, string> = {};
    let capturedFrom = "";
    const senderRetryOk = createOtpEmailSender(
      { RESEND_API_KEY: "re_test_key" },
      (async (_url, init) => {
        reqCalls++;
        capturedHeaders = (init?.headers ?? {}) as Record<string, string>;
        const parsed = JSON.parse(String(init?.body ?? "{}")) as { from?: string };
        capturedFrom = parsed.from ?? "";
        if (reqCalls === 1) {
          return new Response("upstream error", { status: 503 });
        }
        return new Response(JSON.stringify({ id: "email_resend_123" }), {
          status: 200,
          headers: { "content-type": "application/json" },
        });
      }) as typeof fetch,
      async () => {}
    );
    const retryRes = await senderRetryOk({
      to: "owner@example.com",
      code: "654321",
      locale: "tr",
      idempotencyKey: "otp-abc-123",
    });
    assert(
      retryRes.sent === true &&
        retryRes.provider === "resend" &&
        retryRes.id === "email_resend_123" &&
        reqCalls === 2 &&
        capturedHeaders["Idempotency-Key"] === "otp-abc-123" &&
        capturedFrom === "Crosscut <onboarding@resend.dev>",
      "Resend 503'te 1 kez retry yapar, Idempotency-Key ve varsayılan onboarding@resend.dev gönderir"
    );

    let err422Calls = 0;
    const sender4xxStop = createOtpEmailSender(
      { RESEND_API_KEY: "re_test_key" },
      (async () => {
        err422Calls++;
        return new Response("validation_error", { status: 422 });
      }) as typeof fetch,
      async () => {}
    );
    const stopRes = await sender4xxStop({
      to: "bad@example.com",
      code: "111222",
      locale: "en",
      idempotencyKey: "otp-422-1",
    });
    assert(
      stopRes.sent === false && stopRes.reason === "provider_error" && err422Calls === 1,
      "Resend kalıcı 4xx (422) hatasında tekrar deneme yapmaz"
    );

    const dbR = memoryIdentityDb();
    const stR = memoryStore();
    let externalSendCount = 0;
    const reviewStartRes = await handleIdentity(
      new Request("https://crosscutgame.vercel.app/api/identity?op=email-start", {
        method: "POST",
        headers: { "content-type": "application/json", "x-forwarded-for": "198.51.100.77" },
        body: JSON.stringify({ email: "review@crosscutgame.app", locale: "en" }),
      }),
      {
        db: dbR,
        store: stR,
        secret: SECRET,
        now: 1_764_950_000_000,
        env: { REVIEW_TEST_EMAIL: "review@crosscutgame.app", REVIEW_TEST_OTP: "246810" },
        sendEmail: async () => {
          externalSendCount++;
          return { sent: true, provider: "test" };
        },
      }
    );
    const reviewVerifyRes = await handleIdentity(
      new Request("https://crosscutgame.vercel.app/api/identity?op=email-verify", {
        method: "POST",
        headers: { "content-type": "application/json", "x-forwarded-for": "198.51.100.77" },
        body: JSON.stringify({ email: "review@crosscutgame.app", code: "246810", localMatches: 0 }),
      }),
      {
        db: dbR,
        store: stR,
        secret: SECRET,
        now: 1_764_950_001_000,
        env: { REVIEW_TEST_EMAIL: "review@crosscutgame.app", REVIEW_TEST_OTP: "246810" },
      }
    );
    const rvJson = (await reviewVerifyRes.json()) as { status?: string; created?: boolean };
    assert(
      reviewStartRes.status === 200 &&
        externalSendCount === 0 &&
        reviewVerifyRes.status === 200 &&
        rvJson.status === "linked" &&
        rvJson.created === true,
      "App Review test hesabı harici e-posta atmadan sabit 6 haneli OTP ile doğrulanır"
    );

    const meNoEmail = await handleIdentity(new Request("https://crosscutgame.vercel.app/api/identity?op=me"), {
      db: dbR,
      store: stR,
      secret: SECRET,
      env: {},
    });
    const meSandboxOnly = await handleIdentity(new Request("https://crosscutgame.vercel.app/api/identity?op=me"), {
      db: dbR,
      store: stR,
      secret: SECRET,
      env: { RESEND_API_KEY: "re_test_key" },
    });
    const meOnboardingFrom = await handleIdentity(new Request("https://crosscutgame.vercel.app/api/identity?op=me"), {
      db: dbR,
      store: stR,
      secret: SECRET,
      env: { RESEND_API_KEY: "re_test_key", EMAIL_FROM: "Crosscut <onboarding@resend.dev>" },
    });
    const meWithCustomDomain = await handleIdentity(new Request("https://crosscutgame.vercel.app/api/identity?op=me"), {
      db: dbR,
      store: stR,
      secret: SECRET,
      env: { RESEND_API_KEY: "re_test_key", EMAIL_FROM: "Crosscut <noreply@mail.crosscutgame.com>" },
    });
    const meNoJson = (await meNoEmail.json()) as { emailOtpEnabled?: boolean };
    const meSandboxJson = (await meSandboxOnly.json()) as { emailOtpEnabled?: boolean };
    const meOnboardingJson = (await meOnboardingFrom.json()) as { emailOtpEnabled?: boolean };
    const meCustomJson = (await meWithCustomDomain.json()) as { emailOtpEnabled?: boolean };
    assert(
      meNoJson.emailOtpEnabled === false &&
        meSandboxJson.emailOtpEnabled === false &&
        meOnboardingJson.emailOtpEnabled === false &&
        meCustomJson.emailOtpEnabled === true,
      "GET ?op=me özel EMAIL_FROM domaini yoksa emailOtpEnabled=false, varsa true döner"
    );

    // Paket 2: Capability flags (googleAuthEnabled, appleAuthEnabled=false) + Google OAuth 2.0 + CSRF state + 3 Senaryo
    const gDb = memoryIdentityDb();
    const gSt = memoryStore();
    const gNow = 1_765_000_000_000;
    const gEnv = { GOOGLE_CLIENT_ID: "test-google-client.apps.googleusercontent.com", GOOGLE_CLIENT_SECRET: "test-google-secret" };

    const meDisabled = (await (await handleIdentity(new Request("https://crosscutgame.vercel.app/api/identity?op=me"), { db: gDb, store: gSt, secret: SECRET, now: gNow, env: {} })).json()) as {
      googleAuthEnabled?: boolean;
      appleAuthEnabled?: boolean;
    };
    const meEnabled = (await (await handleIdentity(new Request("https://crosscutgame.vercel.app/api/identity?op=me"), { db: gDb, store: gSt, secret: SECRET, now: gNow, env: gEnv })).json()) as {
      googleAuthEnabled?: boolean;
      appleAuthEnabled?: boolean;
    };
    assert(
      meDisabled.googleAuthEnabled === false &&
        meDisabled.appleAuthEnabled === false &&
        meEnabled.googleAuthEnabled === true &&
        meEnabled.appleAuthEnabled === false,
      "GET ?op=me googleAuthEnabled env varsa true yoksa false, web appleAuthEnabled daima false döner"
    );

    const gStartOff = await handleIdentity(new Request("https://crosscutgame.vercel.app/api/identity?op=google-start"), {
      db: gDb,
      store: gSt,
      secret: SECRET,
      now: gNow,
      env: {},
    });
    assert(gStartOff.status === 503, "GOOGLE_CLIENT_ID yoksa google-start 503 döner");

    // 1. Misafir oturumu aç + Google OAuth Senaryo 1 (yeni Google hesabı -> mevcut misafire bağlanır)
    const gSess1 = await handleIdentity(
      new Request("https://crosscutgame.vercel.app/api/identity?op=session", {
        method: "POST",
        headers: { "content-type": "application/json", "x-forwarded-for": "198.51.100.81" },
        body: JSON.stringify({ client_nonce: "g_guest_nonce_1234567890" }),
      }),
      { db: gDb, store: gSt, secret: SECRET, now: gNow, env: gEnv }
    );
    const sid1 = (gSess1.headers.get("set-cookie") || "").split(";")[0];

    const gStartOn = await handleIdentity(
      new Request("https://crosscutgame.vercel.app/api/identity?op=google-start&localMatches=0&returnTo=%2Fprofile", {
        headers: { cookie: sid1 },
      }),
      { db: gDb, store: gSt, secret: SECRET, now: gNow, env: gEnv }
    );
    const gLoc = gStartOn.headers.get("location") || "";
    const gStateCookie = (gStartOn.headers.get("set-cookie") || "").split(";")[0];
    const gStateVal = new URL(gLoc).searchParams.get("state") || "";
    assert(
      gStartOn.status === 302 &&
        gLoc.startsWith("https://accounts.google.com/o/oauth2/v2/auth") &&
        gStateCookie.startsWith("cc_gstate=") &&
        gStateVal.length >= 16,
      "google-start 302 OAuth URL'sine ve HttpOnly cc_gstate CSRF çerezine yönlendirir"
    );

    // CSRF state uyuşmazlığı reddedilir
    const csrfBad = await handleIdentity(
      new Request(`https://crosscutgame.vercel.app/api/identity?op=google-callback&code=abc&state=wrong_state`, {
        headers: { cookie: `${sid1}; ${gStateCookie}` },
      }),
      {
        db: gDb,
        store: gSt,
        secret: SECRET,
        now: gNow,
        env: gEnv,
        exchangeGoogleCode: async () => ({ ok: true, sub: "google-sub-001", emailVerified: true }),
      }
    );
    assert(csrfBad.status === 403, "google-callback CSRF state uyuşmazlığında 403 döner");

    // Senaryo 1 başarı: mevcut misafir oturumuna bağlanır
    const cb1 = await handleIdentity(
      new Request(`https://crosscutgame.vercel.app/api/identity?op=google-callback&code=ok1&state=${encodeURIComponent(gStateVal)}`, {
        headers: { cookie: `${sid1}; ${gStateCookie}` },
      }),
      {
        db: gDb,
        store: gSt,
        secret: SECRET,
        now: gNow,
        env: gEnv,
        exchangeGoogleCode: async () => ({ ok: true, sub: "google-sub-001", emailVerified: true }),
      }
    );
    const cb1Loc = cb1.headers.get("location") || "";
    const cb1Cookies = cb1.headers.getSetCookie();
    const linkedSid = (cb1Cookies.find((c) => c.startsWith("cc_sid=")) || "").split(";")[0];
    const linkedPlayer = (await (
      await handleIdentity(new Request("https://crosscutgame.vercel.app/api/identity?op=me", { headers: { cookie: linkedSid } }), {
        db: gDb,
        store: gSt,
        secret: SECRET,
        now: gNow,
        env: gEnv,
      })
    ).json()) as { player?: { accountTier?: string; linkedProviders?: string[] } };
    assert(
      cb1.status === 302 &&
        cb1Loc.endsWith("/profile#google-status=linked") &&
        linkedPlayer.player?.accountTier === "verified" &&
        Boolean(linkedPlayer.player?.linkedProviders?.includes("google")),
      "Google Senaryo 1: yeni Google hesabı mevcut misafire bağlanır ve linkedProviders içinde google görünür"
    );

    // Bağlı hesaba 2 maç işleyelim ki Senaryo 3 existingMatches > 0 test edilebilsin
    const p1Id = ((await gSess1.json()) as { player: { id: string } }).player.id;
    const dummyP2 = gDb._debug.players.get(p1Id)!;
    dummyP2.careerMatches = 2;

    // Senaryo 2: 0 maçlı yeni misafir aynı Google hesabına girerse sessizce geçiş yapar
    const gStartZero = await handleIdentity(
      new Request("https://crosscutgame.vercel.app/api/identity?op=google-start&localMatches=0"),
      { db: gDb, store: gSt, secret: SECRET, now: gNow, env: gEnv }
    );
    const stateZero = new URL(gStartZero.headers.get("location") || "").searchParams.get("state") || "";
    const cookieZero = (gStartZero.headers.get("set-cookie") || "").split(";")[0];
    const cbZero = await handleIdentity(
      new Request(`https://crosscutgame.vercel.app/api/identity?op=google-callback&code=ok2&state=${encodeURIComponent(stateZero)}`, {
        headers: { cookie: cookieZero },
      }),
      {
        db: gDb,
        store: gSt,
        secret: SECRET,
        now: gNow,
        env: gEnv,
        exchangeGoogleCode: async () => ({ ok: true, sub: "google-sub-001", emailVerified: true }),
      }
    );
    assert(cbZero.status === 302 && (cbZero.headers.get("location") || "").endsWith("/profile#google-status=signed_in"), "Google Senaryo 2: 0 maçlı misafir sessizce mevcut Google hesabına geçer");

    // Senaryo 3: Cihazda 3 misafir maçı varken varolan Google hesabına girilirse sessiz ezme YASAK -> confirm_switch + google-confirm-switch
    const gStartSwitch = await handleIdentity(
      new Request("https://crosscutgame.vercel.app/api/identity?op=google-start&localMatches=3"),
      { db: gDb, store: gSt, secret: SECRET, now: gNow, env: gEnv }
    );
    const stateSwitch = new URL(gStartSwitch.headers.get("location") || "").searchParams.get("state") || "";
    const cookieSwitch = (gStartSwitch.headers.get("set-cookie") || "").split(";")[0];
    const cbSwitch = await handleIdentity(
      new Request(`https://crosscutgame.vercel.app/api/identity?op=google-callback&code=ok3&state=${encodeURIComponent(stateSwitch)}`, {
        headers: { cookie: cookieSwitch },
      }),
      {
        db: gDb,
        store: gSt,
        secret: SECRET,
        now: gNow,
        env: gEnv,
        exchangeGoogleCode: async () => ({ ok: true, sub: "google-sub-001", emailVerified: true }),
      }
    );
    const switchLoc = cbSwitch.headers.get("location") || "";
    const hashIdx = switchLoc.indexOf("#google-switch=");
    const switchData = hashIdx >= 0 ? (JSON.parse(decodeURIComponent(switchLoc.slice(hashIdx + "#google-switch=".length))) as { switchToken?: string; localMatches?: number }) : {};
    assert(
      cbSwitch.status === 302 &&
        hashIdx > 0 &&
        Boolean(switchData.switchToken) &&
        switchData.localMatches === 3 &&
        !cbSwitch.headers.getSetCookie().some((c) => c.startsWith("cc_sid=")),
      "Google Senaryo 3: cihazda misafir maçı varken sessiz ezme yapılmaz, onay fragmenti döner"
    );

    const confirmSw = await handleIdentity(
      new Request("https://crosscutgame.vercel.app/api/identity?op=google-confirm-switch", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ switchToken: switchData.switchToken }),
      }),
      { db: gDb, store: gSt, secret: SECRET, now: gNow, env: gEnv }
    );
    const confirmSwBody = (await confirmSw.json()) as { status?: string; player?: { id?: string } };
    assert(
      confirmSw.status === 200 && confirmSwBody.status === "signed_in" && confirmSwBody.player?.id === p1Id,
      "POST ?op=google-confirm-switch geçerli switchToken ile hesaba geçişi tamamlar"
    );
  }

  // 14. Hesap bağlama güvenlik sertleştirmesi (OTP yarışı, hız sınırları, tek kullanımlık switchToken, Apple nonce, CORS, sunucu tarafı misafir verisi)
  {
    const db = memoryIdentityDb();
    const t0 = 1_760_000_000_000;
    let clock = t0;
    const store = memoryStore(() => clock);
    const sent = new Map<string, string>();
    const sendEmail = async ({ to, code }: { to: string; code: string }) => {
      sent.set(to, code);
      return { sent: true as const, provider: "test" as const };
    };
    const c14 = async (
      op: string,
      o: {
        cookie?: string;
        ip?: string;
        origin?: string;
        body?: Record<string, unknown>;
        at?: number;
        env?: Record<string, string | undefined>;
        method?: "GET" | "POST" | "OPTIONS";
        appleSub?: string;
      } = {}
    ) => {
      clock = t0 + (o.at ?? 0);
      const m = o.method ?? (op === "me" ? "GET" : "POST");
      const headers: Record<string, string> = { "x-forwarded-for": o.ip ?? "10.14.0.1" };
      if (o.cookie) headers.cookie = o.cookie;
      if (o.origin) headers.origin = o.origin;
      if (m === "POST") headers["content-type"] = "application/json";
      const res = await handleIdentity(
        new Request(`https://crosscut.test/api/identity?op=${op}`, {
          method: m,
          headers,
          body: m === "POST" ? JSON.stringify(o.body ?? {}) : undefined,
        }),
        {
          db,
          store,
          secret: SECRET,
          now: t0 + (o.at ?? 0),
          sendEmail,
          env: o.env ?? {},
          verifyAppleToken: async () => (o.appleSub ? { ok: true, sub: o.appleSub } : { ok: false, reason: "signature" }),
        }
      );
      let body: any = null;
      try { body = await res.json(); } catch { body = null; }
      return { status: res.status, headers: res.headers, cookie: extractCookie(res), body };
    };

    // 14a. Paralel yanlış OTP tahminleri toplamda en fazla 4 kez "bad-code" alır (yarış sayacı aşamaz)
    await c14("email-start", { body: { email: "race@example.com", locale: "en" } });
    const raceResults = await Promise.all(
      Array.from({ length: 25 }, (_, i) =>
        c14("email-verify", { ip: `10.14.1.${i + 1}`, body: { email: "race@example.com", code: "000000", localMatches: 0 }, at: 1_000 })
      )
    );
    const badCodeCount = raceResults.filter((r) => r.status === 400 && r.body?.error === "bad-code").length;
    assert(badCodeCount <= 4, `25 paralel yanlış OTP tahmininde en fazla 4'ü bad-code alır (alınan: ${badCodeCount})`);

    // 14b. email-verify IP başı hız sınırı
    let rateHit = 0;
    let passedThrough = 0;
    for (let i = 0; i < 60; i++) {
      const r = await c14("email-verify", { ip: "10.14.2.2", body: { email: `x${i}@example.com`, code: "123456", localMatches: 0 }, at: 2_000 });
      if (r.status === 429 && r.body?.error === "rate") rateHit++;
      else passedThrough++;
    }
    assert(rateHit > 0 && passedThrough <= 30, `email-verify tek IP'den 60 denemede hız sınırına çarpar (geçen: ${passedThrough})`);

    // 14c. Yeni kod isteyerek sayaç sıfırlama engellenir: aynı e-postaya toplam 10 yanlış tahminden sonra doğru kod bile kilitlidir
    const target = "burn@example.com";
    for (let cycle = 0; cycle < 3; cycle++) {
      await c14("email-start", { ip: `10.14.3.${cycle + 1}`, body: { email: target, locale: "en" }, at: 10_000 + cycle * 70_000 });
      for (let g = 0; g < 5; g++) {
        await c14("email-verify", {
          ip: `10.14.4.${cycle * 5 + g + 1}`,
          body: { email: target, code: "000000", localMatches: 0 },
          at: 10_500 + cycle * 70_000 + g * 100,
        });
      }
    }
    await c14("email-start", { ip: "10.14.3.9", body: { email: target, locale: "en" }, at: 10_000 + 3 * 70_000 });
    const goodAfterBurn = await c14("email-verify", {
      ip: "10.14.4.99",
      body: { email: target, code: sent.get(target) ?? "111111", localMatches: 0 },
      at: 10_500 + 3 * 70_000,
    });
    assert(goodAfterBurn.status === 429, `10+ yanlış tahminden sonra aynı e-posta saatlik kilitlenir (durum: ${goodAfterBurn.status})`);

    // 14d. Sunucu tarafı misafir verisi ve tek kullanımlık switchToken
    // Mevcut doğrulanmış hesap E: e-posta ile bağlı, eski ilerleme aktarılmış
    const gE = await c14("session", { ip: "10.14.5.1", body: { client_nonce: "nonce_e_000000000001" }, at: 300_000 });
    await c14("email-start", { ip: "10.14.5.1", cookie: gE.cookie, body: { email: "existing@example.com", locale: "en" }, at: 301_000 });
    await c14("email-verify", { ip: "10.14.5.1", cookie: gE.cookie, body: { email: "existing@example.com", code: sent.get("existing@example.com") ?? "", localMatches: 0 }, at: 302_000 });
    await c14("progress-sync", { ip: "10.14.5.1", cookie: gE.cookie, body: { wins: 3, matches: 5, dailyStreak: 0, lastStreakDateUtc: null }, at: 303_000 });

    // Misafir A: sunucuda gerçek online maçı var, istemci yerel maç sayısını 0 bildiriyor
    const gA = await c14("session", { ip: "10.14.5.2", body: { client_nonce: "nonce_a_000000000002" }, at: 310_000 });
    const gB = await c14("session", { ip: "10.14.5.3", body: { client_nonce: "nonce_b_000000000003" }, at: 311_000 });
    await db.recordMatchProgress({
      matchId: "aaaaaaaaaaaaaaaa",
      queueType: "quick",
      utcDay: "2025-10-09",
      winnerId: gA.body.player.id,
      loserId: gB.body.player.id,
      validMoves: 6,
      durationMs: 60_000,
      endedBy: "line",
      now: t0 + 312_000,
    });
    await c14("email-start", { ip: "10.14.5.2", body: { email: "existing@example.com", locale: "en" }, at: 380_000 });
    const sw = await c14("email-verify", {
      ip: "10.14.5.2",
      cookie: gA.cookie,
      body: { email: "existing@example.com", code: sent.get("existing@example.com") ?? "", localMatches: 0 },
      at: 381_000,
    });
    assert(sw.status === 200 && sw.body.status === "confirm_switch", `sunucuda maçı olan misafir, istemci 0 dese bile sessizce ezilmez, onay ister (durum: ${sw.body?.status})`);

    if (sw.body?.switchToken) {
      const first = await c14("email-verify", { ip: "10.14.5.4", origin: "capacitor://localhost", body: { confirmSwitch: true, switchToken: sw.body.switchToken }, at: 382_000 });
      const replay = await c14("email-verify", { ip: "10.14.5.5", origin: "capacitor://localhost", body: { confirmSwitch: true, switchToken: sw.body.switchToken }, at: 383_000 });
      assert(first.status === 200 && replay.status === 401, `switchToken tek kullanımlıktır, tekrar oynatma 401 alır (ilk: ${first.status}, tekrar: ${replay.status})`);
    }

    // 14e. apple-auth: nonce zorunlu, tek kullanımlık, IP başı hız sınırı
    const noNonce = await c14("apple-auth", { ip: "10.14.6.1", appleSub: "apple_sub_14", body: { identityToken: "mock.apple.jwt", localMatches: 0 }, at: 400_000 });
    assert(noNonce.status === 400 && noNonce.body?.error === "nonce-required", `apple-auth nonce olmadan 400 nonce-required döner (durum: ${noNonce.status})`);

    const singleUseNonce = "single_use_apple_nonce_000000000001";
    const appleFirst = await c14("apple-auth", { ip: "10.14.6.3", origin: "capacitor://localhost", appleSub: "apple_sub_once", body: { identityToken: "mock.apple.jwt", nonce: singleUseNonce, localMatches: 0 }, at: 400_200 });
    const appleReplay = await c14("apple-auth", { ip: "10.14.6.4", origin: "capacitor://localhost", appleSub: "apple_sub_once", body: { identityToken: "mock.apple.jwt", nonce: singleUseNonce, localMatches: 0 }, at: 400_400 });
    assert(appleFirst.status === 200 && appleReplay.status === 401 && appleReplay.body?.error === "apple-nonce-reused", `apple-auth aynı nonce tekrarında 401 apple-nonce-reused döner (${appleFirst.status}/${appleReplay.status})`);

    let appleRate = 0;
    for (let i = 0; i < 40; i++) {
      const r = await c14("apple-auth", { ip: "10.14.6.2", appleSub: `apple_sub_rl_${i}`, body: { identityToken: "mock.apple.jwt", nonce: `rl_nonce_${String(i).padStart(20, "0")}`, localMatches: 0 }, at: 401_000 });
      if (r.status === 429) appleRate++;
    }
    assert(appleRate > 0, "apple-auth tek IP'den 40 denemede hız sınırına çarpar");

    // 14e-2. Web origin'i veya origin'siz istek x-client-platform: native taklidiyle sessionToken sızdıramaz
    const spoofReq = new Request("https://crosscutgame.vercel.app/api/identity?op=session", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        origin: "https://crosscutgame.vercel.app",
        "x-client-platform": "native",
        "x-forwarded-for": "10.14.6.6",
      },
      body: JSON.stringify({ client_nonce: "nonce_web_spoof_000002" }),
    });
    const spoofRes = await handleIdentity(spoofReq, { db, store, secret: SECRET, now: t0 + 403_000, env: { VERCEL_ENV: "production" } });
    const spoofBody = (await spoofRes.json()) as { authenticated?: boolean; sessionToken?: string };
    const noOriginSpoofReq = new Request("https://crosscutgame.vercel.app/api/identity?op=session", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-client-platform": "native",
        "x-forwarded-for": "10.14.6.7",
      },
      body: JSON.stringify({ client_nonce: "nonce_web_spoof_000003" }),
    });
    const noOriginSpoofRes = await handleIdentity(noOriginSpoofReq, { db, store, secret: SECRET, now: t0 + 404_000, env: { VERCEL_ENV: "production" } });
    const noOriginSpoofBody = (await noOriginSpoofRes.json()) as { authenticated?: boolean; sessionToken?: string };
    assert(
      spoofRes.status === 200 &&
        spoofBody.authenticated === true &&
        spoofBody.sessionToken === undefined &&
        noOriginSpoofRes.status === 200 &&
        noOriginSpoofBody.authenticated === true &&
        noOriginSpoofBody.sessionToken === undefined,
      "Web veya origin'siz istek x-client-platform: native başlığı gönderse bile sessionToken alamaz"
    );

    // 14f. CORS: üretimde yalnızca Capacitor/uygulama origin'i; localhost ve 127.0.0.1 yalnızca geliştirmede
    const prodEnv = { VERCEL_ENV: "production" };
    const devOrigin = await c14("session", { ip: "10.14.7.1", origin: "http://localhost:3000", env: prodEnv, body: { client_nonce: "nonce_cors_00000000001" }, at: 500_000 });
    const nativeOrigin = await c14("session", { ip: "10.14.7.2", origin: "capacitor://localhost", env: prodEnv, body: { client_nonce: "nonce_cors_00000000002" }, at: 501_000 });
    const devOk = await c14("session", { ip: "10.14.7.3", origin: "http://localhost:3000", env: { VERCEL_ENV: "development" }, body: { client_nonce: "nonce_cors_00000000003" }, at: 502_000 });
    assert(devOrigin.status === 403 && nativeOrigin.status === 200 && devOk.status === 200, `üretimde http://localhost origin reddedilir, Capacitor ve geliştirme izinli (${devOrigin.status}/${nativeOrigin.status}/${devOk.status})`);
  }

  {
    console.log("\n15. Apple kimlik jetonu doğrulayıcısı (RS256, JWKS, nonce):");
    const { createAppleTokenVerifier } = await import("../web/identity/server/appleJwt");
    const kp = await crypto.subtle.generateKey(
      { name: "RSASSA-PKCS1-v1_5", modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: "SHA-256" },
      true,
      ["sign", "verify"]
    );
    const pub = (await crypto.subtle.exportKey("jwk", kp.publicKey)) as JsonWebKey;
    const b64u = (b: ArrayBuffer | Uint8Array) =>
      Buffer.from(b instanceof Uint8Array ? b : new Uint8Array(b)).toString("base64url");
    const enc = (o: unknown) => Buffer.from(JSON.stringify(o)).toString("base64url");
    const nowS = 1_760_000_000;
    const mk = async (claims: Record<string, unknown>) => {
      const head = enc({ alg: "RS256", kid: "k1" });
      const pl = enc({ iss: "https://appleid.apple.com", aud: "com.crosscutgame.app", sub: "001.abc", exp: nowS + 600, ...claims });
      const sig = await crypto.subtle.sign("RSASSA-PKCS1-v1_5", kp.privateKey, new TextEncoder().encode(`${head}.${pl}`));
      return `${head}.${pl}.${b64u(sig)}`;
    };
    const realFetch = globalThis.fetch;
    globalThis.fetch = (async () =>
      new Response(JSON.stringify({ keys: [{ ...pub, kid: "k1", alg: "RS256", use: "sig" }] }), { status: 200 })) as typeof fetch;
    try {
      const verify = createAppleTokenVerifier();
      const nonceHash = "a".repeat(64);
      const okTok = await mk({ nonce: nonceHash });
      const r1 = await verify(okTok, nowS * 1000, nonceHash);
      assert(r1.ok === true && r1.ok && r1.sub === "001.abc", "geçerli imza ve eşleşen nonce kabul edilir");
      const r2 = await verify(okTok, nowS * 1000, "b".repeat(64));
      assert(!r2.ok && r2.reason === "nonce", "farklı nonce reddedilir");
      const r3 = await verify(await mk({}), nowS * 1000, nonceHash);
      assert(!r3.ok && r3.reason === "nonce", "nonce talebi olmayan jeton reddedilir");
      const r4 = await verify(await mk({ nonce: nonceHash, exp: nowS - 5 }), nowS * 1000, nonceHash);
      assert(!r4.ok && r4.reason === "expired", "süresi dolmuş jeton reddedilir");
      const r5 = await verify(await mk({ nonce: nonceHash, aud: "evil.app" }), nowS * 1000, nonceHash);
      assert(!r5.ok && r5.reason === "audience", "yanlış audience reddedilir");
      const parts = okTok.split(".");
      const tampered = `${parts[0]}.${enc({ iss: "https://appleid.apple.com", aud: "com.crosscutgame.app", sub: "attacker", exp: nowS + 600, nonce: nonceHash })}.${parts[2]}`;
      const r6 = await verify(tampered, nowS * 1000, nonceHash);
      assert(!r6.ok && r6.reason === "signature", "değiştirilmiş yük imza kontrolünde reddedilir");
    } finally {
      globalThis.fetch = realFetch;
    }
  }

  {
    console.log("\n16. Apple token şifreleme, ES256 client_secret & hesap silmede revoke:");
    const {
      encryptAppleToken,
      decryptAppleToken,
      isAppleRevokeConfigured,
      signAppleClientSecret,
      defaultRevokeAppleRefreshToken,
    } = await import("../web/identity/server/appleRevoke");
    const encTok = await encryptAppleToken("rt_apple_secret_value_1", SECRET);
    const decTok = await decryptAppleToken(encTok, SECRET);
    const wrongDec = await decryptAppleToken(encTok, "wrong-secret-01234567890123456789");
    assert(
      encTok.startsWith("v1.") && !encTok.includes("rt_apple_secret_value_1") && decTok === "rt_apple_secret_value_1" && wrongDec === null,
      "Apple refresh_token AES-256-GCM ile şifrelenir ve yalnızca doğru sırla çözülür"
    );

    const noCfg = await defaultRevokeAppleRefreshToken({ refreshToken: "rt", env: {} });
    assert(!isAppleRevokeConfigured({}) && !noCfg.ok && noCfg.reason === "not_configured", "Apple revoke yapılandırması yoksa sahte başarı üretmez");

    // Geçici ECDSA P-256 PKCS#8 anahtarı üretip ES256 JWT + retry test et
    const ecKp = await crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, ["sign", "verify"]);
    const pkcs8 = Buffer.from(await crypto.subtle.exportKey("pkcs8", ecKp.privateKey)).toString("base64");
    const ecPem = `-----BEGIN PRIVATE KEY-----\n${pkcs8}\n-----END PRIVATE KEY-----`;
    const ecEnv = { APPLE_TEAM_ID: "2T8SDVZF4G", APPLE_KEY_ID: "KEY1234567", APPLE_CLIENT_ID: "com.crosscutgame.app", APPLE_PRIVATE_KEY: ecPem };
    const clientJwt = await signAppleClientSecret(ecEnv, 1_765_500_000_000);
    assert(typeof clientJwt === "string" && clientJwt.split(".").length === 3, "ES256 PKCS#8 anahtarla geçerli 3 parçalı Apple client_secret üretir");

    let revAttempts = 0;
    const retryRev = await defaultRevokeAppleRefreshToken(
      { refreshToken: "rt_retry", env: ecEnv, nowMs: 1_765_500_000_000 },
      (async () => {
        revAttempts++;
        return revAttempts === 1 ? new Response("err", { status: 503 }) : new Response("", { status: 200 });
      }) as typeof fetch
    );
    assert(retryRev.ok === true && revAttempts === 2, "Apple auth/revoke 5xx sonrasında 1 kez retry yapıp başarılı olur");

    // Uçtan uca handler: authorizationCode -> AES-256-GCM DB kayıt -> op=delete anında decrypted refreshToken revoke
    const aDb = memoryIdentityDb();
    const aStore = memoryStore();
    const aNow = 1_765_500_100_000;
    let exchangedCode = "";
    let revokedPlain = "";
    const appleLogin = await handleIdentity(
      new Request("https://crosscutgame.vercel.app/api/identity?op=apple-auth", {
        method: "POST",
        headers: { "content-type": "application/json", origin: "capacitor://localhost", "x-forwarded-for": "10.16.0.1" },
        body: JSON.stringify({
          identityToken: "mock.apple.jwt",
          authorizationCode: "apple_auth_code_999",
          nonce: "apple_revoke_test_nonce_000001",
          localMatches: 0,
        }),
      }),
      {
        db: aDb,
        store: aStore,
        secret: SECRET,
        now: aNow,
        verifyAppleToken: async () => ({ ok: true, sub: "009.apple.sub" }),
        exchangeAppleAuthCode: async ({ code }) => {
          exchangedCode = code;
          return { ok: true, refreshToken: "apple_rt_live_009" };
        },
      }
    );
    const appleJson = (await appleLogin.json()) as { status?: string; sessionToken?: string };
    const savedTokens = aDb._debug.identities.filter((i) => i.provider === "apple").map((i) => i.encryptedRefreshToken);
    assert(
      appleLogin.status === 200 &&
        appleJson.status === "linked" &&
        exchangedCode === "apple_auth_code_999" &&
        savedTokens.length === 1 &&
        typeof savedTokens[0] === "string" &&
        savedTokens[0].startsWith("v1.") &&
        !savedTokens[0].includes("apple_rt_live_009"),
      "op=apple-auth authorizationCode ile refresh_token alıp AES-256-GCM şifreli kaydeder"
    );

    const delWithRevoke = await handleIdentity(
      new Request("https://crosscutgame.vercel.app/api/identity?op=delete", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          origin: "capacitor://localhost",
          authorization: `Bearer ${appleJson.sessionToken}`,
          "x-forwarded-for": "10.16.0.2",
        },
        body: "{}",
      }),
      {
        db: aDb,
        store: aStore,
        secret: SECRET,
        now: aNow + 1000,
        revokeAppleRefreshToken: async ({ refreshToken }) => {
          revokedPlain = refreshToken;
          return { ok: true };
        },
      }
    );
    const delJson = (await delWithRevoke.json()) as { ok?: boolean; appleRevoked?: boolean };
    assert(
      delWithRevoke.status === 200 &&
        delJson.ok === true &&
        delJson.appleRevoked === true &&
        revokedPlain === "apple_rt_live_009" &&
        aDb._debug.identities.length === 0,
      "op=delete şifreli refresh_token'ı çözüp Apple revoke çağırır ve kimliği siler"
    );
  }

  {
    assert(normalizeEmail("  Ada.Lovelace+x@Example.COM ") === "ada.lovelace+x@example.com", "normalizeEmail geçerli adresi küçültür");
    const bad = ["a@b", "a b@c.com", "a@b.com,c@d.com", "a@b.com\r\nBcc:x@y.com", "<a>@b.com", 'a"@b.com', "a@@b.com", "a@b..com", "é@b.com", "a@-b.com"];
    assert(bad.every((e) => normalizeEmail(e) === null), "normalizeEmail enjeksiyon/CRLF/çoklu adresleri reddeder");
  }

  console.log(`\nWEB IDENTITY RESULT: ${passed}/${passed + failed} PASSED`);
  if (failed > 0) process.exit(1);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});

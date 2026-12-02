import { collectSnapshot, saveSnapshot, restoreIfEmpty, wipeLocalData, SnapshotBackend, StorageLike } from "../utils/durableStore";

let passed = 0, failed = 0;
function assert(cond: boolean, msg: string) {
  if (cond) { passed++; console.log(`  ✓ PASS: ${msg}`); } else { failed++; console.error(`  ✗ FAIL: ${msg}`); }
}
console.log("KALICI DEPO: WebView verisi silinirse seri ve Günlük Kadraj sonucu yedekten döner");

function makeStorage(seed: Record<string, string> = {}): StorageLike & { wipe(): void; removeItem(k: string): void } {
  const m = new Map(Object.entries(seed));
  return {
    get length() { return m.size; },
    key: (i) => Array.from(m.keys())[i] ?? null,
    getItem: (k) => m.get(k) ?? null,
    setItem: (k, v) => void m.set(k, v),
    wipe: () => m.clear(),
    removeItem: (k: string) => void m.delete(k),
  };
}
function makeBackend(): SnapshotBackend & { raw: string | null } {
  const b = { raw: null as string | null, read: async () => b.raw, write: async (v: string) => { b.raw = v; }, remove: async () => { b.raw = null; } };
  return b;
}

(async () => {
  const ls = makeStorage({ crosscut_player_profile: "{\"wins\":3}", crosscut_daily_result_v2: "{\"days\":{}}", other_app_key: "x" });
  const backend = makeBackend();

  assert(Object.keys(collectSnapshot(ls)).length === 2, "yalnızca crosscut_ anahtarları yedeklenir");
  await saveSnapshot(ls, backend);
  assert(backend.raw !== null && !backend.raw.includes("other_app_key"), "yabancı anahtar yedeğe girmez");

  assert((await restoreIfEmpty(ls, backend)) === false, "veri sağlamken geri yükleme yapılmaz");

  ls.wipe();
  await saveSnapshot(ls, backend);
  assert(backend.raw !== null && backend.raw.includes("crosscut_player_profile"), "boş localStorage sağlam yedeğin üstüne yazılmaz");

  assert((await restoreIfEmpty(ls, backend)) === true, "WebView verisi silinince yedekten geri yüklenir");
  assert(ls.getItem("crosscut_player_profile") === "{\"wins\":3}", "profil aynen döner");
  assert(ls.getItem("crosscut_daily_result_v2") !== null, "Günlük Kadraj sonucu geri döner (ikinci hak açılmaz)");

  const bad = makeBackend(); bad.raw = "{bozuk";
  assert((await restoreIfEmpty(makeStorage(), bad)) === false, "bozuk yedek oyunu çökertmez");
  const foreign = makeBackend(); foreign.raw = JSON.stringify({ evil_key: "1", crosscut_ok: "2" });
  const target = makeStorage();
  await restoreIfEmpty(target, foreign);
  assert(target.getItem("evil_key") === null && target.getItem("crosscut_ok") === "2", "yalnızca crosscut_ önekli anahtarlar geri yazılır");

  // Yerel Verileri Sıfırla: bütün crosscut_ anahtarları VE yedek silinir; silinen veri geri dirilmez
  const full = makeStorage({
    crosscut_player_profile: "{\"wins\":9}", crosscut_bot_records: "[1]", crosscut_daily_progress_v1: "{}",
    crosscut_daily_result_v2: "{}", crosscut_muted: "1", other_app_key: "keep",
  });
  const fb = makeBackend();
  await saveSnapshot(full, fb);
  await wipeLocalData(full, fb);
  assert(collectSnapshot(full) && Object.keys(collectSnapshot(full)).length === 0, "sıfırlama bütün crosscut_ anahtarlarını siler (bot kayıtları, günlük, tercihler dahil)");
  assert(full.getItem("other_app_key") === "keep", "sıfırlama yabancı anahtara dokunmaz");
  assert(fb.raw === null, "sıfırlama yerel yedeği de siler");
  assert((await restoreIfEmpty(full, fb)) === false, "sıfırlanan veri WebView temizlense bile geri dirilmez");

  // Önceki sağlam kopya: yazma bozulursa ya da son yedek bozuksa oradan dönülür
  const prevBackend = (): SnapshotBackend & { raw: string | null; prev: string | null } => {
    const b: any = { raw: null, prev: null };
    b.read = async () => b.raw; b.write = async (v: string) => { b.raw = v; };
    b.readPrev = async () => b.prev; b.writePrev = async (v: string) => { b.prev = v; };
    b.remove = async () => { b.raw = null; }; b.removePrev = async () => { b.prev = null; };
    return b;
  };
  const pb = prevBackend();
  const s1 = makeStorage({ crosscut_player_profile: "{\"wins\":1}" });
  await saveSnapshot(s1, pb);
  assert(pb.prev === null, "ilk yedekte önceki kopya yoktur");
  s1.setItem("crosscut_player_profile", "{\"wins\":2}");
  await saveSnapshot(s1, pb);
  assert(pb.prev !== null && pb.prev.includes("\"wins\\\":1") , "ikinci yedekte ilk kopya 'önceki' olarak saklanır");
  pb.raw = "{yarim yazilmis";
  const s2 = makeStorage();
  assert((await restoreIfEmpty(s2, pb)) === true && s2.getItem("crosscut_player_profile") === "{\"wins\":1}", "son yedek bozuksa önceki sağlam kopyadan geri yüklenir");
  pb.raw = "{bozuk}x"; pb.prev = "{bozuk}y";
  assert((await restoreIfEmpty(makeStorage(), pb)) === false, "ikisi de bozuksa oyun çökmez, temiz başlar");
  pb.raw = "{\"crosscut_a\":\"1\"}"; pb.prev = "{\"crosscut_b\":\"2\"}";
  await wipeLocalData(makeStorage({ crosscut_a: "1" }), pb);
  assert(pb.raw === null && pb.prev === null, "sıfırlama önceki kopyayı da siler (silinen veri geri dirilmez)");
  const bigPrev = prevBackend(); bigPrev.raw = null; bigPrev.prev = null;
  await saveSnapshot(makeStorage(), bigPrev);
  assert(bigPrev.raw === null && bigPrev.prev === null, "boş durum hiçbir kopyayı ezmez");

  console.log(`\nDURABLE STORE RESULT: ${passed}/${passed + failed} PASSED`);
  if (failed > 0) process.exit(1);
})();

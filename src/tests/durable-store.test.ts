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

  console.log(`\nDURABLE STORE RESULT: ${passed}/${passed + failed} PASSED`);
  if (failed > 0) process.exit(1);
})();

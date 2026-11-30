> **Adlandırma (2026-11-30):** Bu klasör artık **1.0.1 (online eşleşme)** arşividir; metindeki "v1.0.1" = 1.0.0, "v1.1.0" = 1.0.1. Yol adı `release-gate.mjs` için aynı kaldı.

# Crosscut `v1.0.1` & `v1.1.0` — Denetim, Skill, Pil Sağlığı, Anti-Cheat ve Ölçekleme Kayıt Defteri

**Tarih:** 28 Kasım 2026  
**Hazırlayan Dal:** `chore/security-and-v1.1-prep` (Yedek: `backup/2026-11-28-security-hardening`)  
**Korunan Canlı Dal:** `main` @ `d34312a` (`v1.0.0` — tek satır dokunulmadı)

Bu belge, `v1.0.1` ve `v1.1.0` güncellemelerine geçerken çalıştırılan tüm denetim araçlarının/skill'lerin çıktısını, kapatılan bulguları ve onay sırasıyla uygulanacak teknik iş paketlerini kalıcı olarak kayıt altına alır.

---

## 1. Çalıştırılan Denetim Araçları ve Skill'ler (Kanıt Özeti)

| Denetim / Skill | Kapsam | Sonuç |
|---|---|---|
| **`cine-ip-and-skill-guard`** (`ip_and_skill_scanner.py`) | `src/` içinde TMDB/IMDb/OMDb sızıntısı + `.agents/skills`, `.cursor/skills`, `.cursor/rules` içinde `SKILL-INJECT` & görünmez Unicode Bidi/zero-width taraması | **0 IP ihlali, 0 skill/Unicode anomalisi** |
| **`supabase` & `supabase-postgres-best-practices`** | `supabase/schema.sql` + Faz 1..5 migration dosyaları üzerinde RLS, `SECURITY DEFINER`, initPlan `(select auth.uid())`, FK indeks ve yetki sızıntısı denetimi | **3 Kritik, 2 Yüksek, 3 Orta** online bulgu tespit edildi → v1.1 SQL taslağı ile kapatıldı |
| **`cloudflare` & `turnstile-spin` Skill Rehberleri** | Statik varlık dağıtımı (`_headers`), anonim oturum bot koruması (Turnstile) ve sunucu-otoriteli TypeScript Worker mimarisi | **Cloudflare Worker (TS) + Turnstile + `service_role`** mimarisi kararlaştırıldı |
| **TypeScript & ESLint (`tsc --noEmit` + `next lint`)** | Tüm kaynak kod ve test dosyaları | **0 tip hatası, 0 ESLint uyarısı** |
| **`fast-check` Property-Based Fuzzing** (`property-fuzz.test.ts`) | Normalizasyon, Levenshtein metriği, 10.000 karakter DoS, tahta sonlanma değişmezleri, `__proto__` / bozuk JSON depolama saldırıları | **8/8 mülkiyet testi (1.500+ rastgele girdi) %100 geçti** |
| **Tam Regresyon Süiti (`npm test`)** | 44 test dosyası (680 kaos maçı, 10.000 günlük soak, lokalizasyon, paket sızıntı testi `release-bundle` dahil) | **44/44 test süiti %100 geçti** |
| **Açık Kaynak Grafana `k6` Yük Betiği** | `scripts/load-test/k6-crosscut.js` — yerel/önizleme statik rota yükü (`MAX_VUS <= 20` ücretsiz limit korumalı) ve CSP/HSTS başlık doğrulaması | Hazır (`$0` maliyet) |
| **`npm audit` (SCA)** | Üretim ve geliştirme bağımlılıkları | Breaking olmayan 6 zafiyet yamandı; kalan 6'sı `next@14` → `next@16` major geçişine bağlı (statik export üretiminde tetiklenmez, `v1.0.1`/`v1.1`'de planlı yükseltilecek) |

---

## 2. `chore/security-and-v1.1-prep` Dalında Tamamlanan Düzeltmeler

1. **`ONLINE_ROOM` Sekme Değiştirme Süre Hilesi Kapatıldı:** `src/features/gameplay/hooks/useGameSession.ts` içinde arka planda süre duraklatma (`document.hidden` + `trackHiddenTime`) yalnızca tek oyunculu modlarla sınırlandırıldı.
2. **Terk Etme (`Surrender`) Geçmiş Hatası Düzeltildi:** `src/app/page.tsx` içinde 5 maçtan az oynanmışken ilk maçı silen `lastFiveMatches.slice(1)` hatası `[...currentLast5, "L"].slice(-5)` olarak onarıldı; `cinexox_match_history` JSON okuması sanitize edildi.
3. **Ters Kadraj Bulanık Arama Bellek/CPU Koruması:** `src/core/engine/validator.ts` içinde `calculateLevenshteinDistance` $O(\min(m,n))$ belleğe indirildi; uzunluk farkı > 1 olan adaylar ve > 128 karakter girdiler erken elendi.
4. **Prototip Kirlenmesi ve UUID Doğrulaması:** `botRecord.ts` ve `dailyResult.ts` içine `__proto__` / `constructor` / `prototype` ve bozuk `movie: []` koruması; `matches.ts` içine PostgREST `.or()` öncesi UUID doğrulaması eklendi.
5. **Web Güvenlik Başlıkları, Android Paket Kimliği ve CI:** `public/_headers` (CSP, HSTS, `X-Frame-Options: DENY`, `nosniff`), `android/` altında `com.crosscutgame.app` + `allowBackup="false"`, `.github/workflows/ci.yml` içinde `lint` + `ip_and_skill_scanner.py` ve `scripts/release-gate.mjs` (`npm run gate`) eklendi.

---

## 3. Sıradaki Güncellemelerde Onayla Uygulanacak İş Paketleri

### A. `v1.0.1` İçin Bekleyen Pil Sağlığı Paketi (Onay Sonrası Uygulanacak)
- **P-1 (`src/utils/audio.ts`):** `document.hidden` olduğunda, ses kapatıldığında (`toggleMute`) ve son sesten 5 sn sonra boşta kalınca `AudioContext.suspend()` çağrılması (CoreAudio/DSP pil sızıntısını keser).
- **P-2 (`src/components/SalonAtmosphere.tsx` & `globals.css`):** Menü greninde `feTurbulence` `numOctaves="4"` → `"2"` düşürülmesi.
- **P-3 (`src/features/gameplay/hooks/useGameSession.ts`):** 250ms sayaç döngüsünde yalnızca saniye değeri değiştiğinde (`remaining !== secondsRemainingRef.current`) React state güncellemesi yapılması.
- **P-4 (`src/features/gameplay/components/ReviewAnswersSheet.tsx`):** `backdrop-blur-[1px]` yerine düz `bg-black/60` kullanılması.

### B. `v1.1.0` Online Özel Gösterim Mimarisi ve Kontrolleri (Canlıya Açmadan Önce Zorunlu)
1. **Tek Kaynak Doğrulama — Cloudflare Worker (TypeScript):**
   - İstemci yalnızca `Authorization: Bearer <Supabase JWT>` ve `{ roomCode, cellIndex, movieId | actorName }` gönderir.
   - Worker JWT'yi doğrular, mevcut `src/core` motoruyla kesişimi ve film tekilliğini kontrol eder, sunucu `turn_started_at` zaman damgasıyla 12 sn (+1.5 sn ağ payı) süresini denetler; yanlış cevap/süre aşımı hak yakma, Ters Kadraj ve Altın Makara kurallarını işleyip Supabase'e `service_role` ile yazar.
2. **Veritabanı Kilidi (`supabase/migrations/20261128_v1_1_worker_authoritative_rls.sql`):**
   - Taslak hazırlandı (henüz canlıya basılmadı). İstemcilerin `game_rooms`, `room_moves`, `match_sessions` yazma izinlerini ve eski `submit_move` (`p_is_stealing`) erişimini kapatır; `profiles` skor alanlarını trigger ile korur; `handle_new_user()` 9.000 isim çakışmasını UUID sonekiyle çözer; 4 eksik FK indeksini ekler.
3. **Koda Katılma İstemci Düzeltmesi:**
   - `CustomRoomModal.tsx` / `page.tsx` içindeki `handleJoinCustomRoom` akışı sabit `PRESET_BOARDS[0]` yerine sunucudan odanın gerçek tahtasını çekecek şekilde Worker ucuna bağlanacak.
4. **Ücretsiz Plan Ölçekleme & Sıfır Fatura Kalkanı:**
   - **Tavanlar:** Supabase Free = **200 eşzamanlı Realtime bağlantı** (~100 eşzamanlı 1v1 oda); Cloudflare Workers Free = **100.000 istek/gün** (~6.500 maç/gün); Cloudflare Pages statik = **sınırsız**.
   - **Performans:** DB WAL darboğazı yaratmamak için `postgres_changes` yerine **Realtime Broadcast** kullanılacak.
   - **Zarif Düşüş (Graceful Degradation):** Kapasite dolduğunda (HTTP 429/503 veya Realtime bağlantı reddi) kullanıcıya temiz bir bilgilendirme gösterilip tek dokunuşla çevrimdışı `VS_BOT` veya `DAILY_SOLO` moduna geçirilecek.
   - **Bot Koruması:** Supabase Anonymous Auth önünde **Cloudflare Turnstile** (ücretsiz) + Worker IP rate-limit aktif edilecek.
5. **Hukuki & Mağaza Kapısı:**
   - `SHOW_ONLINE_ROOM = true` yapılmadan önce `ios/App/App/PrivacyInfo.xcprivacy`, App Store Connect App Privacy formu ve `/privacy` sayfası anonim kullanıcı ID'si ve oyun hamle verilerini kapsayacak şekilde güncellenecek (`npm run gate` bu uyumu otomatik denetler).

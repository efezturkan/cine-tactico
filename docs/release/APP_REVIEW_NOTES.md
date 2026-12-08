# App Review Notes for Crosscut

**App Name:** Crosscut: Cinema Duel  
**Bundle ID:** `com.crosscutgame.app`  
**Version:** 1.1.0 (Build 7)  
**Platform:** iPhone (iOS 15.0+), portrait  
**Category:** Games → Trivia (Secondary: Games → Puzzle)

---

### Dear App Review Team,

Version **1.1.0 (Build 7)** adds cross-platform **online 1v1 matchmaking and Private/Open Rooms** (`crosscutgame.vercel.app`) alongside the existing **100% offline Bot Duels and Daily Reel**.

- **Not used:** Push notifications, local network access, ads, cross-app tracking (`NSPrivacyTracking = false`), in-app purchases, third-party ad/analytics SDKs, Google OAuth (physically excluded on iOS; when `APPLE_AUTH_ENABLED=1` is enabled, native Sign in with Apple uses server-side single-use nonce verification and ES256 token revocation on account deletion, satisfying Guideline 4.8).
- **Encryption:** Standard HTTPS / TLS only (`ITSAppUsesNonExemptEncryption = false`).

---

### 1. Online Matchmaking, Offline Parity & Reviewer Flow (Guideline 2.1)

1. Launch **Crosscut** — play starts immediately without mandatory sign-in (anonymous guest session via Keychain + `Authorization: Bearer`, optional 6-digit email OTP, or optional native Sign in with Apple when `APPLE_AUTH_ENABLED=1` is active).
2. **Online Quick Match / Rooms:**
   - Tap **FIND OPPONENT / RAKİP BUL** (or **Rooms / Salonlar**).
   - On first online entry, a Terms of Use & Community Rules gate is shown (linking to `/terms` and `/privacy`; offline bot play remains available if declined).
   - Quick Match pairs with a human player or falls back to a labeled training bot after the wait window so reviewers never stall on an empty queue.
   - To test real 2-player PvP or **Private Rooms**: create a room on Device 1 and join from a second iPhone or via browser at `https://crosscutgame.vercel.app` using the 6-character code or invite link.
3. **Universal Links (`applinks:crosscutgame.vercel.app`):**
   - Opening `https://crosscutgame.vercel.app/room/CODE` (or `/r/CODE`) launches Crosscut on cold or warm start, gates through Terms if not yet accepted, and joins the room. Invalid or expired room codes show a clear non-blocking fallback screen (`Room expired` / `Invalid room code`).
4. **Sign-in is not needed for any review step.** Everything above works as an anonymous guest. Optional email-code accounts (6-digit code) are not part of the review path. If a test email and fixed code are later enabled on the server (`REVIEW_TEST_EMAIL`, `REVIEW_TEST_OTP`), they go in the App Store Connect **Sign-in Information** fields only, never in the repository, and this note is updated first.
5. **Offline / Airplane Mode (4.2):**
   - Turn on Airplane Mode (Wi-Fi + Cellular off). **Solo / Bot Duels** (`ENTER DUEL / DÜELLOYA GİR`) and **Daily Reel** (`Open Ticket / Bileti Aç`) work 100% locally using the bundled film catalog and engine.
6. **Language Switch (TR / EN):**
   - Tap **Settings (gear icon)** → **Language / Dil** to switch between **TR** and **EN** instantly.

---

### 2. User-Generated Content Safety (Guideline 1.2)

- **Zero free-form chat:** There is no text, voice, or image chat anywhere in the app. The only user-provided fields visible to others are the player **nickname** and **room title**.
- **Automated Filtering:** Server-side profanity/abuse and URL filtering rejects inappropriate nicknames and room titles (`cleanNick`, `cleanRoomTitle`).
- **Report & Block:** After any online match, tap **Report and block opponent / Rakibi şikâyet et ve engelle**. Blocked players are immediately excluded from Quick Match pairing, Private Room joins, and Open Rooms lists.
- **Moderation & Contact SLA:** Reported content is reviewed within **24 hours**; published Terms of Use & Community Rules live at `https://crosscutgame.vercel.app/terms`, support contact at `https://crosscutgame.vercel.app/support` (`efezturkan@gmail.com`).

---

### 2b. Progression, Makara & Alternate App Icons (Guidelines 3.1.1, 2.3)

- **Level, rank and leaderboard:** Playing ranked online matches earns XP and a hidden skill rating shown to players only as a rank name. A public top-10 leaderboard lists players who linked an account and keep a public profile; no raw rating is shown or sent to the client.
- **Makara (in-game currency):** Earned only by playing (wins, daily and weekly quests, level-ups). It **cannot be bought** with real money: the app has no in-app purchases, no StoreKit, no ads and no external payment links, and Makara has no cash value. It only unlocks **cosmetics** (avatar frames, seals, themes, titles and alternate app icons) and never gives a competitive advantage.
- **Alternate app icons:** Four icons (Light, Noir, Gold, Tech) are unlocked with Makara and switched with the system `setAlternateIconName` API, which shows the standard iOS confirmation alert. The default icon is always available.
- **Where to see it:** Cinephile Card / Sinefil Kartı → Season progress (level, rank, quests, Makara shop) and Leaderboard. These need an online session; offline Bot Duels and Daily Reel are unaffected.
- **Milestones and gifts:** The Cinephile Card shows local milestones (duels, wins, streak, combo, level, collection). They are recognition only: no Makara, no XP, no purchase. Seven level gifts (levels 5 to 40) grant free cosmetics. Milestone progress is stored on the device only.
- **Account deletion** also removes progression, rating and shop records (`POST /api/identity?op=delete`).

---

### 3. Account Deletion & Privacy Manifest Parity (Guidelines 5.1.1(v) & 5.1.2)

- **In-App Deletion (guest, email, & Apple accounts):** Open **Cinephile Card / Sinefil Kartı → Account and Data / Hesap ve Veri Yönetimi → Close account / Hesabı kapat**, type DELETE (SİL) and confirm. The same screen is reachable from Settings → Advanced → Account and Data, which opens the web deletion page describing these steps. This terminates any active queue/room, revokes any stored Sign in with Apple authorization via Apple's ES256 `/auth/revoke` endpoint, anonymizes and removes linked identity/stats records on the server (`POST /api/identity?op=delete`), clears the Keychain Bearer token, and resets local data in one flow.
- **Web Deletion Resource:** `https://crosscutgame.vercel.app/delete-account`
- **Privacy Manifest (`PrivacyInfo.xcprivacy`):** The `ios-online` build swaps in `PrivacyInfo.ios-online.xcprivacy`, declaring `NSPrivacyTracking = false`, `UserDefaults (CA92.1)`, and `NSPrivacyCollectedDataTypes`: `OtherUserContent` (nickname/room title/reports), `UserID`, `EmailAddress` (optional OTP claim), and `GameplayContent` (match outcomes), matching the App Store Connect App Privacy form and `https://crosscutgame.vercel.app/privacy`.

---

### 4. Asset & IP Summary (Guideline 5.2)

- **Zero Copyrighted Posters or Stills:** Crosscut bundles **0 movie posters, 0 photographs, and 0 studio stills**, and connects to **0 external image CDNs**.
- **12 Bundled Avatar Illustrations:** Stylized original archetypes bundled locally (`256×256` WebP).
- **Factual Metadata & Fonts:** Film/cast intersection metadata is factual historical trivia (Wikidata CC0 1.0); the app uses the system font (SF) and bundles no font files.

---

### Contact Information

- **Developer:** Efe Öztürkan
- **Email:** `efezturkan@gmail.com`
- **Support URL:** `https://crosscutgame.vercel.app/support`
- **Privacy Policy URL:** `https://crosscutgame.vercel.app/privacy`
- **Terms of Use URL:** `https://crosscutgame.vercel.app/terms`

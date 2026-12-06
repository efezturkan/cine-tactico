# App Review Notes for Crosscut

## Version 1.1.0 (Build 7): online play added (draft; replaces the 1.0.x text below when submitted)

- New: online matches against other players on our own server, as a guest (no account) or with an optional email one-time code. Offline play against on-device bots still works with no network.
- Not used: push notifications, local network access, ads, tracking, in-app purchases, third-party SDKs, Google sign-in (hidden on iOS). Encryption: standard HTTPS only (`ITSAppUsesNonExemptEncryption` = NO).
- Guideline 1.2: no chat; opponents only see a nickname and room name. Server-side profanity filter on nicknames; report and block after a match (a blocked player is never matched with you again and their rooms are hidden from you); reports are reviewed within 24 hours; support contact on `/support`. First online entry shows the Terms of Use and Community Rules (links to `/terms`, accept or decline).
- Guideline 5.1.1(v): Cinephile Card > Delete account removes the server record (guest or email account) and this device's data; also reachable on the web at `/delete-account`.
- How to test: tap **FIND OPPONENT** on the home screen, accept the terms, wait in the queue (or use **Private Room**). A second device or the web version at crosscutgame.vercel.app can be the opponent.
- Invite links: `https://crosscutgame.vercel.app/room/CODE` opens the app (Universal Link, Associated Domains) and joins that room after the Terms step; an invalid or expired code shows a clear error screen.
- Email sign-in test: use the review account configured in the server environment (`REVIEW_TEST_EMAIL` and `REVIEW_TEST_OTP`); put the actual address and code only in the ASC "Sign-in information" fields, never in this repo. Remove both variables after approval.

---

**App Name:** Crosscut: Cinema Duel  
**Bundle ID:** `com.crosscutgame.app`  
**Version:** 1.0.0 (Build 5)  
**Platform:** iPhone (iOS 15.0+), portrait  
**Category:** Games → Trivia (Secondary: Games → Puzzle) · **Age Rating:** 4+

### Dear App Review Team,

Thank you for reviewing **Crosscut**. This build (Build 5) replaces the earlier builds of version 1.0.0 and addresses the Guideline 5.6 feedback.

**Build 5 is a 100% offline, standalone game:**
- No login, no accounts, no network requests, no servers, no remote configuration.
- No hidden or disabled features. The inactive development code that earlier builds carried in the bundled web assets (unused feature flags, placeholder online-room, leaderboard, quest and shop code, and a backend client) has been physically removed from the source and from the shipped package.
- No in-app purchases, no ads, no tracking, no third-party SDKs, no new permissions.
- All progress (nickname, avatar, stats, streak, Daily Reel, bot records, preferences) stays on the device.

---

### 1. Quick Core Loop (< 60 Seconds, No Sign-In)
1. Launch **Crosscut**: play starts immediately with no account or login.
2. On **Box Office / Gişe**, tap **ENTER DUEL / DÜELLOYA GİR** (or switch to **Now Showing / Vizyondakiler**).
3. In **Choose Your Opponent / Rakibini Seç**, pick Easy, Medium, or Hard (all on-device AI bots, not human users) and tap **FACE OFF / KARŞILAŞ**.
4. Tap any open cell on the 3×3 board. Type 2+ characters (e.g., *Inception*) and pick the film matching both row and column clues before the **12-second shot clock** runs out.
5. Three in a row wins immediately. If all 9 cells resolve with no line, a 1-question **Golden Reel** tiebreaker decides the match (or average rarity per cell if unanswered).

---

### 2. Additional Verification Flows
- **Offline / Airplane Mode (4.2):** Turn on Airplane Mode (Wi-Fi + Cellular off). Both Bot Duels and Daily Reel run 100% locally using the bundled film catalog and AI engine.
- **Daily Reel / Günün Kadrajı:** Tap the bottom ticket (**Open Ticket / Bileti Aç**). One shared UTC board per day, solo play across 9 cells (12s each), result card with native iOS Share sheet and Copy.
- **Local Data Control (5.1.1):** No server accounts or cloud storage. All local progress (nickname, avatar, stats, streak, Daily Reel, bot records, preferences) stays on device (`localStorage` + `UserDefaults` `CA92.1`). Open **Cinephile Card / Sinefil Kartı → Reset Local / Yerel Sıfırla** to erase everything, or uninstall the app.
- **Language Switch (TR / EN):** Tap **Settings (gear icon)** → **Language / Dil** → switch between **TR** and **EN** instantly.

---

### 3. Asset & IP Summary (Guideline 5.2)
- **Zero Copyrighted Posters or Stills:** Crosscut bundles **0 movie posters, 0 photographs, and 0 studio stills**, and connects to **0 external image CDNs**.
- **12 Bundled Avatar Illustrations (new since Build 1):** 256×256 WebP assets (~134 KB total) bundled inside the app package — original stylized illustrations of generic cinema-lover archetypes commissioned by the developer (no photographs, studio stills, or licensed character art).
- **Factual Metadata & Fonts:** Film/cast intersection metadata is factual historical trivia (Wikidata CC0 1.0); bundled fonts (`Inter`, `Newsreader`, `Barlow Condensed`) use SIL OFL 1.1.

---

### Contact Information
- **Developer:** Efe Öztürkan
- **Email:** `efezturkan@gmail.com`
- **Phone:** *(Entered in App Store Connect Contact Information field)*


---

## Resolution Center reply (Guideline 5.6) — paste when resubmitting Build 5

```
Hello App Review Team,

Thank you for your feedback regarding Guideline 5.6.

We inspected the rejected binary and found inactive, disabled development code (unused feature flags, placeholder online UI components and backend references planned for a future release) that was inadvertently included in the bundled web assets. There was no intention to conceal anything or to enable features remotely after review. The app has no remote configuration and never contacted a server.

In Build 5 we physically removed all disabled feature flags, the unused online/multiplayer, leaderboard, quest and shop modules, the dormant currency and VIP fields, and the backend client from the source and from the shipped package. Version 1.0.0 is now a 100% offline, standalone movie trivia game with no hidden functionality.

We also added a release check that scans the compiled package for this kind of leftover code before every submission.

Thank you for your time and re-review.
```

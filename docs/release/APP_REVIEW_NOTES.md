# App Review Notes for Crosscut

**App Name:** Crosscut: Cinema Duel  
**Bundle ID:** `com.crosscutgame.app`  
**Version:** 1.0.0 (Build 3)  
**Platform:** iPhone (iOS 15.0+), portrait  
**Category:** Games → Trivia (Secondary: Games → Puzzle) · **Age Rating:** 4+

### Dear Apple App Review Team,

Thank you for reviewing **Crosscut**. This is an updated build (Build 3) of version 1.0, replacing Build 1.

**What changed since Build 1:**
- New 1024×1024 app icon and 12 bundled original character illustrations for the player card and offline bots.
- Faster 3-portrait Opponent Picker sheet (Easy / Medium / Hard).
- Stable non-scrolling duel layout on all iPhone sizes and cleaner post-match summary card.
- Gameplay fixes: each actor can be used once per Reverse Frame board, fairer Hard bot, wrong-answer reason toast, and persistent mute setting.
- **Nothing else changed:** still 100% offline, no accounts, no sign-in, no network requests, no ads, no tracking, no in-app purchases, and no new permissions.

---

### 1. Quick Core Loop (< 60 Seconds, No Sign-In)
1. Launch **Crosscut** — play starts immediately with no account or login.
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

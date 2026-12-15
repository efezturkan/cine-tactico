# Crosscut

[![CI](https://github.com/efezturkan/crosscut/actions/workflows/ci.yml/badge.svg)](https://github.com/efezturkan/crosscut/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

**English** · [Türkçe](README.tr.md)

Crosscut is an offline-first cinema trivia and strategy game played on a 3×3 board. Every square sits at the crossing of a row clue and a column clue. You have 12 seconds to name a film that satisfies both, claim the square, and line up three in a row. Play against bots, challenge a friend online, or solve the Daily Reel, a board that is identical for everyone each day.

**[Download on the App Store](https://apps.apple.com/app/crosscut-cinema-duel/id6840294898)** (iPhone, free, iOS 15+) · **[Play on the web](https://crosscutgame.vercel.app)**

The iOS app is built with Capacitor and is listed as *Crosscut: Cinema Duel*. There is no Android version.

<p>
  <img src="assets/store/screenshots/en/01.png" alt="Gameplay: a 3×3 board with row and column clues and a 12-second timer" width="260">
  &nbsp;
  <img src="assets/store/screenshots/en/05.png" alt="Home screen with Daily Reel, streak and game modes" width="260">
</p>

## Game modes

| Mode | Description |
|---|---|
| Classic Duel | Intersect actor and director clues against a bot |
| Reverse Cut | Find the actor two films have in common |
| Collections | Genre and theme clues, a fresh board from the same theme each time, mastery tiers per collection |
| Daily Reel | One shared 9-square board per UTC day, one attempt, streak tracking |
| Online Match and Rooms | Quick match or a private room against another player, with report and block. Guests need no account |

Offline play against bots needs no account and no network. There are no ads and no purchases. In the app you can delete your account at any time.

## Engineering highlights

- **UI-independent game engine.** Rules, bot, board generation and daily tiers live in `src/core` as pure TypeScript with no network or UI imports, so they can be tested deterministically.
- **Deterministic content.** Daily and deck boards are generated from seeds; golden-board tests pin the Daily Reel, and deck tests check that Web and iOS generate the same boards.
- **Broad automated tests.** `npm test` chains 95 test suites: rules, bot calibration, property-based and state-machine fuzzing, Monte Carlo simulations, localisation leaks, accessibility ownership, catalogue integrity and release-bundle checks. Playwright end-to-end specs cover gameplay, online rooms with two browser contexts, CSP, privacy and API abuse.
- **Quality gate in CI.** Every push runs type checking, ESLint, a repository hygiene check (credentials, sensitive files, commit identity), a clean-room IP scan, the static production build, the full test suite and a strict scan of the compiled package. A second job runs the Playwright end-to-end specs against the web build.
- **Release checks on the artifact, not the source.** `src/tests/release-bundle.test.ts` inspects the compiled `out/` bundle. For example, the online client code is verified to be absent from the offline build.
- **Separate build targets.** Web, `ios-offline` and `ios-online` are distinct builds with their own App Store privacy declaration and entitlements. The offline iOS bundle is verified to contain no online client code.
- **Server-validated online play.** Moves are checked on the server, with disconnect handling and rate limits.
- **Localisation and accessibility.** Turkish and English UI with tests that catch untranslated strings, 44 px minimum touch targets and reduced-motion handling.

## Architecture

```mermaid
flowchart LR
  subgraph app["One Next.js static export"]
    ui["UI, features, content"] --> core["src/core<br/>rules, bot, board generation"]
  end
  app --> web["web target<br/>Vercel static hosting"]
  app --> ios["ios-offline and ios-online targets<br/>Capacitor iOS app"]
  web -- "online play" --> api["Serverless API<br/>identity and online handlers"]
  ios -- "ios-online only" --> api
  api --> pg[("Neon Postgres<br/>accounts and progress")]
  api --> kv[("Upstash Redis<br/>rooms and matches")]
  api -. "same rules" .-> core
  wd["Wikidata, CC0"] -. "film catalogue, generated ahead of time" .-> ui
```

The web app and the iOS app are built from the same sources. `src/config/appTarget.js` defines the targets; the online client code is compiled out of `ios-offline`, and `src/tests/release-bundle.test.ts` checks the compiled bundle. Online play runs on two serverless handlers (`api-src/identity.ts` and `api-src/online.ts`) that import the same `src/core` rules as the client, so both sides agree on every move. Accounts and progress are stored in Neon Postgres (`db/migrations`), live rooms and matches in Upstash Redis. A daily scheduled job removes data that is past its retention period.

## Tech stack

Next.js 14 (static export), React 18, TypeScript, Tailwind CSS, Capacitor 8 (iOS), Web Audio for generated sound, Playwright, GitHub Actions, Vercel.

```text
src/core/        Game engine: rules, bot, board generation, Daily Reel tiers
src/data/        Boards, bots, criteria data
src/content/     Film catalogue derived from Wikidata (CC0) and adapters
src/features/    gameplay, profile, decks, multiplayer
src/components/  Shared UI
src/utils/       Audio, haptics, sharing, persistent storage
src/tests/       Test suites (npm test)
e2e/             Playwright specs
docs/            Design constitution and release documents
ios/             Capacitor iOS project
```

The rules document is `MASTER_SPECIFICATION_v3.md`; visual and language rules are in `docs/design/DESIGN.md`.

## Run it locally

Requires Node.js 22 or newer.

```bash
npm install
npm run dev          # http://localhost:3000
npx tsc --noEmit     # type check
npx next lint
npm test             # full test chain
npm run build        # static output in out/
```

Do not run `next build` while `next dev` is running; they share the `.next` folder.

### iOS

```bash
npm run ios:sim      # web build, cap sync, Xcode build, install on the simulator
npm run build:ios    # offline iOS target: web build + cap sync, no online client code
npm run build:ios-online  # online iOS target (the App Store 1.1.0 build)
npx cap open ios     # open in Xcode for a signed archive
```

The simulator runs a bundled build, not a live one. After UI changes, run `npm run ios:sim` again.

## Limitations

- iPhone and web only. There is no Android build.
- Online play needs a network connection and the hosted API. The offline modes need neither.
- The project pins Next.js 14.2.35. The advisories published for that version concern the Next.js server runtime (server actions, the image optimiser, the development server). The deployed app is a static export and does not run that server; the analysis is in `docs/release/V1_0_1_AUDIT.md`, section 7. Moving to a current major version is on the roadmap and also means upgrading React.

## Release status

Version 1.0.0 went live on the App Store on 4 December 2026. The current store version, 1.1.0 (10 December 2026), adds online play with private rooms, eight dynamic collections and visual refinements. Levels, achievements, a leaderboard and a cosmetics shop are implemented and tested in the codebase but are not in the current App Store release; `docs/roadmap/STATUS.md` tracks them. Release notes are in [`CHANGELOG.md`](CHANGELOG.md) (Turkish) and release documents are in `docs/release/`.

## Data and licences

- Film, series, director and actor names and years come from Wikidata (CC0). No posters, photographs or film stills are shipped.
- Fonts (Inter, Newsreader, Barlow Condensed) are under the SIL Open Font License and are embedded at build time.
- Source code is released under the [MIT License](LICENSE). © 2026 Efe Öztürkan.

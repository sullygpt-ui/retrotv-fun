# RetroTV for iPhone

The iOS app is the same game as the site, not a second copy of it. `mobile/` is
a Vite bundle that imports the React components and the lib straight out of
`../src`; Capacitor wraps the built bundle in a WKWebView and adds the native
pieces a daily game actually wants — offline play, a reminder, the share sheet,
haptics, and saves that survive iOS clearing the web view's storage.

Three modules are swapped at build time (see `vite.config.ts`), because the app
has no server behind it:

| Site | App |
| --- | --- |
| `@/lib/reveal` → `GET /api/reveal/[date]` | `mobile/src/reveal.ts` → answers bundled with the app |
| `@/lib/share` → Web Share / clipboard | `mobile/src/share.ts` → `@capacitor/share` |
| `@/components/AdSlot` → Amazon tiles | `mobile/src/shims/AdSlot.tsx` → nothing |

Everything else — `Game`, `FrameViewer`, the cabinet CSS, `gameState`,
`matching`, `schedule` — is the same file the website runs.

## Commands

```bash
npm run app:data    # rebuild the bundled rotation, answers and frame window
npm run app:build   # app:data, then the Vite bundle into mobile/dist
npm run app:icons   # redraw resources/icon.png and the launch screens
npm run app:dev     # the app bundle in a desktop browser, no Capacitor
npm run app:sync    # app:build, then copy into the Xcode project
npm run app:open    # open ios/App/App.xcworkspace
```

`npm test` covers the part that would be silent if it broke: that the app and
the site put the same show on the same day, and that the rotation shipped in
the app names no show.

## Running it on a phone

Xcode is the one thing this repo can't do for you.

1. Install Xcode from the App Store, then point the tools at it:
   `sudo xcode-select -s /Applications/Xcode.app/Contents/Developer`
2. `npm run app:sync`
3. `npm run app:open`
4. In Xcode: select the **App** target → Signing & Capabilities → pick your
   team. The bundle id is `fun.retrotv.app`.
5. Run on a simulator or a connected phone.

CocoaPods is already installed and `ios/App/Podfile.lock` is committed. Without
Xcode, `cap sync` fails on its `pod install` step (CocoaPods shells out to
`xcodebuild`); `npx cap copy ios` copies the web assets without it.

Built and run on the iPhone 17 simulator (iOS 27.3, Xcode 27.3) on 2026-12-22.

### Two patches to Capacitor's generated project

Capacitor 7.6.11 still generates a project that a current Xcode refuses to
build or run. Both fixes live in `ios/`, which is committed, so they survive
`cap sync` — but `cap add ios` would regenerate the project without them, and a
Capacitor upgrade may reintroduce either.

**The UIScene lifecycle.** iOS 26 and later terminate an app that was built
against their SDK and has no `UIApplicationSceneManifest`; it dies in about a
second, before any of our code runs, with `EXC_BREAKPOINT` inside
`_UIApplicationEvaluateRuntimeIssueForNoSceneLifecycleAdoption`. Capacitor's
template predates scenes, so `ios/App/App/SceneDelegate.swift` supplies the
missing half and `Info.plist` gained the manifest. Delete both if Capacitor's
own template adopts scenes later.

**The deployment target.** Capacitor pins pods to iOS 14; Xcode 16 and later
refuse anything below iOS 15. `Podfile` now sets `IOS_DEPLOYMENT_TARGET` to
16.0 and a `post_install` hook holds every pod there, because Capacitor's own
`assertDeploymentTarget` only ever raises a pod to 14. iOS 16 is the floor the
web bundle already assumes — `mobile/vite.config.ts` compiles for `safari16` —
so lowering it would ship JavaScript the OS can't parse.

## What the app does that the site can't

- **Plays offline.** `scripts/build-app-data.ts` copies a window of frames —
  7 days back, 60 forward by default — into the bundle, and `mobile/src/frames.ts`
  downloads the next few days to `Directory.Data` as you play. Anything outside
  the window streams from retrotv.fun and is cached on the way through.
  `APP_BUNDLE_ALL=1 npm run app:data` bundles all 366 shows instead (~132 MB).
- **Reminds you.** One repeating local notification at an hour you choose. No
  push, no APNs, no server: every future puzzle is already derivable on the
  device. The text never names the show.
- **Keeps your streak.** Every save is mirrored into `UserDefaults` through
  `@capacitor/preferences` and read back at launch, because iOS can clear a web
  view's `localStorage` under storage pressure and does clear it on reinstall.
- **Feels like an app.** Four tabs, portrait only, safe-area insets, no
  rubber-banding, haptics on a guess landing, the native share sheet.

## When the rotation changes

`build_rotation.py` appends new shows to `src/data/rotation.json` and a segment
to `schedule.json`. The app carries its own copy of both, so after that runs:

```bash
npm run app:data && npm test
```

Then ship an app update. Until one goes out, installed apps keep playing the
right puzzle — the rotation and schedule they already have cover it — they just
stream the frames for any show added after their build.

## Before the first submission

- [ ] Apple Developer Program membership ($99/yr) and an App Store Connect record
- [ ] Bump `MARKETING_VERSION` / `CURRENT_PROJECT_VERSION` in Xcode
- [ ] Screenshots for the 6.9" iPhone (and 13" iPad if you keep iPad support)
- [ ] A privacy policy URL — **retrotv.fun doesn't have one yet** — plus a
      support URL. The App Privacy answers are "no data collected": the app has
      no accounts, no analytics and no network calls except frame downloads.
- [ ] Age rating questionnaire
- [ ] `ITSAppUsesNonExemptEncryption` is already `false` in `Info.plist`, so
      TestFlight won't ask about export compliance on every build

Two risks worth going in with your eyes open:

- **Guideline 4.2 (minimum functionality).** Apple rejects websites in a
  wrapper. The offline play, the reminder, the share sheet and the haptics are
  the answer to that; a home-screen widget showing the day's first frame would
  be the strongest one, and it needs a small Swift extension Capacitor can't
  generate.
- **Guideline 5.2 (intellectual property).** The game is built on episode
  stills from TMDB and trademarked series titles. A store listing is a more
  visible target than a website, and TMDB's free tier is non-commercial — which
  is one more reason the app ships without the affiliate tiles.

## Not built yet

- A WidgetKit extension (needs native Swift and an App Group)
- Game Center leaderboards for streaks
- iCloud sync beyond what device backup already covers
- The app trusts the device clock for "today", so a player who changes it can
  play ahead. The site asks the server. This is the same bargain every offline
  daily game makes.

# Timeleft — Event discovery (take-home)

An event discovery feature for the Timeleft app, built with **Expo SDK 58 · React Native 0.88 · TypeScript · Expo Router**. It runs in **Expo Go** on the iOS simulator and Android emulator — no native build needed.

| Discover (iOS)                                             | Details (iOS)                                             | Filters (Android)                                             | Discover (Android)                                             |
| ---------------------------------------------------------- | --------------------------------------------------------- | ------------------------------------------------------------- | -------------------------------------------------------------- |
| <img src="docs/screenshots/ios-discover.png" width="200"/> | <img src="docs/screenshots/ios-details.png" width="200"/> | <img src="docs/screenshots/android-filters.png" width="200"/> | <img src="docs/screenshots/android-discover.png" width="200"/> |

**Docs in this repo**

- [`Task_solution.md`](Task_solution.md) — the full plan: requirement map, decisions D1–D18, architecture, UX spec, test strategy, milestones, status rule, open questions.
- [`docs/design-system.md`](docs/design-system.md) — colours, type, spacing and components, taken from the real Timeleft app.
- [`docs/api-snapshot/SUMMARY.md`](docs/api-snapshot/SUMMARY.md) — profile of the real API data and its anomalies.
- [`docs/ai-history/`](docs/ai-history/README.md) — the raw AI conversation history (mandatory deliverable).

---

## How to run

**Requirements:** Node 20+ (tested on 24), npm, Xcode with an iOS simulator and/or Android Studio with an emulator.

```bash
npm install
npx expo start          # then press i (iOS) or a (Android) — or: npm run ios / npm run android
```

- No API keys or env setup. The app reads the live endpoint from the brief (`EVENTS_URL` in `src/features/events/api/fetchEvents.ts`), so the simulator needs internet access.

- The project uses SDK 58. If the simulator has an older **Expo Go**, the Expo CLI offers to install the matching version (accept it).
- First launch shows a short **onboarding**. "Use my location" picks the nearest city; the iOS simulator defaults to Cupertino (no events there), so you'll land on the city picker. To see the GPS path, set the simulator to Paris first:

  ```bash
  xcrun simctl location booted set 48.8606,2.3376
  ```

  Settings → _Replay welcome_ shows the onboarding again.

**Share links are https (D7).** Sharing produces `https://mykyta-ciphercross.github.io/timeleft-test-task/e/?k=<event key>`, which is tappable in any messenger. That small GitHub Pages page (source in [`site/`](site/), deployed by [`.github/workflows/pages.yml`](.github/workflows/pages.yml)) has an **Open in the app** button: `timelefttesttask://event/<key>` for a build or, when the link was shared from Expo Go, the sender's `exp://…/--/event/<key>` link carried along as `&app=`. That dev link is only accepted for a local-network Metro (`192.168.*`, `10.*`, `localhost`…) and the same event key, so the page can't be used to make Expo Go load someone else's code, or as an open redirect.

**Deep links** (what the page opens; you can also fire them directly). Keep Metro running (`npx expo start`, then `i`/`a` so the app is open) and use the port Metro prints if it isn't 8081:

```bash
# Expo Go (iOS simulator / Android emulator): note the /--/ separator
npx uri-scheme open "exp://127.0.0.1:8081/--/event/evt_780~29~12" --ios
npx uri-scheme open "exp://127.0.0.1:8081/--/event/evt_780~29~12" --android
# Unknown event → "Oops, this event isn't available"
npx uri-scheme open "exp://127.0.0.1:8081/--/event/evt_99999" --ios
# Dev / production build: the custom scheme
npx uri-scheme open "timelefttesttask://event/evt_780~29~12" --ios
```

**Checks**

```bash
npm test                # Jest: 348 tests, a few seconds
npm run typecheck       # tsc --noEmit
npm run lint            # expo lint (ESLint + Prettier)
npm run snapshot:events # re-download the API and refresh docs/api-snapshot
```

---

## What's in the app

| User story                                              | Where                                                                                                                                                                          |
| ------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Browse events in different cities                       | **Discover**: serif headline with the city ("Meet people in _Paris_ ▾") that opens a city picker; virtualised list (FlashList v2) of Timeleft-style cards.                     |
| Filter and sort                                         | **Filters** sheet (city, area, type, when, only with spots left) with draft state — _Clear / Cancel / Show N events_. **Sort** sheet (soonest, most popular, most spots left). |
| Search without worrying about spelling, case or accents | Typo-tolerant search over type, area, city and country: `zurik` → Zürich, `sao paulo` → São Paulo, `dinenr` → Dinner, `run paris` (AND).                                       |
| See popularity and space at a glance                    | Fill bar in the event-type colour + "8 spots left" / "Almost full · 2 left" / "Full".                                                                                          |
| Tap into an event                                       | **Details**: date and time (device time + city time when they differ: "2:00 AM in Bangkok"), area, availability, status.                                                       |
| See when an event takes place                           | "Today" / "Tomorrow" / "Saturday 5 December", in the device's time zone and 12/24 h convention.                                                                                |
| Share a single event                                    | Share button → native share sheet with an https link (GitHub Pages landing page that opens the app) and the time in the event city ("20:30 (Paris time)").                     |
| Open a shared event                                     | Deep link to `event/<key>`, warm or cold (in Expo Go, cold starts go through a small fallback — see Known limitations); unknown key → friendly "not available" screen.         |
| Refresh                                                 | Pull to refresh (spinner only for refreshes you start).                                                                                                                        |
| Status summary                                          | One line of chips: **All · Upcoming · Live · Past · Cancelled** with counts that follow search and filters. The chips are also the status filter.                              |

**Extras** agreed during planning: onboarding with a location step, default city from GPS (re-checked on every launch), **Book** with confetti + haptics ("Going ✓", fill bar updates), **My bookings** tab, **Manage** (cancel booking), **Settings** (location switch, city, replay welcome), dark mode, the API-down easter egg ("Seems like the API was taken down, hope the candidate is good 😉").

---

## Architecture

```
API ─► fetchEvents (timeout, typed errors) ─► parse (zod, per item) ─► normalise ─► TanStack Query cache
                                                                                         │
     discover store (search, filters, statuses, sort, city) · bookings · now (1 min tick) ┤
                                                                                         ▼
                     pure selectors: toEventView → filters → search → [status counts] → status → rank
                                                                                         │
                                                                                         ▼
                                                                              screens / components
```

```
src/
  app/                 routes only (Expo Router): (tabs), event/[key], onboarding/*, sheets
  features/
    events/            api · domain (schema, normalise, status, availability) · selectors · hooks · components · screens
    bookings/          persisted store · My bookings · Manage sheet
    location/          city table, nearest city, permission + detection, cold-start re-check
    onboarding/        prefs store, welcome / location / city steps
    settings/
  shared/              ui (theme tokens + primitives), lib (dates, text folding, hydration…), query provider
  test/                fixtures and render helpers
```

- **Data is cleaned once, at the boundary.** Each item is validated on its own: missing values are repaired or flagged, wrong types drop only that item. A response that isn't an array, or has no valid item, is a "format changed" error.
- **Things that change over time are derived, not stored.** Status (vs `now`) and availability (vs your bookings) are computed per render from the cached events, so the cache stays equal to what the server sent.
- **Selectors are pure functions**, which is where most tests live.
- **State:** TanStack Query for server data (focus + network managers wired for React Native); zustand for UI state, persisted with AsyncStorage only where it matters (city, bookings, onboarding prefs). The splash screen stays up until saved data has loaded, so nothing flashes its default state.
- **No new native modules beyond Expo Go's** — everything runs in Expo Go.

---

## Decisions and trade-offs

The full list (D1–D18) with reasoning is in [`Task_solution.md` §3](Task_solution.md). The ones that shape the app:

1. **The API data is messy on purpose, so it's validated and normalised.** 1,200 events include `"  DRINK "`, `null` types, missing zones/cities/dates, `booked > capacity`, `0/0` capacity, a duplicated id, and stale statuses ([anomalies](docs/api-snapshot/SUMMARY.md)). A test runs the real snapshot through the pipeline and checks every flag against an independent count.
2. **Status is computed on the client (D2).** The server's `status` was generated once (~25 Nov, the file's `last-modified`) and goes stale; 12 more events carry statuses that contradict their dates (planted noise); `live` never appears. Rule: `cancelled` is kept; otherwise upcoming → live (2 h window, an assumption) → past from the date. Disagreements are logged for the backend team. Details in [`Task_solution.md` §11](Task_solution.md).
3. **Composite event key `id~zoneId~cityId` (D12).** `evt_219` is two different events (Paris and London). Keys are unique across the whole dataset; links use them, with a plain-id fallback.
4. **Device time everywhere (D1)**, city time on details when it differs, city time in share messages (the friend may be elsewhere).
5. **Summary chips are the status filter, with faceted counts (D3/D4).** Past events are hidden by default but stay one tap away ("Past 216", or "Show past events" at the end of the list).
6. **Incomplete events go last (D6).** No date, no location or no usable capacity can't be placed by a sort, so they follow all complete events, whatever the sort, and stay searchable. Over-booked counts as Full.
7. **Own search matcher instead of Fuse.js.** Every typed word must match (AND), short words stay anchored to word starts, typos allowed from 4 letters. Predictable, no dependency, ~3 ms per keystroke over 1,200 events in Jest (`src/features/events/__tests__/perf.test.ts`) (Hermes on a phone is a few times slower — still far below a frame).
8. **Native sheets, no bottom-sheet library.** Short sheets (sort, manage) are Expo Router `formSheet`s sized to their content. Long ones (filters, city picker) are `modal` routes — a native page sheet on iOS — because a fixed-detent `formSheet` pushed the title above the sheet edge on iOS (verified in the simulator). `@gorhom/bottom-sheet` was ruled out: no official Reanimated 4 support.
9. **Timeleft look without Timeleft's fonts.** Colours and sizes come from the real app; the proprietary fonts are replaced by open-licence lookalikes (Newsreader + Inter). Two colours were darkened to pass WCAG AA (enforced by a test).
10. **Bookings are local and fake (D9).** Persisted on the device; our own booking is added to the server count. A booked event that disappears from the API is hidden from My bookings (it stays saved).
11. **Location without reverse geocoding (D8).** The nearest of the 14 cities within 100 km, from a static coordinate table — avoids "Lisbon" vs "Lisboa" mismatches. Re-checked on every launch while allowed; a manual choice made meanwhile always wins.

**Known limitations**

- **Expo Go shows its own location-permission text**, not ours (ours is in `app.json` and applies to dev/production builds).
- **Expo Go cold-start deep links:** the app receives the right URL but Expo Router opened `/`. `useColdStartLinkFallback` navigates once in that case; it's a no-op in builds. Warm links work natively.
- **The https share link goes through a landing page, not a universal link.** True universal links / App Links need an `apple-app-site-association` / `assetlinks.json` file at the domain root (not possible on a GitHub _project_ page), associated-domains entitlements and a dev build, which Expo Go can't do. The page bridges that with one extra tap (no auto-redirect: Safari shows an "invalid address" alert when the app isn't installed). A link shared from Expo Go only opens on the same network as the sender's running Metro.
- **Web is not a target** (the template's web setup was removed).

---

## Testing

**348 tests (Jest 30 + React Native Testing Library 14 + `expo-router/testing-library`).** Unit and component tests sit next to the code in `__tests__/` folders; route-level behaviour is tested with `expo-router/testing-library` in the root `__tests__/routing.test.tsx` (files under `src/app/` are routes only). There is **no E2E suite** today. I focused on what can be wrong _without anyone noticing_: a broken layout is obvious in a simulator, but a wrong count, a stale status or a dropped event isn't.

| Layer         | What's covered                                                                                                                                                                      | Why                                                             |
| ------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------- |
| Data pipeline | Per-item validation, every anomaly type, composite keys, and the **real 1,200-event snapshot** matched against an independent anomaly count                                         | The data is deliberately broken; this is where silent bugs live |
| Domain rules  | Status rule boundaries, availability thresholds, booking blockers, our booking counted                                                                                              | Business rules with edge cases                                  |
| Selectors     | Search (typos, accents, French, AND, anchoring), filters incl. weekend edges and time zones, faceted counts, ranking with incomplete-last, chip toggling                            | Pure functions, cheap to test thoroughly                        |
| API layer     | Error mapping (offline / 404 / 5xx / timeout before and during the body / invalid JSON / format change), retry policy, cancellation, structural sharing                             | The easter-egg and banner states depend on it                   |
| Screens       | Discover states (skeleton, errors, banner, empty states), sheets (draft / apply / cancel / clear), details (every deep-link state), booking flow, onboarding paths, Settings switch | User-visible flows, with fetch / location / router mocked       |
| Routing       | Tabs, event deep link, not-found, onboarding gate (incl. before saved data loads)                                                                                                   | The deep-link contract                                          |
| Platform      | Date formatting with pinned locale/zone, a non-Gregorian device locale, cold-start link parsing, persisted-store hydration                                                          | Hermes/Intl and storage quirks                                  |
| Design        | WCAG contrast of the palette in light and dark                                                                                                                                      | Accessibility regressions are invisible in code review          |

**With more time:** Maestro E2E on both platforms (onboarding, cold-start deep link, pull to refresh, booking), visual regression screenshots, a FlashList scroll benchmark on a low-end Android device, and contract tests against a mock server.

The app itself was also checked by hand in the iOS simulator (iPhone 17 Pro) and an Android emulator (Pixel 10 Pro), in light/dark and at the largest Dynamic Type size.

---

## Questions and ambiguities in the brief

1. **Is `status` computed per request or when the file is generated?** Is there a `live` state, and how long do events last? (We compute status on the client; see D2.)
2. **Can ids be unique?** `evt_219` is two events. (Composite key workaround.)
3. **Is `brunch` a real type?** (Shown as a neutral "other" type.) The brief's example uses `"Coffee"`, which never appears.
4. **Which time zone should we show?** (Device time, city time on details.)
5. **Should the summary reflect filters?** (Yes — faceted counts.)
6. **Should past events be shown?** ("Upcoming" says no — hidden by default, one tap away.)
7. **What should a deep link to a missing event do?** (Friendly not-available screen.)
8. **Could the API send city coordinates and time zones, and offer a single-event endpoint and pagination?** Today a deep link must fetch the whole list.
9. **What should "Book" do?** (A local, fake booking with a celebration.)
10. **How long does an event last?** Needed for a real "live" state; we assume 2 hours.

---

## What I'd improve with more time

- **Backend:** single-event endpoint, pagination or city-scoped queries, unique ids, coordinates + time zones per city, an explicit `live` state.
- **Product:** day section headers in the list, a pinned search bar while scrolling, recently viewed events, bookings synced to an account, push reminders.
- **Engineering:** offline cache persistence (TanStack persister), Sentry for the data-issue log, universal links with a dev build, Maestro E2E in CI, i18n of UI strings (dates are already locale-aware).

---

## How I worked with AI

I used **Claude Code** for the whole task. The raw transcripts are in [`docs/ai-history/`](docs/ai-history/README.md) (gzipped JSONL; only my email address is masked).

1. **Planning first, no code:** read the brief, profiled the real API (which surfaced the data problems and the stale-status finding), and wrote [`Task_solution.md`](Task_solution.md). I made the product decisions; the AI proposed options and pointed out gaps.
2. **Design from the real app:** I gave two Timeleft screenshots; colours were sampled from the pixels and sizes measured into [`docs/design-system.md`](docs/design-system.md).
3. **Milestones 0–10, one at a time.** After every milestone an **independent review agent** read the diff with fresh eyes; its findings were fixed in a separate commit (`fix: address review of milestone N`), so the git history shows both the work and the corrections.
4. **Verified in the real runtime, not just tests:** library facts were checked against the SDK 58 docs, Hermes behaviour with an on-device spike, and every milestone was clicked through in the simulator — which caught bugs tests couldn't (sheet titles cut off, Android text truncation, an Expo Go cold-start quirk).

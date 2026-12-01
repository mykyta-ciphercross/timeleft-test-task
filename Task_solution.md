# Task solution plan: event discovery

Working plan for the Timeleft event discovery test task (`Task.md`). It records what we build, how and why.

Related docs:
- `docs/api-snapshot/SUMMARY.md`: profile of the real API data (rebuild it with `node scripts/snapshot-events.mjs`).
- **`docs/design-system.md`**: the visual language (colours, fonts, sizes, components) taken from the real Timeleft UI. Every UI sketch in this file follows it.

Legend: ✅ agreed · 🟡 proposed, waiting for sign-off

---

## 1. Scope

| Priority | What | Why |
|---|---|---|
| **Must** (brief) | Discover screen (search, filters, sort, status summary, list), event details, share, deep link with not-found state, pull-to-refresh, data hardening, tests, README | Every user story and deliverable in `Task.md` |
| **Should** (our additions) | Onboarding with a location step, default city from GPS, Settings tab, My bookings tab, Book + confetti, API-down easter egg | Strong mobile UX. Makes "Book" and location feel finished. |
| **Could** (more time) | Universal links, offline cache persistence, day section headers, Maestro E2E | Listed in the README under "more time" |

We build the Must items first (§10), so the core is complete even if time runs short.

Out of scope: real booking, auth, a backend, analytics, i18n beyond locale-aware formatting.

## 2. Requirements → solution

### 2.1 Product brief and user stories

| Requirement (`Task.md`) | Solution | Where |
|---|---|---|
| Browse upcoming events in a scrollable screen | FlashList v2 over normalised events. Past events are hidden by default (D4). | Discover |
| Event has type, date, location, capacity, status | Normalised `DiningEvent` model (§4.2) | Domain |
| 1,000+ events in some cities | Virtualised list. Normalisation runs once, outside render. Pure selectors with `useMemo`. Search input deferred. | Discover |
| High-level stats: **total** and counts by status | One-line chips: **All N** · Upcoming · Live · Past · Cancelled. Counts reflect the current search and filters, and chips with a zero count hide (D3). | Discover |
| Browse events in different cities | The city in the serif headline ("Meet people in **Paris ▾**") is the city picker: it comes from GPS or a manual choice and switches in one tap. "All cities" option. | Discover |
| Filter and sort | Filter sheet (Apply/Clear/Cancel). Sort sheet (tap applies). | Sheets | Short sheets (sort): expo-router **`formSheet`** with `'fitToContents'`. Long sheets (filters, city picker): **`modal`** route = native iOS page sheet (swipe down to dismiss), full-screen slide-up on Android. | **M5 finding (iOS):** inside a `formSheet` the screen box is window-height and bottom-anchored, so with a fixed detent or a scrolling body the title ended up above the sheet edge. `fitToContents` works for short content. Title and footer are drawn by `SheetLayout` (no native header in sheets; the native footer is Android-only). No `@gorhom/bottom-sheet`. |
| Search ignoring spelling, case and accents | Text normalised once (NFD, accents stripped, lowercase, trimmed). Fuzzy matching with Fuse.js on type, zone and city. | Discover |
| See popularity and space at a glance | Fill bar coloured by event type, plus a label: "8 spots left" / "Almost full" / "Full" | Row + Details |
| Tap into an event | Push `event/[key]` | Details |
| See when it takes place | Device time zone. Row shows relative day + time. Details also shows city time (D1). | Row + Details |
| Share a single event | Native `Share` with an https link to a GitHub Pages landing page that opens the app (D7) | Details header |
| Open a shared event in the app | Expo Router deep link. Cold start shows a skeleton, then the event or a not-found state (D5). | Details |
| Refresh for latest availability | FlashList `onRefresh` + `refetch` | Discover |
| Lightweight status summary (upcoming, live, past) | Status computed on the client, including `live` (D2, §11) | Discover |

### 2.2 Delivery requirements

| Requirement | Plan |
|---|---|
| GitHub repo, clone and run on a simulator, **Expo Go accepted** | Every dependency is either pure JS or bundled in Expo Go (checked in §7). Create a GitHub remote before the first push. |
| Working UI, not just code that compiles | Run on the iOS simulator and an Android emulator at each milestone. Screenshots in the README. |
| Keep git history | One or more commits per milestone (§10) |
| Full raw AI conversation export (mandatory) | Export the Claude Code session transcripts (`.jsonl` from `~/.claude/projects/<project>/`) into `docs/ai-history/`, plus a short index file |
| Tests (required) + README section on what, why and what's next | §8 |
| README: how to run, decisions and trade-offs, improvements, questions, extras | Built from this file (§12 open questions) and `docs/api-snapshot/` |

## 3. Product decisions

| # | Topic | Decision | Status |
|---|---|---|---|
| D1 | Time zone | Device time everywhere. Details also shows "20:30 in Paris" when the city's time differs. | ✅ |
| D1a | City time on the list | Not shown on the list (no long-press or tooltip). Details only. | ✅ |
| D2 | Status source of truth | Computed on the client from the date. `cancelled` from the server is kept. Disagreements are logged for the backend. Full rule and evidence in §11. | ✅ |
| D3 | Summary | Reflects what's on screen. Each status count uses every filter **except** status, so "Past 280" stays visible while past events are hidden. Tapping a chip toggles that status. "All" selects every status. | ✅ |
| D4 | Past events | Hidden by default. Two ways back: the Past chip, or the "Show past events (N)" button at the end of the list. | ✅ |
| D5 | Missing event on deep link | "Oops, this event isn't available" + a **Discover events** button. Skeleton while data loads. | ✅ |
| D6 | Over-booked and incomplete events | Over-booked counts as **Full**. "Incomplete" events (no or invalid date, no location or city, capacity ≤ 0, or no booked count; §5.7) go **after all complete events, whatever the sort**, and stay searchable. See §5.7. | ✅ |
| D7 | Link format | Shared: `https://mykyta-ciphercross.github.io/timeleft-test-task/e/?k=<key>` (GitHub Pages page in `site/`, per the original architecture idea). Its "Open in the app" button opens `timelefttesttask://event/<key>`, or, for a link shared from Expo Go, the `exp://…/--/event/<key>` link (`Linking.createURL`) carried as `&app=`. That one is only accepted for a local-network dev server and the same key, so the page can't make Expo Go load someone else's code. | ✅ |
| D8 | Default city | Onboarding: welcome → location explanation → system prompt. GPS city is saved and **checked again at every cold start** while permission is granted and the Settings switch is on. Denied or no nearby city → city picker with **Paris** preselected. Details in §5.1. | ✅ |
| D9 | Booking | Book → confetti + haptic → **"Going ✓"**. The fill bar updates straight away (booked + 1). Disabled for full, live, past, cancelled or incomplete events. Nothing is sent to a server. | ✅ |
| D10 | Row layout | **Timeleft-style card** (design-system §4.2): type bubble, three text lines (type · area / date / time · availability), a 4 pt fill bar and the black arrow. Each type has its own colour and icon: dinner orange, drink green, run blue, other pink. This replaces the earlier "two compact lines" so it matches the real app. | ✅ |
| D10a | Visual language | Copied from the real Timeleft UI: cream canvas, white cards, black round buttons, a serif headline with the city in muted grey, the brand gradient. Proprietary fonts are replaced by open-licence lookalikes (Newsreader + Inter). | ✅ |
| D11 | Tabs | Three tabs: **Discover · My bookings · Settings** | ✅ |
| D12 | Event identity | Composite key `id~zoneId~cityId` (missing parts become `x`). Checked: 1,200 unique keys for 1,200 events. `evt_219` becomes `evt_219~3~1` (Paris) and `evt_219~28~11` (London). | ✅ |
| D13 | Sort UI | Bottom sheet with a radio list. Tapping an option applies it and closes the sheet. | ✅ |
| D14 | API failure | Error types with their own copy, including the easter egg "Seems like the API was taken down, hope the candidate is good 😉". See §5.8. | ✅ |
| D15 | Bookings persistence | Saved to AsyncStorage so My bookings survives an app restart | ✅ |
| D16 | Undo a booking | When an event is booked, the details page shows **Going ✓** + a **Manage** button. Manage opens a sheet with "Cancel booking" (destructive, asks for confirmation). Details is one route whether it's opened from Discover or My bookings, so Manage appears wherever the event is booked. | ✅ |
| D17 | Replay onboarding | "Replay welcome" row in Settings, so reviewers can see onboarding again without reinstalling | ✅ |
| D18 | Routes folder | Move `app/` to `src/app/`, as `AGENTS.md` says | ✅ |

## 4. Architecture

### 4.1 Layers

```
fetch (timeout, typed errors) ─► parse (zod, one item at a time) ─► normalise ─► TanStack Query cache ['events']
                                                                                    │
  filters store · search text · now (ticks every minute) · bookings store ─────────┤
                                                                                    ▼
                 pure selectors: applyBookings → filter → search → rank & sort → summarise
                                                                                    │
                                                                                    ▼
                                                                     screens / components
```

- **Parse one item at a time.** One bad event never breaks the list. Invalid items are dropped and reported (`reportDataIssue`).
- **Normalise once** in the query function: key, type label and colour token, `startsAt`, location, availability inputs, search string, `issues[]`.
- **Things that change over time are computed in selectors, not stored.** Status depends on `now`, and availability depends on bookings. That keeps the cache equal to what the server sent.
- **Selectors are pure functions**, so they're easy to unit-test. `useDiscoverEvents()` puts them together with `useMemo`.

### 4.2 Domain model (sketch)

```ts
type EventKey = string;                               // `${id}~${zoneId}~${cityId}`
type EventStatus = 'upcoming' | 'live' | 'past' | 'cancelled' | 'unknown';
type TypeTone = 'dinner' | 'drink' | 'run' | 'other'; // drives colour + icon

interface DiningEvent {
  key: EventKey;
  id: string;                    // server id (not unique!)
  type: string;                  // normalised: 'dinner' | 'brunch' | …
  typeLabel: string;             // 'Dinner' · 'Brunch' · 'Event' (fallback)
  tone: TypeTone;
  startsAt: Date | null;
  location: { zoneId: number; zoneName: string | null; cityId: number | null; cityName: string | null; country: string | null } | null;
  booked: number | null;
  capacity: number | null;
  serverStatus: string | null;
  searchText: string;            // 'dinner le marais paris france'
  issues: EventIssue[];          // 'missing-date' | 'over-booked' | 'zero-capacity' | 'type-unknown' | …
  isIncomplete: boolean;         // no date || no location || capacity ≤ 0 || booked missing
}

// computed per render from (event, now, bookings)
interface EventView extends DiningEvent {
  status: EventStatus;
  isMine: boolean;
  effectiveBooked: number | null;           // booked + (isMine ? 1 : 0)
  availability:
    | { kind: 'open' | 'almostFull'; spotsLeft: number; fill: number }  // almostFull: fill ≥ 0.8
    | { kind: 'full'; spotsLeft: 0; fill: 1 }                           // includes over-booked
    | { kind: 'unknown' };
  canBook: boolean;
}
```

### 4.3 State

| State | Owner | Saved? |
|---|---|---|
| Server data | TanStack Query `['events']`: staleTime 60 s, 2 retries for network/5xx errors, none for schema errors. `focusManager` hooked to `AppState`, `onlineManager` to `expo-network`. | No (cache persistence is "more time") |
| Applied filters, sort, status chips | zustand `filtersStore` | No |
| Draft filters while the sheet is open | Local state in the sheet | No |
| Search text | Local to Discover + `useDeferredValue` | No |
| City selection `{ cityId, source: 'gps' \| 'manual' \| 'default' }` + last GPS fix | zustand `locationStore` | Yes |
| Onboarding done, "use location" preference | zustand `prefsStore` | Yes |
| Bookings `Set<EventKey>` | zustand `bookingsStore` | Yes (D15) |
| `now` | `useNow(60_000)` hook, also updates when the app returns to the foreground | No |

Saved stores use zustand `persist` + `@react-native-async-storage/async-storage`. The app waits for them to load (hydrate) before choosing between onboarding and the tabs, so nothing flashes.

### 4.4 Routes (Expo Router)

```
src/app/
  _layout.tsx               Root Stack + providers. Guard: !onboarded → onboarding group (Stack.Protected, check v58 docs)
  onboarding/
    _layout.tsx             Stack, no back gesture to the tabs
    welcome.tsx             Step 1
    location.tsx            Step 2: explain → system prompt
    city.tsx                Step 3 (only if denied / no nearby city): city picker, Paris preselected
  (tabs)/
    _layout.tsx             Discover · My bookings · Settings (icons from expo-symbols)
    index.tsx               Discover
    bookings.tsx            My bookings
    settings.tsx            Settings
  event/[key].tsx           Event details (+ not-found state)
  filters.tsx               formSheet: filters
  sort.tsx                  formSheet: sort
  city-picker.tsx           formSheet: city picker (Discover headline city, Settings)
  manage-booking.tsx        formSheet: cancel booking (D16)
  +not-found.tsx            Unknown route
```

Deep-link lookup for `event/[key]`:
1. Exact key match.
2. Otherwise, if the parameter has no `~` (an old-style plain id): the first event with that id.
3. Otherwise: not found.

Deep links skip onboarding. Someone who opens a shared link sees the event right away, and onboarding runs on their next normal launch.

### 4.5 Folder layout

```
src/
  app/                          routes only
  features/
    events/   api/ domain/ selectors/ hooks/ components/
    bookings/ store/ components/
    location/ store/ hooks/ cities.ts (id → coords + IANA tz)
    onboarding/ components/
    settings/ components/
  shared/
    ui/
      theme/ colors.ts, typography.ts, spacing.ts, useTheme()   (from docs/design-system.md)
             Text, Chip, Button (pill / round arrow / round icon), OptionCard, TypeBubble,
             FillBar, ProgressBar (gradient), Sheet layout, EmptyState, ErrorState, Confetti
    lib/     normaliseText, formatDate, haversine, reportDataIssue, useNow
  test/      fixtures (one event per anomaly + trimmed real data), render helpers
```

## 5. UX spec (in place of the missing design)

Visual details (colours, fonts, sizes, component anatomy) are in **`docs/design-system.md`**. This section covers flows and behaviour.

### 5.1 Onboarding and location (D8)

```
Welcome ──Get started──► Location explainer ──Continue──► iOS/Android system prompt
                              │                                   │
                              └─Choose city instead──┐     granted│        denied
                                                     ▼            ▼           ▼
                                               City picker ◄── no nearby city   │
                                             (Paris preselected) ◄──────────────┘
                                                     │
                                                     ▼
                                                 Discover
```

- **Look**: matches Timeleft's "Personnalité" onboarding. A gradient progress bar (1/3 → 3/3), serif headlines with one italic accent word, and big white option cards. See design-system §4.4.
- **Welcome**: one screen with the value proposition ("Meet new people over dinner, drinks and runs") and a **Get started** button.
- **Location explainer**: says why, in plain words. "We use your location once to show events in your nearest city. It stays on your device." That's true, because matching is local.
  - The main button says **Continue** and opens the system prompt.
  - A secondary button, **Choose city instead**, gives the manual alternative that App Store guideline 5.1.1 asks for ("provide alternative solutions for users who don't grant consent").
- **Location purpose string** set through the `expo-location` config plugin in `app.json`. It is used in dev and production builds; Expo Go shows its own string.
- **City matching**:
  - Uses a static table of the 14 cities: id, coordinates and IANA time zone.
  - Nearest city within 100 km wins. No reverse geocoding, which avoids localised-name mismatches.
  - A city id the API returns that isn't in our table can't be matched by GPS, but it can still be picked by hand.
- **Cold start**: if onboarding is done, the "Use my location" switch is on and permission is still granted:
  - Read the last known position, otherwise the current position (low accuracy).
  - Re-match the city, then save the fix and the city.
  - No fix, or no nearby city → keep the remembered city.
  - This runs after the first render, so it never blocks the list.
- **Manual change in Discover** (tapping the headline city): applies now, and is overridden by GPS at the next cold start while GPS is on. That follows the "re-check every session" rule. Turning the switch off makes a manual choice stick.
- **Simulator**: iOS reportedly defaults to Cupertino, which lands on "no nearby city → picker with Paris". The README explains how to set the simulator's location to Paris.

### 5.2 Discover

```
┌──────────────────────────────────────┐   bg.canvas (cream)
│ Hi there 👋                     (⚙)  │   callout · round button
│ Meet people in                       │   display serif
│ Paris ▾                              │   display serif, muted → city picker
│ 🔍 Search type, area or city…        │   search field
│ [All 314][Upcoming 312][Past 280] …  │   status chips (toggle), scroll sideways
│ [Filters •2] [Soonest ▾]             │   open the filter / sort sheets
│ Upcoming events                      │   section
├──────────────────────────────────────┤   ↓ only the list scrolls below this line
│┌────────────────────────────────────┐│
││(🍴) Dinner · Le Marais          (→)││   white card, radius 20
││     Today                          ││
││     19:30 · 8 spots left           ││
││     ▓▓▓▓▓▓▓░░░░                    ││   fill bar in the type colour
│└────────────────────────────────────┘│
│┌────────────────────────────────────┐│
││(👟) Run · Montmartre          Full ││
││     Tomorrow                       ││
││     07:00 · Full                   ││
││     ▓▓▓▓▓▓▓▓▓▓▓                    ││
│└────────────────────────────────────┘│
│      [ Show past events (280) ]      │   footer
└──────────────────────────────────────┘
```

- 🟡 The greeting and headline scroll away with the list (they're the list header). The search field and chips stay pinned. That keeps the list tall on small phones.

- **States**: skeleton rows on first load · full-screen error (§5.8) · inline banner when a refresh fails but cached data is still there · an empty state per cause ("No results for 'xyz'", "No events match your filters", with Clear).
- **Pull-to-refresh** shows the spinner only for refreshes the user started.
- **Sort options**: Soonest (default) · Most popular (fill %) · Most spots left. Incomplete events always go last (§5.7).

### 5.3 Event card (D10)

The anatomy is in design-system §4.2:

- type bubble;
- **line 1**: type · area (adds the city when "All cities" is selected);
- **line 2**: relative or full date in bold;
- **line 3**: time · availability word;
- a 4 pt fill bar;
- the black arrow, which is replaced by a badge ("Live now", "Going ✓", "Cancelled", "Details TBA") when one applies.

Type colours: dinner orange · drink green · run blue · other pink. Each always comes with an icon and a label.

**Accessibility**: the whole card is one element with a combined label ("Dinner in Le Marais, Paris, today at 19:30, 8 spots left"). At large Dynamic Type sizes the lines wrap; nothing is truncated to an ellipsis.

### 5.4 Filter and sort sheets

- **Filters**: City (single select) · Area (multi select, depends on the city) · Type (multi select) · When (Any time / Today / Next 7 days / This weekend / Next 30 days) · Only with spots left.
- **Filter footer** stays fixed: **Clear** · **Cancel** · **Apply (N results)**. The live count tells you what Apply will give.
- **Sort sheet**: radio list (Soonest / Most popular / Most spots left). Tapping an option applies it and closes the sheet. Swiping down cancels.

### 5.5 Event details

- **Header**: type (in the type colour), area, city. Share button in the nav bar.
- **Body**:
  - Date and time in device time, plus city time when it differs.
  - Large fill bar with "23 / 40 booked" (bookings counted).
  - Status badge.
  - Location block: zone, city, country.
- **Bottom button**:
  - **Book** (black pill) → confetti in brand-gradient colours + haptic → **Going ✓** (outlined pill). The bar animates to the new value.
  - When booked: a **Manage** button next to "Going ✓" opens the manage-booking sheet, which has a "Cancel booking" button and asks for confirmation (D16).
  - Disabled with a reason ("This event is full", "Already started", "This event was cancelled", "Details not confirmed yet").

### 5.6 My bookings and Settings

- **My bookings**:
  - Serif `display` title "My bookings". List of booked events using the same event card: upcoming first, then past (dimmed).
  - Tapping a card opens details, which shows **Going ✓** + **Manage** (D16).
  - Empty state: "No bookings yet" + **Discover events**.
  - A booked event that is no longer in the API response is hidden (it stays in storage). Trade-off noted in the README.
- **Settings**:
  - **Use my location** switch:
    - Turning it on:
      - If permission was never asked → system prompt.
      - If it was denied and can't be asked again (iOS) → an alert that offers **Open Settings** (`Linking.openSettings()`). When the app comes back to the foreground, we check the permission again.
      - If granted → detect the city now.
    - Turning it off stops the app from using GPS. The app can't revoke the OS permission itself, and the switch's caption says so.
  - **City** row: "Paris · from your location / chosen by you". Tapping it opens the city picker. **Hidden while the city comes from GPS** (user test: a manual picker next to "Use my location" was confusing); the switch caption then names the current city. It stays when location is on but no Timeleft city is nearby, and comes back when location is turned off or the permission is revoked. No location fix turns the switch back off, as in onboarding.
  - **Replay welcome** (D17) · app version.

### 5.7 "Incomplete events always go last"

Some events can't be placed properly in a sort:

- **No date**: they can't be ordered by "Soonest".
- **Capacity 0/0 or no booked count**: they can't be ordered by "Most popular" or "Most spots left".
- **No location**: they can't be shown under a city.

Ranking works in two steps. First split the events into complete and incomplete. Then apply the chosen sort inside each group, and put the incomplete group after the complete one.

Example, sorted by Soonest: tonight's dinner, tomorrow's run, … every dated event …, then the event with no date ("Date TBA").

Search still finds incomplete events, so someone looking for one specifically can get to it. Events with no date have status `unknown`. They're grouped with Upcoming (they haven't happened) and appear at its end.

### 5.8 API failure handling (D14)

`fetchEvents` uses a 10-second timeout (`AbortController`) and turns every failure into a typed error.

| Error | Detected by | UI (no cached data) | Retries |
|---|---|---|---|
| `OfflineError` | `expo-network` reports offline, or fetch fails while offline | "You're offline. Connect to see events." + Retry | Automatic when the connection comes back |
| `ApiGoneError` | HTTP 404/410/5xx, DNS failure or timeout while online | 🕵️ **"Seems like the API was taken down, hope the candidate is good 😉"** + Retry | 2, with backoff |
| `SchemaError` | Body isn't JSON, isn't an array, or none of N > 0 items pass validation | 🧩 **"The API changed its JSON format. Hope the candidate is good 😉"** + Retry | None (retrying can't fix it) |
| Some items invalid | Parsing drops some items | Valid events show normally. Logged with `reportDataIssue`. | — |

If cached data exists, every error appears as a non-blocking banner above the list, and the data stays on screen.

## 6. Deep link and identity notes

- The share text is "Join me for Dinner in Le Marais, Paris on Tue 1 Dec at 19:30 👉 <link>". The link uses the composite key.
- The trade-off: if the backend moves an event to another zone, old links stop matching exactly. The plain-id fallback in §4.4 softens that. The real fix is unique ids from the backend (§12).
- The shared link is https and goes through the landing page in `site/e/` (D7). That page is a bridge, not a universal link: an AASA file must sit at the domain root, which a GitHub project page can't serve.
- Testing in Expo Go: `npx uri-scheme open "exp://127.0.0.1:8081/--/event/evt_1~1~1" --ios`. The README covers both Expo Go and dev builds.

## 7. Libraries

All installed with `npx expo install`. SDK 58 versions come from `node_modules/expo/bundledNativeModules.json` and were checked against the v58 docs on 2026-12-01. **All of these run in Expo Go.**

| Need | Choice | Notes |
|---|---|---|
| Server state | `@tanstack/react-query` | Pure JS. `focusManager` hooked to `AppState`, `onlineManager` to `expo-network`, as in the official RN guide. |
| Network status | `expo-network` ~58.0.6 | In Expo Go. Expo module preferred over NetInfo (`AGENTS.md`). |
| Validation | `zod` | Pure JS |
| List | `@shopify/flash-list` ~2.3.2 | In Expo Go. `onRefresh` + `refreshing`. **No `estimatedItemSize` in v2.** |
| Sheets | expo-router **`formSheet`** routes | No new dependency. Grabber is iOS-only. Android allows at most 3 detents. The native footer is Android-only and experimental, so we lay out our own footer inside a fixed detent. Spike first. Fallback `@expo/ui` BottomSheet. **No `@gorhom/bottom-sheet`**: it has no official Reanimated 4 support and has open bugs with it. |
| Client state | `zustand` + `@react-native-async-storage/async-storage` | Small, no providers. `persist` middleware. |
| Fuzzy search | **Own token matcher** (`selectors/search.ts`) over the pre-normalised `searchText` | Changed from Fuse.js in M4. Every typed word must match some event word (AND, so "run paris" narrows): substring, or one edit/transposition from 4 letters (two from 8). Predictable, no dependency, fully unit-tested. 1,200 events × a few words is far below a frame. |
| Location | `expo-location` ~58.0.23 | In Expo Go. Foreground, one-shot only. |
| Haptics | `expo-haptics` | Book feedback |
| Confetti | Our own small Reanimated component | Reanimated 4.7 is already installed |
| Dates | `Intl.DateTimeFormat` (Hermes), wrapped in `shared/lib/formatDate.ts` | **Spike (M1, Hermes on iOS):** the IANA `timeZone` option works, an unknown zone **throws** (guarded with `isValidTimeZone`), `formatToParts` works, and **`Intl.RelativeTimeFormat` is missing**, so "Today"/"Tomorrow" are our own code. Device time follows the locale's 12/24 h setting. No polyfill needed. Android not spiked yet (milestone 9). |
| Icons | `expo-symbols` (template) / `@expo/vector-icons` | Tab and type icons |
| Fonts | `expo-font` (template) + `@expo-google-fonts/newsreader` + `@expo-google-fonts/inter` | Open-licence lookalikes of the Timeleft brand fonts (design-system §2). Loaded at runtime, which works in Expo Go. The splash screen stays up until they're ready. |
| Gradient | `expo-linear-gradient` | Brand gradient for the onboarding progress bar. In Expo Go. |
| Styling | Plain `StyleSheet` + theme tokens + `useTheme()` | No styling library. Fewer dependencies, and tokens are the single source of truth. |
| Testing | `jest-expo` ~58 (**Jest 30**), `@testing-library/react-native` **≥ 14**, `expo-router/testing-library` | `renderRouter(…, { initialUrl })` for deep links. No `react-test-renderer`. |

## 8. Testing strategy

What to test first: **the parts that can be wrong without anyone noticing**. Bad data handling, status, search, filtering, ranking and summary logic all fail quietly. A broken layout is obvious in a simulator.

1. **Unit (most of the effort)**
   - `parse` / `normalise`: one fixture per anomaly in `docs/api-snapshot/anomalies.json`, plus composite-key uniqueness, including `evt_219`.
   - `resolveStatus`: cancelled kept · upcoming → live → past at the window edges · missing date → unknown · disagreement reported.
   - `search`: case, accents (`zurich` → Zürich, `sao paulo` → São Paulo, `malasana` → Malasaña), typos (`dinenr`), several words (`run paris`).
   - `filters` · `rank & sort` (incomplete events last for every sort) · `summarise` (status counts that ignore the status filter, total) · `availability` (thresholds, over-booked → full, booking +1) · `nearestCity` (Paris coordinates → Paris, Cupertino → none) · `fetchEvents` error mapping (offline / 404 / 500 / bad JSON / not an array / all invalid).
2. **Component (RNTL)**:
   - Discover with mocked fetch: renders · search narrows the list · a status chip toggles the list and the summary · empty state · the API-down easter egg + Retry.
   - Details: Book → "Going ✓" and the count goes up · disabled reasons.
3. **Routing (`renderRouter`)**: `/event/<key>` renders details · plain-id fallback · unknown key → not-found · onboarding guard redirects a fresh install.

With more time: Maestro E2E (onboarding, cold-start deep link, pull-to-refresh, booking), a 10k-event performance check, visual regression.

## 9. Risks

| Risk | Mitigation |
|---|---|
| Sticky footer in a native sheet on both platforms | ✅ Resolved in M5: the fixed-detent `formSheet` cut off the title on iOS, so long sheets use the planned fallback, a `modal` route (native page sheet on iOS) with our own pinned footer. Check Android in M9. |
| Deep links behave differently in Expo Go | `Linking.createURL` picks the right format. The README gives commands for Expo Go and dev builds. **M6 finding:** on a cold start Expo Go receives the right initial URL but the router opens `/`; `useColdStartLinkFallback` navigates once in that case (no-op in builds). Warm links work natively. |
| Custom-scheme links aren't tappable in many messengers | Shared links are https through a GitHub Pages landing page (D7). Real universal links (`associatedDomains` + AASA at a domain root + a dev build) stay out of scope; impossible in Expo Go. |
| Hermes `Intl` time-zone support | ✅ Works on iOS (M1) and Android (M9). No polyfill needed. Tests pin locale and zone. |
| Expo Go ignores our location purpose string | Documented in the README. A dev build shows ours. |
| The added scope (onboarding, bookings, settings) eats into core time | The Must milestones come first (§10). Each Should item is self-contained. |
| `Stack.Protected` API in SDK 58 | Check the v58 docs. Fallback: `<Redirect>` in the root layout. |

## 10. Milestones (commits per milestone, history kept)

**Must**
0. ✅ Hygiene: move to `src/app` (D18), clean the template, ESLint/Prettier, Jest 30 + RNTL 14, path alias. Theme tokens + fonts + base UI primitives (`docs/design-system.md`). Connect the GitHub remote (the user is creating the repo).
1. ✅ Domain: types, zod schema, `normalise`, composite key, `resolveStatus`, availability, data-issue report, with unit tests. Spike Hermes `Intl`. The real 1,200-event snapshot runs through the pipeline in a test and matches `anomalies.json` exactly.
2. ✅ Data: `fetchEvents` with typed errors, query provider, AppState/network wiring, `useNow`.
3. ✅ Discover: FlashList, `EventCard` (design-system §4.2), loading/empty/error/easter-egg states, pull-to-refresh.
4. ✅ Search + status summary chips + ranking + sort sheet.
5. ✅ Filter sheet with draft/apply/clear/cancel, headline city picker. Long sheets became modal page sheets (see §7).
6. ✅ Details + share + deep link + not found (routing tests). Includes an Expo Go cold-start link fallback (§9).

**Should**
7. ✅ Bookings: store, Book + confetti + haptics + fill bar update, My bookings tab.
8. ✅ Onboarding + location + city picker + cold-start re-check + Settings tab.

**Finish**
9. ✅ Polish: accessibility labels, Dynamic Type, dark mode, check FlashList performance on 1,200 items, test on iOS and Android. Verified on the iOS simulator (iPhone 17 Pro) and an Android emulator (Pixel 10 Pro), both in Expo Go: Hermes IANA time zones work on Android too; Android modal sheets needed a status-bar inset; text measured before fonts load truncated on Android, so the root waits for fonts; the Discover pipeline takes ~3 ms per keystroke over 1,200 events (Jest).
10. ✅ README (run, decisions, trade-offs, questions, testing, future work, screenshots) + AI history export into `docs/ai-history/`.

**User test feedback (after M10)**
- ✅ The Discover list fades in and scrolls to the top when filters, sort, status chips or search change the results. Background refetches and the minute tick don't flash it. Reduce Motion: no animation.
- ✅ Settings hides the City row while the city comes from GPS (§5.6).
- ✅ The onboarding progress bar is fixed above the stack; only its fill animates between steps.
- ✅ Share links are https through a GitHub Pages landing page (D7).

## 11. Event status rule (D2)

**Decision (2026-12-01).** The client works out the status from `date` and `now`. `cancelled` from the server is always kept. Whenever the server's `status` disagrees with the computed one, we log it so the backend team can investigate. In a real team we'd ask the backend first. For the test task we decide on the client and document the choice.

**Evidence** (snapshot in `docs/api-snapshot/`):

- Only `upcoming` (632), `past` (557) and `cancelled` (4) appear. **`live` never appears**, although the brief uses it as an example. 7 events have no `status`.
- The cutoff date that best separates `past` from `upcoming` is **2026-11-25 ~16:00 UTC**. The file's `last-modified` header is **2026-11-25 17:49 UTC**. So `status` is most likely computed once, when the file is generated, and goes **stale** after that. As of 2026-12-01, 6 events marked `upcoming` have already happened.
- 12 events contradict that cutoff outright: 5 are `upcoming` with dates between 2025-08 and 2026-11, and 7 are `past` with dates in 2027–2028. That's planted noise.
- `cancelled` is not related to the date (2 cancelled events are in the past and 2 in the future). It's a real state the date can't produce.

**Rule** (`resolveStatus(raw, now)`, one pure function, unit-tested):

```
serverStatus === 'cancelled'                   → cancelled
no valid date                                  → unknown   (displayed as "Date TBA")
now <  startsAt                                → upcoming
now <  startsAt + LIVE_WINDOW                  → live
otherwise                                      → past
```

- `LIVE_WINDOW` is an **assumption**: 2 h for every type, kept in a constant. We don't know event durations.
- Unknown server status strings are treated like `upcoming`/`past`: we compute from the date and log the unknown value.
- `now` updates every minute while the screen is focused and when the app returns to the foreground. An event moves from upcoming to live to past without a refetch.

**Logging (`reportDataIssue()`).**

- In development: one grouped `console.warn` per fetch, with counts and ids for: status disagreements, missing status, unknown status values and invalid items.
- In production this is where Sentry or analytics would plug in. It's a no-op here.
- It doesn't count as a disagreement when the server says `upcoming` and we compute `live`, because the server has no `live` state.

## 12. Open questions and follow-ups

These go into the README's "Questions and ambiguities" section.

**Questions for backend or product**

- When is `status` computed: per request, or when the file is generated? Is there a `live` state, and how long does each event type last? Are there more states (`full`, `draft`, …)?
- Ids aren't unique: `evt_219` is used for two different events (Paris/past and London/upcoming). We work around it with a composite key (D12). Can the backend guarantee unique ids?
- `type: "brunch"` appears twice. Is it a real new type? (We treat unknown types as valid, show them in the "other" colours, with the label in title case.)
- Could the API send city coordinates and an IANA time zone? Our static 14-city table would then go away.
- Is there pagination, or an endpoint for a single event? Today a deep link has to fetch the whole list.

**Follow-ups for us**

- [ ] The location purpose string in `app.json` only applies in a dev or production build. Expo Go shows Expo's own string. Mention this in the README.
- [ ] Apple's HIG on pre-permission screens and re-prompting couldn't be fetched automatically. Read https://developer.apple.com/design/human-interface-guidelines/privacy before finalising the onboarding wording.
- [ ] Re-run `node scripts/snapshot-events.mjs` before submitting to check whether the API data has changed.

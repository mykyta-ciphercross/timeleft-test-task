# Design system

The visual language comes from the two Timeleft App Store screenshots the user provided (2026-12-01). The goal is for the feature to feel native to the Timeleft app.

- **Colours** were sampled from the screenshot pixels.
- **Sizes** were measured from the screenshots and converted to points. The phone screen in the mock-ups is about 376 px wide for a 390 pt iPhone, so 1 px ≈ 1.04 pt. Values are rounded to a 4 pt grid.
- **Fonts**: Timeleft's brand typefaces are proprietary, so we don't copy them. We use open-licence Google Fonts that look close (§2). Swapping in the licensed fonts later only touches `typography.ts`.

Everything here becomes code in `src/shared/ui/theme/` (`colors.ts`, `typography.ts`, `spacing.ts`, `index.ts`). Components read tokens through `useTheme()`. No colour or size literals appear in components.

---

## 1. Colour

### 1.1 Base palette (sampled)

| Token | Light | Where we saw it |
|---|---|---|
| `bg.canvas` | `#F7F3ED` | App background (warm cream) |
| `bg.surface` | `#FFFFFF` | Cards, option buttons, round icon buttons |
| `bg.track` | `#EFEAE0` | Empty progress track |
| `border.hairline` | `#E0DEDA` | Dividers, device frame tone |
| `border.strong` | `#000000` | Selected option card (1.5 pt) |
| `text.primary` | `#000000` | Headlines, card date, titles |
| `text.secondary` | `#6E6A64` | Card time ("20h00"). Timeleft uses `#8B8B8B`, but that reaches only 3.4:1 on white, below WCAG AA (4.5:1) for 14 pt text. We use a warm grey that reaches 5.4:1. |
| `text.serifMuted` | `#76736D` | Muted serif word ("Paris" in "Rencontrez des gens à **Paris**") |
| `action.primary` | `#080808` | Round black arrow buttons, primary pill |
| `action.onPrimary` | `#FFFFFF` | Icon or text on black |
| `accent.dot` | `#F67A0E` | Notification dot |

### 1.2 Brand gradient (onboarding progress bar)

`#F4CA42 → #F57E10 → #FF86AC` (yellow → orange → pink), left to right.

Used for: the onboarding progress bar, confetti particle colours and the "Going ✓" success moment. Gradients need `expo-linear-gradient`, which is in Expo Go. Check that it's installed during milestone 0.

### 1.3 Event type colours (D10)

Each type has an **icon colour** and a soft **bubble** background behind the icon. The fill bar uses the icon colour.

| Type | Icon / bar | Bubble | Icon | Source |
|---|---|---|---|---|
| `dinner` | `#E67100` | `#FFEDE1` | fork & knife | sampled ("Dîner") |
| `drink` | `#00AF6C` | `#D8F5E2` | two glasses | sampled ("Verres") |
| `run` | `#3A7BEF` | `#E3EEFD` | running shoe / figure | **our addition**: not in the screenshots. A blue keeps it clearly apart from orange and pink. |
| `other` (brunch, unknown) | `#FF7AD6` | `#FEE7F6` | sparkle | sampled ("Dîner entre femmes" pink), reused for anything that isn't one of the three main types |

Colour is never the only signal: there's always an icon and a text label as well.

### 1.4 Semantic colours (availability and status)

| Token | Light | Use |
|---|---|---|
| `status.live` | `#F67A0E` | "Live now" dot and badge (same orange as the notification dot) |
| `status.full` | `#000000` | "Full" label (bold black, no alarm colour, matching the brand's calm tone) |
| `status.almostFull` | `#B4590A` | "Almost full" label. The tone orange `#E67100` reaches only 3.1:1 as text, so the label uses a darker orange (4.8:1). The orange stays for icons and bars. |
| `status.cancelled` | `#6E6A64` | Cancelled badge; the row drops to 50% opacity |
| `feedback.error` | `#C4321F` | Error-state icon, destructive "Cancel booking" text (our addition) |

### 1.5 Dark mode (our addition: the screenshots only show light)

| Token | Dark |
|---|---|
| `bg.canvas` | `#14120F` |
| `bg.surface` | `#201D19` |
| `bg.track` | `#2E2A25` |
| `border.hairline` | `#36322C` |
| `text.primary` | `#F7F3ED` |
| `text.secondary` | `#A39E96` |
| `text.serifMuted` | `#8F8A82` |
| `action.primary` | `#F7F3ED` (a cream pill with black text; the light theme inverted) |
| Type bubbles | The icon colour at 20% opacity over `bg.surface` |

## 2. Typography

### 2.1 Typefaces

| Role | Timeleft | Our open-licence choice | Package |
|---|---|---|---|
| Display serif (headlines, italic accent words) | Proprietary serif. High contrast, tight letter spacing, bold and light weights, expressive italic. | **Newsreader** (Light 300, Regular 400, SemiBold 600 + Italic) | `@expo-google-fonts/newsreader` |
| UI sans (everything else) | Clean grotesk | **Inter** (Regular 400, Medium 500, SemiBold 600, Bold 700). Covers every accent in our data (ã ü ó ñ ł). | `@expo-google-fonts/inter` |

- **Loading**: `useFonts` from `expo-font` runs at startup and the splash screen stays up until the fonts are ready (`expo-splash-screen`, already in the template). Runtime loading works in Expo Go. Check against the v58 font docs in milestone 0.
- **Fallback**: if Newsreader doesn't look close enough on a device, try **Fraunces** or **Instrument Serif**. Either is a one-line change in `typography.ts`.

### 2.2 Type scale (pt)

| Token | Font | Size / line | Letter spacing | Seen as |
|---|---|---|---|---|
| `display` | Newsreader Light | 34 / 38 | −0.5 | "Rencontrez des gens à Paris" |
| `displayItalic` | Newsreader SemiBold Italic | 34 / 38 | −0.5 | Accent words in onboarding ("*chaque semaine*") |
| `title` | Newsreader Regular | 28 / 32 | −0.3 | Event details title |
| `section` | Inter SemiBold | 19 / 24 | −0.2 | "Réservez votre prochain événement" |
| `question` | Inter SemiBold | 20 / 26 | 0 | Onboarding question (centred) |
| `navTitle` | Inter Medium | 15 / 20 | 0 | Centred stack title ("Personnalité") |
| `bodyStrong` | Inter SemiBold | 16 / 21 | 0 | Card date ("Mercredi 13 avril") |
| `body` | Inter Regular | 16 / 21 | 0 | Card type label ("Dîner") |
| `option` | Inter Medium | 18 / 24 | 0 | Big option cards |
| `callout` | Inter Medium | 15 / 20 | 0 | Greeting ("Salut Elsa 👋") |
| `meta` | Inter Regular | 14 / 18 | 0 | Card time, secondary info (`text.secondary`) |
| `caption` | Inter Medium | 12 / 16 | 0.2 | Chips, badges |

Dynamic Type stays on (`allowFontScaling`). Display styles are capped at `maxFontSizeMultiplier: 1.3` so headlines don't push the list off screen. Body text is capped at 1.8.

## 3. Spacing, radius, size

4 pt grid: `xs 4 · s 8 · m 12 · l 16 · xl 20 · xxl 24 · xxxl 32 · huge 40`.

| Token | Value | Measured from |
|---|---|---|
| Screen gutter | 16 | Card inset from the screen edge |
| Card padding | 16 | Space around the icon and text |
| Gap between cards | 12 | Space between event cards |
| Event card min height | 96 | 3 text lines + padding |
| Event card radius | 20 | Event cards |
| Option card radius | 28 | Big onboarding choice cards |
| Option card height | 88 | Onboarding choices |
| Type bubble | 48 × 48, radius 24 | Icon circle on the cards |
| Type icon | 24 | Icon inside the bubble |
| Arrow button | 32 × 32 circle, black, 16 pt white arrow | Right side of each card |
| Round icon button | 40 × 40 circle, `bg.surface` | Bell button (we use it for Share and the header action) |
| Primary pill button | height 56, radius 28, full width minus the gutters | Our CTA in the same visual language |
| Chip | height 32, radius 16, horizontal padding 12 | Status chips |
| Progress bar | height 4, radius 2 | Onboarding progress |
| Fill bar (in a card) | height 4, radius 2 | Availability |
| Sheet top radius | 28 | Same as option cards |
| Header block | 24 top / 16 bottom spacing around `display` | Greeting → headline → section title rhythm |

**Elevation.** Cards sit flat on cream with no visible shadow, which matches the screenshots. Only floating things (sheets, the confetti overlay CTA) get a soft shadow: `opacity 0.08, radius 16, offset y 4`. On Android that's `elevation 4`.

**Motion.** Pressables shrink to 0.98 on press (Reanimated, about 120 ms). The fill bar animates its width when a booking happens (about 400 ms, ease-out). Both respect Reduce Motion (`useReducedMotion`).

## 4. Components (how our screens use the tokens)

### 4.1 Discover header (in the style of "Rencontrez des gens à Paris")

```
Hi there 👋                                   (◯ ⚙)   ← callout + 40 pt round button (opens Settings tab)
Meet people in                                         ← display, text.primary
Paris ▾                                                ← display, text.serifMuted; tap = city picker
🔍 Search type, area or city…                          ← 44 pt search field, bg.surface, radius 22
[All 314] [Upcoming 312] [Past 280] [Cancelled 2]      ← chips; selected = black bg + white text
[⚙ Filters •2]  [⇅ Soonest]                            ← chips (open sheets)
Upcoming events                                        ← section
```

The city name **in the headline is the city picker**, so there's no separate city chip. "All cities" reads as "Meet people **everywhere ▾**".

### 4.2 Event card (D10 updated to the real card layout)

```
┌────────────────────────────────────────────────┐
│ (🍴)  Dinner · Le Marais                   (→) │  body + 32 pt black arrow
│ bubble Wednesday 13 April                       │  bodyStrong ("Today" / "Tomorrow" when relevant)
│       20:00 · 8 spots left                      │  meta (text.secondary). Availability word coloured per §1.4
│       ▓▓▓▓▓▓▓▓░░░░░░                            │  4 pt fill bar, type colour on bg.track
└────────────────────────────────────────────────┘
```

- Area only (no city) when a city is selected. "Le Marais, Paris" when "All cities" is selected.
- Badges (`caption`, pill) sit at the end of line 1 instead of the arrow: `Live now` (orange dot) · `Going ✓` (black) · `Cancelled` (grey, row at 50%) · `Details TBA` (grey).

### 4.3 Event details

- Back button + centred `navTitle` (type label). A round **Share** button on the right, in the style of the bell button.
- Large type bubble (64 pt), then `title` (serif): "Dinner in Le Marais".
- Info rows (white card, radius 20):
  - 📅 date and time (`bodyStrong`), city time underneath in `meta`;
  - 📍 area, city, country;
  - 👥 "23 / 40 booked" + a full-width fill bar.
- Fixed bottom button (56 pt pill):

| State | Look |
|---|---|
| **Book** | `action.primary` (black, white text) |
| **Going ✓** | Surface with a 1.5 pt black border, plus a **Manage** text button next to it (D16) |
| Disabled | `bg.track` background, `text.secondary` text, with the reason |

### 4.4 Onboarding (in the style of the "Personnalité" screen)

- Thin 4 pt progress bar under the nav bar, filled with the brand gradient (step 1/3, 2/3, 3/3). It is drawn once by the onboarding layout, so it stays fixed while the steps slide underneath, and only the fill animates (350 ms ease-out; jumps with Reduce Motion).
- Big serif headline with one italic accent word:
  - Welcome: "Meet new people *every week*"
  - Location: "Find events *near you*"
  - City: "Pick your *city*"
- Choices are **option cards** (white, radius 28, 88 pt tall, emoji + `option` text). The selected one gets a 1.5 pt black border. On the location step, "📍 Use my location" is the main choice and "🏙️ Choose a city" the alternative.
- The city picker is a list of option-style rows with a check on the selected one. Paris is preselected.

### 4.5 Sheets (filters, sort, city picker, manage booking)

- `bg.canvas` background, top radius 28, grabber on iOS.
- Section titles use `section`. Choices are chips (multi select) or option rows (single select).
- The filter footer is fixed: **Clear** (text button) · **Cancel** (outlined pill) · **Apply (N)** (black pill).

### 4.6 Tabs

Three tabs: **Discover** · **My bookings** · **Settings**.

- `bg.canvas` tab bar with a hairline top border.
- Active icon and label `text.primary`, inactive `text.secondary`.
- `caption` labels. Icons come from `expo-symbols` on iOS, with a vector-icon fallback on Android.

### 4.7 Empty and error states

A centred emoji (48 pt), a `title` headline, a `meta` explanation and one black pill button. The API-down easter egg uses the same layout with 🕵️ and its tongue-in-cheek copy.

## 5. Accessibility checks (enforced in tests)

`src/shared/ui/theme/__tests__/theme.test.ts` checks these contrast rules for both light and dark mode:

- `text.primary` and `text.secondary` on the canvas and on surfaces: at least **4.5:1** (WCAG AA).
- `text.serifMuted` on the canvas: at least **3:1**. It's only used for large display text.
- Primary button label on the button: at least 4.5:1.
- The "Almost full" label on surfaces: at least 4.5:1.
- Light and dark palettes define the same tokens.
- Every text style uses a font that is actually loaded.

The type colours (icons and fill bars) are decorative. Availability is always written out as text as well, so they don't need to meet these ratios.

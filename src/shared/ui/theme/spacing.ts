/**
 * Spacing, radius and size tokens (4 pt grid). Source of truth: docs/design-system.md §3.
 */

export const space = {
  none: 0,
  xs: 4,
  s: 8,
  m: 12,
  l: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
  huge: 40,
} as const;

export const radius = {
  bar: 2,
  chip: 16,
  card: 20,
  search: 22,
  option: 28,
  sheet: 28,
  pill: 999,
} as const;

export const size = {
  screenGutter: 16,
  cardPadding: 16,
  cardGap: 12,
  eventCardMinHeight: 96,
  optionCardHeight: 88,
  typeBubble: 48,
  typeBubbleLarge: 64,
  typeIcon: 24,
  arrowButton: 32,
  arrowIcon: 16,
  iconButton: 40,
  primaryButton: 56,
  chip: 32,
  searchField: 44,
  bar: 4,
  /** Minimum touch target (Apple HIG 44 pt, Material 48 dp). */
  minTouch: 44,
} as const;

export const motion = {
  pressScale: 0.98,
  pressDurationMs: 120,
  barDurationMs: 400,
} as const;

/** Soft shadow for floating surfaces only (sheets, overlays). Cards stay flat. */
export const elevation = {
  floating: {
    shadowColor: '#000000',
    shadowOpacity: 0.08,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 4 },
    elevation: 4,
  },
} as const;

/**
 * Colour tokens. Source of truth: docs/design-system.md §1.
 * Light values are sampled from the Timeleft app; dark values are derived.
 * Components never use colour literals — always read these through `useTheme()`.
 */

export type ColorSchemeName = 'light' | 'dark';

/** Visual family of an event type (design-system §1.3). */
export type TypeTone = 'dinner' | 'drink' | 'run' | 'other';

export interface ToneColors {
  /** Icon and fill-bar colour. Decorative — always paired with a text label. */
  fg: string;
  /** Soft background behind the icon. */
  bubble: string;
}

export interface Colors {
  bg: { canvas: string; surface: string; track: string };
  border: { hairline: string; strong: string };
  text: {
    primary: string;
    /** Brand uses #8B8B8B; darkened to pass WCAG AA (4.5:1) for 14 pt text. */
    secondary: string;
    /** Muted serif word in headlines (large text, ≥ 3:1). */
    serifMuted: string;
  };
  action: {
    primary: string;
    onPrimary: string;
    disabledBg: string;
    disabledText: string;
  };
  accent: { dot: string };
  status: {
    live: string;
    /** Text colour for "Almost full" — darker than the tone orange to reach 4.5:1. */
    almostFull: string;
    cancelled: string;
  };
  feedback: { error: string };
  /** Brand gradient, left → right (onboarding progress, confetti). */
  gradient: readonly [string, string, string];
  tone: Record<TypeTone, ToneColors>;
}

const toneFg: Record<TypeTone, string> = {
  dinner: '#E67100',
  drink: '#00AF6C',
  run: '#3A7BEF',
  other: '#FF7AD6',
};

const gradient = ['#F4CA42', '#F57E10', '#FF86AC'] as const;

export const lightColors: Colors = {
  bg: { canvas: '#F7F3ED', surface: '#FFFFFF', track: '#EFEAE0' },
  border: { hairline: '#E0DEDA', strong: '#000000' },
  text: { primary: '#000000', secondary: '#6E6A64', serifMuted: '#76736D' },
  action: {
    primary: '#080808',
    onPrimary: '#FFFFFF',
    disabledBg: '#EFEAE0',
    disabledText: '#6E6A64',
  },
  accent: { dot: '#F67A0E' },
  status: { live: '#F67A0E', almostFull: '#B4590A', cancelled: '#6E6A64' },
  feedback: { error: '#C4321F' },
  gradient,
  tone: {
    dinner: { fg: toneFg.dinner, bubble: '#FFEDE1' },
    drink: { fg: toneFg.drink, bubble: '#D8F5E2' },
    run: { fg: toneFg.run, bubble: '#E3EEFD' },
    other: { fg: toneFg.other, bubble: '#FEE7F6' },
  },
};

/** 20 % alpha (0x33) of the tone colour over the dark surface. */
const darkBubble = (hex: string) => `${hex}33`;

export const darkColors: Colors = {
  bg: { canvas: '#14120F', surface: '#201D19', track: '#2E2A25' },
  border: { hairline: '#36322C', strong: '#F7F3ED' },
  text: { primary: '#F7F3ED', secondary: '#A39E96', serifMuted: '#8F8A82' },
  action: {
    primary: '#F7F3ED',
    onPrimary: '#080808',
    disabledBg: '#2E2A25',
    disabledText: '#A39E96',
  },
  accent: { dot: '#F67A0E' },
  status: { live: '#F67A0E', almostFull: '#F59A4A', cancelled: '#A39E96' },
  feedback: { error: '#FF7A66' },
  gradient,
  tone: {
    dinner: { fg: toneFg.dinner, bubble: darkBubble(toneFg.dinner) },
    drink: { fg: toneFg.drink, bubble: darkBubble(toneFg.drink) },
    run: { fg: '#6FA0F5', bubble: darkBubble(toneFg.run) },
    other: { fg: toneFg.other, bubble: darkBubble(toneFg.other) },
  },
};

export const colorsByScheme: Record<ColorSchemeName, Colors> = {
  light: lightColors,
  dark: darkColors,
};

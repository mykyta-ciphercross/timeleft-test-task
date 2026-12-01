/**
 * Typography tokens. Source of truth: docs/design-system.md §2.
 *
 * Timeleft's brand fonts are proprietary, so we use open-licence lookalikes:
 * Newsreader (display serif) + Inter (UI sans). Swapping to licensed fonts only
 * touches `fontAssets` and `fontFamily` below.
 *
 * Each weight is its own font family — never combine `fontFamily` with
 * `fontWeight` (Android would synthesise the wrong face).
 */
import { Inter_400Regular } from '@expo-google-fonts/inter/400Regular';
import { Inter_500Medium } from '@expo-google-fonts/inter/500Medium';
import { Inter_600SemiBold } from '@expo-google-fonts/inter/600SemiBold';
import { Inter_700Bold } from '@expo-google-fonts/inter/700Bold';
import { Newsreader_300Light } from '@expo-google-fonts/newsreader/300Light';
import { Newsreader_400Regular } from '@expo-google-fonts/newsreader/400Regular';
import { Newsreader_600SemiBold_Italic } from '@expo-google-fonts/newsreader/600SemiBold_Italic';
import type { TextStyle } from 'react-native';

/** Passed to `useFonts` in the root layout. Keys become the font family names. */
export const fontAssets = {
  Newsreader_300Light,
  Newsreader_400Regular,
  Newsreader_600SemiBold_Italic,
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
};

export const fontFamily = {
  serifLight: 'Newsreader_300Light',
  serifRegular: 'Newsreader_400Regular',
  serifSemiBoldItalic: 'Newsreader_600SemiBold_Italic',
  sansRegular: 'Inter_400Regular',
  sansMedium: 'Inter_500Medium',
  sansSemiBold: 'Inter_600SemiBold',
  sansBold: 'Inter_700Bold',
} as const satisfies Record<string, keyof typeof fontAssets>;

export type TextVariant =
  | 'display'
  | 'displayItalic'
  | 'title'
  | 'section'
  | 'question'
  | 'navTitle'
  | 'bodyStrong'
  | 'body'
  | 'option'
  | 'callout'
  | 'meta'
  | 'caption';

export interface TextVariantStyle {
  style: Pick<TextStyle, 'fontFamily' | 'fontSize' | 'lineHeight' | 'letterSpacing'>;
  /** Caps Dynamic Type growth so headlines don't push content off screen. */
  maxFontSizeMultiplier: number;
}

const DISPLAY_MAX_SCALE = 1.3;
const BODY_MAX_SCALE = 1.8;

const v = (
  family: string,
  fontSize: number,
  lineHeight: number,
  letterSpacing = 0,
  maxFontSizeMultiplier = BODY_MAX_SCALE,
): TextVariantStyle => ({
  style: { fontFamily: family, fontSize, lineHeight, letterSpacing },
  maxFontSizeMultiplier,
});

export const textVariants: Record<TextVariant, TextVariantStyle> = {
  display: v(fontFamily.serifLight, 34, 38, -0.5, DISPLAY_MAX_SCALE),
  displayItalic: v(fontFamily.serifSemiBoldItalic, 34, 38, -0.5, DISPLAY_MAX_SCALE),
  title: v(fontFamily.serifRegular, 28, 32, -0.3, DISPLAY_MAX_SCALE),
  section: v(fontFamily.sansSemiBold, 19, 24, -0.2),
  question: v(fontFamily.sansSemiBold, 20, 26),
  navTitle: v(fontFamily.sansMedium, 15, 20),
  bodyStrong: v(fontFamily.sansSemiBold, 16, 21),
  body: v(fontFamily.sansRegular, 16, 21),
  option: v(fontFamily.sansMedium, 18, 24),
  callout: v(fontFamily.sansMedium, 15, 20),
  meta: v(fontFamily.sansRegular, 14, 18),
  caption: v(fontFamily.sansMedium, 12, 16, 0.2),
};

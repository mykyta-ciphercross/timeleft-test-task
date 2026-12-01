import { useMemo } from 'react';
import { useColorScheme } from 'react-native';

import { colorsByScheme, type ColorSchemeName, type Colors } from './colors';
import { elevation, motion, radius, size, space } from './spacing';
import { textVariants } from './typography';

export interface Theme {
  scheme: ColorSchemeName;
  colors: Colors;
  text: typeof textVariants;
  space: typeof space;
  radius: typeof radius;
  size: typeof size;
  motion: typeof motion;
  elevation: typeof elevation;
}

export function getTheme(scheme: ColorSchemeName): Theme {
  return {
    scheme,
    colors: colorsByScheme[scheme],
    text: textVariants,
    space,
    radius,
    size,
    motion,
    elevation,
  };
}

const themes = { light: getTheme('light'), dark: getTheme('dark') } as const;

/** Current theme, following the system appearance. Stable object per scheme. */
export function useTheme(): Theme {
  const scheme = useColorScheme() === 'dark' ? 'dark' : 'light';
  return themes[scheme];
}

/**
 * Builds a StyleSheet-like object from the theme and memoises it per scheme.
 * Usage: `const styles = useThemedStyles(createStyles)` with `createStyles` defined at module level.
 */
export function useThemedStyles<T>(factory: (theme: Theme) => T): T {
  const theme = useTheme();
  return useMemo(() => factory(theme), [factory, theme]);
}

export type { ColorSchemeName, Colors, ToneColors, TypeTone } from './colors';
export { fontAssets, fontFamily, type TextVariant } from './typography';

import { darkColors, lightColors, type Colors } from '../colors';
import { fontAssets, textVariants } from '../typography';

/** WCAG 2.x relative luminance / contrast ratio for #RRGGBB colours. */
const luminance = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a: string, b: string) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};

const keyPaths = (obj: object, prefix = ''): string[] =>
  Object.entries(obj).flatMap(([k, v]) =>
    v && typeof v === 'object' && !Array.isArray(v) ? keyPaths(v, `${prefix}${k}.`) : [prefix + k],
  );

describe.each<[string, Colors]>([
  ['light', lightColors],
  ['dark', darkColors],
])('%s colours', (_, c) => {
  const backgrounds = [c.bg.canvas, c.bg.surface];

  it.each(backgrounds)('primary and secondary text pass WCAG AA (4.5:1) on %s', (bg) => {
    expect(contrast(c.text.primary, bg)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(c.text.secondary, bg)).toBeGreaterThanOrEqual(4.5);
  });

  it('muted serif (large display text only) passes AA large (3:1) on the canvas', () => {
    expect(contrast(c.text.serifMuted, c.bg.canvas)).toBeGreaterThanOrEqual(3);
  });

  it('primary button label passes AA', () => {
    expect(contrast(c.action.onPrimary, c.action.primary)).toBeGreaterThanOrEqual(4.5);
  });

  it('"Almost full" text passes AA on cards', () => {
    expect(contrast(c.status.almostFull, c.bg.surface)).toBeGreaterThanOrEqual(4.5);
  });
});

it('light and dark palettes define exactly the same tokens', () => {
  expect(keyPaths(darkColors).sort()).toEqual(keyPaths(lightColors).sort());
});

it('every text variant uses a font that is actually loaded', () => {
  for (const { style } of Object.values(textVariants)) {
    expect(Object.keys(fontAssets)).toContain(style.fontFamily);
  }
});

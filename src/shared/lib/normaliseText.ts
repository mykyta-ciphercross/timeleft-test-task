/**
 * Folds text for search: case-, accent- and punctuation-insensitive.
 *   "Zürich"      → "zurich"
 *   "São Paulo"   → "sao paulo"
 *   "Presqu'île"  → "presquile"
 *   "  DRINK "    → "drink"
 *
 * Verified on Hermes (iOS): `normalize('NFD')` and Unicode property escapes are supported.
 * A few letters are not decomposable by NFD (ł, ø, æ, ß…) and are mapped by hand.
 */
const NON_DECOMPOSABLE: Record<string, string> = {
  ł: 'l',
  ø: 'o',
  æ: 'ae',
  œ: 'oe',
  ß: 'ss',
  đ: 'd',
  ı: 'i',
};

const COMBINING_MARKS = /[̀-ͯ]/g;
const APOSTROPHES = /['’`´]/g;
const NON_ALPHANUMERIC = /[^\p{L}\p{N}]+/gu;

export function normaliseText(input: string | null | undefined): string {
  if (!input) return '';
  return input
    .toLowerCase()
    .normalize('NFD')
    .replace(COMBINING_MARKS, '')
    .replace(/[łøæœßđı]/g, (c) => NON_DECOMPOSABLE[c] ?? c)
    .replace(APOSTROPHES, '')
    .replace(NON_ALPHANUMERIC, ' ')
    .trim();
}

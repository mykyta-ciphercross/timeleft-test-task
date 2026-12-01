import { normaliseText } from '@/shared/lib/normaliseText';

import type { DiningEvent } from '../domain/types';

/**
 * Typo-tolerant, accent- and case-insensitive search over type, zone, city and country.
 *
 * Every word the user types must match some word of the event (AND), so "run paris" narrows
 * instead of widening. A query word matches an event word when:
 *  - it is a substring of it ("mala" → malasaña, "drink" → drinks), or
 *  - it is within one edit of it or of its same-length prefix, for words of 4+ letters
 *    ("dinenr" → dinner, "zurik" → zurich, "lisbon" → lisboa), two edits from 8 letters.
 *
 * A dedicated matcher instead of Fuse.js: AND semantics across words, no scoring surprises,
 * no dependency, fully unit-testable.
 */
export function searchEvents<T extends Pick<DiningEvent, 'searchText'>>(
  events: readonly T[],
  query: string,
): T[] {
  const terms = normaliseText(query).split(' ').filter(Boolean);
  if (terms.length === 0) return [...events];
  return events.filter((event) => {
    const words = event.searchText.split(' ');
    return terms.every((term) => words.some((word) => wordMatches(term, word)));
  });
}

export function wordMatches(term: string, word: string): boolean {
  if (word.includes(term)) return true;
  if (term.length < 4) return false;
  const budget = term.length >= 8 ? 2 : 1;
  return (
    editDistance(term, word, budget) <= budget ||
    (word.length > term.length && editDistance(term, word.slice(0, term.length), budget) <= budget)
  );
}

/**
 * Optimal-string-alignment distance (Levenshtein + adjacent transpositions), stopping early
 * once every path exceeds `max`.
 */
export function editDistance(a: string, b: string, max = Infinity): number {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  const rows = a.length + 1;
  const cols = b.length + 1;
  const d: number[][] = Array.from({ length: rows }, (_, i) => {
    const row = new Array<number>(cols).fill(0);
    row[0] = i;
    return row;
  });
  for (let j = 0; j < cols; j++) d[0][j] = j;

  for (let i = 1; i < rows; i++) {
    let rowMin = Infinity;
    for (let j = 1; j < cols; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      let value = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        value = Math.min(value, d[i - 2][j - 2] + 1);
      }
      d[i][j] = value;
      rowMin = Math.min(rowMin, value);
    }
    if (rowMin > max) return max + 1;
  }
  return d[a.length][b.length];
}

import { normaliseText } from '@/shared/lib/normaliseText';

import type { DiningEvent } from '../domain/types';

/**
 * Typo-tolerant, accent- and case-insensitive search over type, zone, city and country.
 *
 * Every word the user types must match some word of the event (AND), so "run paris" narrows
 * instead of widening. A query word matches an event word when:
 *  - the event word starts with it ("mad" → madrid, "rive" → rive gauche), or
 *  - from 5 letters, it appears inside the word ("adalena" → madalena), or
 *  - from 4 letters, it is within one edit of the word or its same-length prefix, two edits
 *    from 8 letters, and the first letter matches ("dinenr" → dinner, "zurik" → zurich,
 *    "lisbon" → lisboa).
 * Short terms stay anchored so "uk" doesn't hit sukhumvit and "run" doesn't hit brunch.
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
  if (word.startsWith(term)) return true;
  if (term.length >= 5 && word.includes(term)) return true;
  if (term.length < 4 || term[0] !== word[0]) return false;

  const budget = term.length >= 8 ? 2 : 1;
  if (Math.abs(word.length - term.length) <= budget && editDistance(term, word, budget) <= budget)
    return true;
  return (
    word.length > term.length && editDistance(term, word.slice(0, term.length), budget) <= budget
  );
}

/**
 * Optimal-string-alignment distance (Levenshtein + adjacent transpositions) with three rolling
 * rows and an early exit once every path exceeds `max` — no matrix allocation per call.
 */
export function editDistance(a: string, b: string, max = Infinity): number {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let prevPrev = new Array<number>(b.length + 1).fill(0);
  let prev = Array.from({ length: b.length + 1 }, (_, j) => j);
  let curr = new Array<number>(b.length + 1).fill(0);

  for (let i = 1; i <= a.length; i++) {
    curr[0] = i;
    let rowMin = i;
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      let value = Math.min(prev[j] + 1, curr[j - 1] + 1, prev[j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        value = Math.min(value, prevPrev[j - 2] + 1);
      }
      curr[j] = value;
      if (value < rowMin) rowMin = value;
    }
    if (rowMin > max) return max + 1;
    [prevPrev, prev, curr] = [prev, curr, prevPrev];
  }
  return prev[b.length];
}

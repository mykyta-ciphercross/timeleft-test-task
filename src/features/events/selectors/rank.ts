import type { EventView } from '../domain/types';

export type SortOption = 'soonest' | 'popular' | 'spotsLeft';

export const SORT_LABELS: Record<SortOption, string> = {
  soonest: 'Soonest',
  popular: 'Most popular',
  spotsLeft: 'Most spots left',
};

const time = (e: EventView) => e.startsAt?.getTime() ?? Number.POSITIVE_INFINITY;
const fill = (e: EventView) => ('fill' in e.availability ? e.availability.fill : -1);
const spots = (e: EventView) =>
  'spotsLeft' in e.availability ? e.availability.spotsLeft : Number.NEGATIVE_INFINITY;

const comparators: Record<SortOption, (a: EventView, b: EventView) => number> = {
  soonest: (a, b) => time(a) - time(b),
  popular: (a, b) => fill(b) - fill(a) || time(a) - time(b),
  spotsLeft: (a, b) => spots(b) - spots(a) || time(a) - time(b),
};

/**
 * Two-step ranking (§5.7): complete events first, incomplete ones (no date, location or
 * usable capacity) last — each group ordered by the chosen sort. Ties broken by key so the
 * order is stable across refreshes. Returns a new array.
 */
export function rankEvents(events: readonly EventView[], sort: SortOption): EventView[] {
  const compare = comparators[sort];
  return [...events].sort(
    (a, b) =>
      Number(a.isIncomplete) - Number(b.isIncomplete) ||
      compare(a, b) ||
      a.key.localeCompare(b.key),
  );
}

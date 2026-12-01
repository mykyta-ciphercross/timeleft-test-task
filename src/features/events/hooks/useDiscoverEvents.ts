import { useDeferredValue, useMemo } from 'react';

import type { EventView } from '../domain/types';
import { activeFilterCount, matchesFilters, type EventFilters } from '../selectors/filters';
import { rankEvents, type SortOption } from '../selectors/rank';
import { searchEvents } from '../selectors/search';
import { matchesStatuses, type StatusFilter } from '../selectors/status';
import { countStatuses, type StatusCounts } from '../selectors/summary';
import { useDiscoverStore } from '../store/discoverStore';
import { useEventViews } from './useEventViews';

export interface DiscoverInput {
  search: string;
  filters: EventFilters;
  statuses: readonly StatusFilter[];
  sort: SortOption;
}

export interface DiscoverResult {
  /** Ranked events to render. */
  events: EventView[];
  /** Faceted status counts for the summary chips. */
  counts: StatusCounts;
  /** Search or sheet filters narrow the list — drives the empty-state copy. */
  isSearching: boolean;
  activeFilters: number;
}

/**
 * Discover pipeline (§4.1): filters → search → [counts] → status → rank. Pure, so the filter
 * sheet can run it on its draft to show "Apply (N)".
 */
export function runDiscoverPipeline(
  views: readonly EventView[],
  { search, filters, statuses, sort }: DiscoverInput,
  now: Date,
): DiscoverResult {
  const narrowed = searchEvents(
    views.filter((e) => matchesFilters(e, filters, now)),
    search,
  );
  return {
    counts: countStatuses(narrowed),
    events: rankEvents(
      narrowed.filter((e) => matchesStatuses(e, statuses)),
      sort,
    ),
    isSearching: search.trim().length > 0,
    activeFilters: activeFilterCount(filters),
  };
}

/**
 * Result count only (filters → search → status), skipping ranking and counts — cheap enough to
 * run on every draft change in the filter sheet.
 */
export function countDiscoverResults(
  views: readonly EventView[],
  { search, filters, statuses }: Omit<DiscoverInput, 'sort'>,
  now: Date,
): number {
  return searchEvents(
    views.filter((e) => matchesFilters(e, filters, now) && matchesStatuses(e, statuses)),
    search,
  ).length;
}

const EMPTY: DiscoverResult = {
  events: [],
  counts: { all: 0, upcoming: 0, live: 0, past: 0, cancelled: 0 },
  isSearching: false,
  activeFilters: 0,
};

/** Search input is deferred so typing stays responsive on 1,000+ events. */
export function useDiscoverEvents() {
  const { query, views, now } = useEventViews();
  const search = useDiscoverStore((s) => s.search);
  const filters = useDiscoverStore((s) => s.filters);
  const statuses = useDiscoverStore((s) => s.statuses);
  const sort = useDiscoverStore((s) => s.sort);
  const deferredSearch = useDeferredValue(search);

  const result = useMemo(
    () =>
      views
        ? runDiscoverPipeline(views, { search: deferredSearch, filters, statuses, sort }, now)
        : EMPTY,
    [views, deferredSearch, filters, statuses, sort, now],
  );

  /** `appliedSearch` is what the results reflect (deferred) — use it in result copy. */
  return { query, now, views, appliedSearch: deferredSearch, ...result };
}

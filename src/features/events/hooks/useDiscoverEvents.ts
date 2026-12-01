import { useDeferredValue, useMemo } from 'react';

import type { EventView } from '../domain/types';
import { rankEvents } from '../selectors/rank';
import { searchEvents } from '../selectors/search';
import { matchesStatuses } from '../selectors/status';
import { countStatuses, type StatusCounts } from '../selectors/summary';
import { useDiscoverStore } from '../store/discoverStore';
import { useEventViews } from './useEventViews';

export interface DiscoverResult {
  /** Ranked events to render. */
  events: EventView[];
  /** Faceted status counts for the summary chips. */
  counts: StatusCounts;
  /** Search (and later filters) applied — affects the empty-state copy. */
  isNarrowed: boolean;
}

const EMPTY: DiscoverResult = {
  events: [],
  counts: { all: 0, upcoming: 0, live: 0, past: 0, cancelled: 0 },
  isNarrowed: false,
};

/**
 * Discover pipeline (§4.1): views → search → [counts] → status → rank.
 * Search input is deferred so typing stays responsive on 1,000+ events.
 */
export function useDiscoverEvents(search: string) {
  const { query, views, now } = useEventViews();
  const statuses = useDiscoverStore((s) => s.statuses);
  const sort = useDiscoverStore((s) => s.sort);
  const deferredSearch = useDeferredValue(search);

  const searched = useMemo(
    () => (views ? searchEvents(views, deferredSearch) : undefined),
    [views, deferredSearch],
  );

  const result = useMemo<DiscoverResult>(() => {
    if (!searched) return EMPTY;
    return {
      counts: countStatuses(searched),
      events: rankEvents(
        searched.filter((e) => matchesStatuses(e, statuses)),
        sort,
      ),
      isNarrowed: deferredSearch.trim().length > 0,
    };
  }, [searched, statuses, sort, deferredSearch]);

  return { query, now, ...result };
}

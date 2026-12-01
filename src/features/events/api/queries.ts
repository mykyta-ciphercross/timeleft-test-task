import { queryOptions, useQuery } from '@tanstack/react-query';

import type { DiningEvent, EventKey } from '../domain/types';
import { shouldRetryEvents } from './errors';
import { fetchEvents } from './fetchEvents';
import { shareEvents } from './structuralSharing';

export const eventsQueryKey = ['events'] as const;

/**
 * The whole list is one query: the API has no pagination and no single-event endpoint,
 * so details and deep links read from this cache too (Task_solution.md §4.4).
 *
 * On a failed refetch TanStack keeps the previous `data`: screens decide between the inline
 * banner and the full-screen error by `data !== undefined`, not by `isError` (§5.8).
 */
export const eventsQueryOptions = queryOptions({
  queryKey: eventsQueryKey,
  queryFn: ({ signal }) => fetchEvents({ signal }),
  staleTime: 60_000,
  retry: shouldRetryEvents,
  structuralSharing: (previous: unknown, next: unknown) =>
    shareEvents(previous, next as DiningEvent[]),
});

export function useEvents() {
  return useQuery(eventsQueryOptions);
}

/**
 * Deep-link lookup (§4.4): exact composite key, else — for an old-style plain id —
 * the first event with that id.
 */
export function findEvent(events: readonly DiningEvent[], param: string): DiningEvent | undefined {
  const byKey = events.find((e) => e.key === param);
  if (byKey || param.includes('~')) return byKey;
  return events.find((e) => e.id === param);
}

/**
 * `data` contract: `undefined` = not loaded yet (check `isError` / `isPending`),
 * `null` = list loaded but no such event → "not found", otherwise the event.
 * Never show "not found" while the list itself failed to load.
 */
export function useEvent(param: EventKey | undefined) {
  return useQuery({
    ...eventsQueryOptions,
    select: (events) => (param ? (findEvent(events, param) ?? null) : null),
  });
}

import { queryOptions, useQuery } from '@tanstack/react-query';

import type { DiningEvent, EventKey } from '../domain/types';
import { shouldRetryEvents } from './errors';
import { fetchEvents } from './fetchEvents';

export const eventsQueryKey = ['events'] as const;

/**
 * The whole list is one query: the API has no pagination and no single-event endpoint,
 * so details and deep links read from this cache too (Task_solution.md §4.4).
 */
export const eventsQueryOptions = queryOptions({
  queryKey: eventsQueryKey,
  queryFn: ({ signal }) => fetchEvents({ signal }),
  staleTime: 60_000,
  retry: shouldRetryEvents,
});

export function useEvents() {
  return useQuery(eventsQueryOptions);
}

/**
 * Deep-link lookup (§4.4): exact composite key, else — for an old-style plain id —
 * the first event with that id. `undefined` while loading or when not found.
 */
export function findEvent(events: readonly DiningEvent[], param: string): DiningEvent | undefined {
  const byKey = events.find((e) => e.key === param);
  if (byKey || param.includes('~')) return byKey;
  return events.find((e) => e.id === param);
}

export function useEvent(param: EventKey | undefined) {
  return useQuery({
    ...eventsQueryOptions,
    select: (events) => (param ? (findEvent(events, param) ?? null) : null),
  });
}

import type { EventView } from '../domain/types';
import { statusBucket, type StatusFilter } from './status';

export type StatusCounts = Record<StatusFilter, number> & { all: number };

/**
 * Faceted counts (D3): computed over events that already match search + filters but NOT the
 * status selection, so "Past 280" stays visible while past events are hidden.
 */
export function countStatuses(events: readonly EventView[]): StatusCounts {
  const counts: StatusCounts = { all: events.length, upcoming: 0, live: 0, past: 0, cancelled: 0 };
  for (const event of events) counts[statusBucket(event.status)] += 1;
  return counts;
}

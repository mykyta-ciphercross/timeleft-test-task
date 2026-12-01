import type { EventStatus, EventView } from '../domain/types';

/** The statuses users pick between in the summary chips. */
export type StatusFilter = 'upcoming' | 'past' | 'cancelled';

/** Default (D4): hide past and cancelled. */
export const DEFAULT_STATUSES: readonly StatusFilter[] = ['upcoming'];

/**
 * Which chip an event belongs to. Live events are still "upcoming" for browsing (they show a
 * Live badge); events without a date haven't happened, so they sit at the end of Upcoming (§5.7).
 */
export function statusBucket(status: EventStatus): StatusFilter {
  if (status === 'past') return 'past';
  if (status === 'cancelled') return 'cancelled';
  return 'upcoming';
}

export function matchesStatuses(event: EventView, statuses: readonly StatusFilter[]): boolean {
  return statuses.includes(statusBucket(event.status));
}

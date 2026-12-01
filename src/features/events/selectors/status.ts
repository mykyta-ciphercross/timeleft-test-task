import type { EventStatus, EventView } from '../domain/types';

/** The statuses users pick between in the summary chips (D3). */
export type StatusFilter = 'upcoming' | 'live' | 'past' | 'cancelled';

export const ALL_STATUSES: readonly StatusFilter[] = ['upcoming', 'live', 'past', 'cancelled'];

/** Default (D4): what hasn't finished yet. Past and cancelled are one tap away. */
export const DEFAULT_STATUSES: readonly StatusFilter[] = ['upcoming', 'live'];

export const STATUS_LABELS: Record<StatusFilter, string> = {
  upcoming: 'Upcoming',
  live: 'Live',
  past: 'Past',
  cancelled: 'Cancelled',
};

/**
 * Which chip an event belongs to. Events without a date haven't happened, so they sit at the
 * end of Upcoming (§5.7).
 */
export function statusBucket(status: EventStatus): StatusFilter {
  return status === 'unknown' ? 'upcoming' : status;
}

export function matchesStatuses(event: EventView, statuses: readonly StatusFilter[]): boolean {
  return statuses.includes(statusBucket(event.status));
}

export const isAllStatuses = (selected: readonly StatusFilter[]) =>
  ALL_STATUSES.every((s) => selected.includes(s));

/**
 * Chip toggle: add or remove one status. The last selected status can't be removed —
 * an empty selection would show nothing and look broken. From the "All" state (where only
 * the All chip looks selected) a chip tap isolates that status, matching what the user sees.
 */
export function toggleStatus(
  selected: readonly StatusFilter[],
  status: StatusFilter,
): StatusFilter[] {
  if (isAllStatuses(selected)) return [status];
  if (!selected.includes(status))
    return ALL_STATUSES.filter((s) => s === status || selected.includes(s));
  if (selected.length === 1) return [...selected];
  return selected.filter((s) => s !== status);
}

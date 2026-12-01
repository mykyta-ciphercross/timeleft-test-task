import type { DiningEvent, EventStatus } from './types';

/** Statuses the server is known to send (plus `live`, mentioned in the brief). */
export const KNOWN_SERVER_STATUSES: ReadonlySet<string> = new Set([
  'upcoming',
  'live',
  'past',
  'cancelled',
]);

/**
 * How long an event counts as "live" after it starts.
 * ASSUMPTION — the API gives no duration. 2 h is a middle ground between a run (~1 h)
 * and a dinner (~3 h). Task_solution.md §11.
 */
export const LIVE_WINDOW_MS = 2 * 60 * 60 * 1000;

/**
 * Client-side status (decision D2, Task_solution.md §11).
 * The server's `status` is stale (computed when the file is generated) and partly contradictory,
 * so only `cancelled` — which the date can't produce — is taken from it.
 */
export function resolveStatus(
  event: Pick<DiningEvent, 'serverStatus' | 'startsAt'>,
  now: Date,
  liveWindowMs: number = LIVE_WINDOW_MS,
): EventStatus {
  if (event.serverStatus === 'cancelled') return 'cancelled';
  if (!event.startsAt) return 'unknown';

  const start = event.startsAt.getTime();
  const t = now.getTime();
  if (t < start) return 'upcoming';
  if (t < start + liveWindowMs) return 'live';
  return 'past';
}

/**
 * Whether the server's status contradicts ours, for the backend log.
 * Not a disagreement: missing/unknown server values (reported separately), events we can't date,
 * and server `upcoming` vs our `live` (the server has no `live` state).
 */
export function isStatusDisagreement(serverStatus: string | null, computed: EventStatus): boolean {
  if (!serverStatus || computed === 'unknown') return false;
  if (!KNOWN_SERVER_STATUSES.has(serverStatus)) return false;
  if (serverStatus === 'upcoming' && computed === 'live') return false;
  return serverStatus !== computed;
}

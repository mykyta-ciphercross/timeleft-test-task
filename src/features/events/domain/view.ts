import { computeAvailability } from './availability';
import { resolveStatus } from './status';
import type {
  Availability,
  BookingBlocker,
  DiningEvent,
  EventKey,
  EventStatus,
  EventView,
} from './types';

/** Why an event can't be booked, most important reason first. `null` = bookable. */
export function getBookingBlocker(input: {
  isMine: boolean;
  status: EventStatus;
  availability: Availability;
  isIncomplete: boolean;
}): BookingBlocker | null {
  if (input.isMine) return 'booked';
  if (input.status === 'cancelled') return 'cancelled';
  if (input.status === 'past') return 'past';
  if (input.status === 'live') return 'live';
  if (input.isIncomplete || input.status === 'unknown') return 'incomplete';
  if (input.availability.kind === 'full') return 'full';
  return null;
}

/**
 * Adds the time- and booking-dependent fields. Cheap and pure, so selectors can run it
 * for every event on each `now` tick without touching the query cache.
 */
export function toEventView(
  event: DiningEvent,
  now: Date,
  bookedKeys: ReadonlySet<EventKey>,
): EventView {
  const status = resolveStatus(event, now);
  const isMine = bookedKeys.has(event.key);
  // Our booking is local only (D9), so the server count never includes it.
  const effectiveBooked = event.booked === null ? null : event.booked + (isMine ? 1 : 0);
  const availability = computeAvailability(effectiveBooked, event.capacity);

  return {
    ...event,
    status,
    isMine,
    effectiveBooked,
    availability,
    bookingBlocker: getBookingBlocker({
      isMine,
      status,
      availability,
      isIncomplete: event.isIncomplete,
    }),
  };
}

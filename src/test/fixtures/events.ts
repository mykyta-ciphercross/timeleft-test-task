import { normaliseEvents } from '@/features/events/domain/normalise';
import { RawEventSchema } from '@/features/events/domain/schema';
import type { DiningEvent, EventKey } from '@/features/events/domain/types';
import { toEventView } from '@/features/events/domain/view';

import { makeRawEvent, type RawEventInput } from './rawEvent';

/** Raw overrides → cleaned DiningEvents, through the real schema + normalise. */
export function makeEvents(items: RawEventInput[]): DiningEvent[] {
  return normaliseEvents(items.map((item) => RawEventSchema.parse(makeRawEvent(item)))).events;
}

export function makeViews(
  items: RawEventInput[],
  now: Date,
  booked: ReadonlySet<EventKey> = new Set(),
) {
  return makeEvents(items).map((event) => toEventView(event, now, booked));
}

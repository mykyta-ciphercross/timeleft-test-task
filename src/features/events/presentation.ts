/**
 * Pure "how do we say it" helpers shared by the card, details and accessibility labels.
 * No React here, so the wording is unit-tested in one place.
 */
import { formatEventDay, formatEventTime, type FormatOptions } from '@/shared/lib/formatDate';

import type { Availability, BookingBlocker, DiningEvent, EventView } from './domain/types';

export function availabilityLabel(availability: Availability): string {
  switch (availability.kind) {
    case 'open':
      return availability.spotsLeft === 1 ? '1 spot left' : `${availability.spotsLeft} spots left`;
    case 'almostFull':
      return availability.spotsLeft === 1
        ? 'Almost full · 1 left'
        : `Almost full · ${availability.spotsLeft} left`;
    case 'full':
      return 'Full';
    case 'unknown':
      return 'Spots TBA';
  }
}

export type BadgeTone = 'mine' | 'live' | 'muted';

/** One badge per card, most important first (design-system §4.2). */
export function eventBadge(view: EventView): { label: string; tone: BadgeTone } | null {
  if (view.isMine) return { label: 'Going ✓', tone: 'mine' };
  if (view.status === 'live') return { label: 'Live now', tone: 'live' };
  if (view.status === 'cancelled') return { label: 'Cancelled', tone: 'muted' };
  if (view.isIncomplete) return { label: 'Details TBA', tone: 'muted' };
  if (view.status === 'past') return { label: 'Ended', tone: 'muted' };
  return null;
}

/** "Le Marais" when a city is selected, "Le Marais, Paris" across all cities. */
export function locationLabel(view: Pick<DiningEvent, 'location'>, withCity: boolean): string {
  const zone = view.location?.zoneName;
  const city = view.location?.cityName;
  if (!zone && !city) return 'Location TBA';
  if (!withCity) return zone ?? city ?? '';
  return [zone, city].filter(Boolean).join(', ');
}

export function dayLabel(view: EventView, now: Date, options?: FormatOptions): string {
  return view.startsAt ? formatEventDay(view.startsAt, now, options) : 'Date TBA';
}

export function timeLabel(view: EventView, options?: FormatOptions): string | null {
  return view.startsAt ? formatEventTime(view.startsAt, options) : null;
}

/** Whole card as one sentence for screen readers. */
export function eventAccessibilityLabel(
  view: EventView,
  now: Date,
  options?: FormatOptions,
): string {
  const time = timeLabel(view, options);
  const when = view.startsAt
    ? `${dayLabel(view, now, options)} at ${time}`
    : 'date to be announced';
  const badge = eventBadge(view);
  return [
    `${view.typeLabel} in ${locationLabel(view, true)}`,
    when,
    view.status === 'cancelled' ? null : availabilityLabel(view.availability),
    badge ? badge.label.replace(' ✓', '') : null,
  ]
    .filter(Boolean)
    .join(', ');
}

export const bookingBlockerMessage: Record<BookingBlocker, string> = {
  booked: "You're going",
  full: 'This event is full',
  live: 'Already started',
  past: 'This event has ended',
  cancelled: 'This event was cancelled',
  incomplete: 'Details not confirmed yet',
};

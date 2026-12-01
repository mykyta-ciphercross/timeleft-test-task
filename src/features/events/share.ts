import * as Linking from 'expo-linking';
import { Share } from 'react-native';

import { cityTimeZone } from '@/features/location/cities';
import { formatEventDate, formatEventTime, type FormatOptions } from '@/shared/lib/formatDate';

import type { DiningEvent } from './domain/types';
import { locationLabel } from './presentation';

/**
 * Deep link to one event (D7). `createURL` picks the right form per environment:
 * `exp://<host>:8081/--/event/<key>` in Expo Go, `timelefttesttask://event/<key>` in a build.
 * The composite key (D12) makes the link unambiguous even for duplicated server ids.
 */
export function eventLink(event: Pick<DiningEvent, 'key'>): string {
  return Linking.createURL(`/event/${encodeURIComponent(event.key)}`);
}

/**
 * "Join me for Dinner in Le Marais, Paris on Saturday 5 December at 20:30 (Paris time) 👉 <link>"
 *
 * The friend may be in another time zone and reads it later, so the date is absolute and the
 * time is the event's own city time, named. Unknown city zone → date only.
 */
export function shareMessage(
  event: DiningEvent,
  now: Date,
  link: string,
  options: Pick<FormatOptions, 'locale'> = {},
): string {
  const hasPlace = !!(event.location?.zoneName || event.location?.cityName);
  const place = hasPlace ? ` in ${locationLabel(event, true)}` : '';
  const zone = cityTimeZone(event.location?.cityId);
  const cityName = event.location?.cityName;
  const fmt = { locale: options.locale, timeZone: zone };
  // Without a known city zone a bare clock time would be ambiguous for the friend: date only.
  const time =
    event.startsAt && zone
      ? ` at ${formatEventTime(event.startsAt, fmt)}${cityName ? ` (${cityName} time)` : ''}`
      : '';
  const when = event.startsAt ? ` on ${formatEventDate(event.startsAt, now, fmt)}${time}` : '';
  return `Join me for ${event.typeLabel}${place}${when} 👉 ${link}`;
}

export async function shareEvent(event: DiningEvent, now: Date): Promise<void> {
  const url = eventLink(event);
  // iOS shows `url` as a rich link; the message carries it too for apps that ignore `url`.
  await Share.share({ message: shareMessage(event, now, url), url });
}

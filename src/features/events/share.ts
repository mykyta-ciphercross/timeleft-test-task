import * as Linking from 'expo-linking';
import { Share } from 'react-native';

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

/** "Join me for Dinner in Le Marais, Paris on Saturday 5 December at 20:30 👉 <link>" */
export function shareMessage(
  event: DiningEvent,
  now: Date,
  link: string,
  options?: FormatOptions,
): string {
  const place = locationLabel(event, true);
  const when = event.startsAt
    ? ` on ${formatEventDate(event.startsAt, now, options)} at ${formatEventTime(event.startsAt, options)}`
    : '';
  return `Join me for ${event.typeLabel} in ${place}${when} 👉 ${link}`;
}

export async function shareEvent(event: DiningEvent, now: Date): Promise<void> {
  const url = eventLink(event);
  // iOS shows `url` as a rich link; the message carries it too for apps that ignore `url`.
  await Share.share({ message: shareMessage(event, now, url), url });
}

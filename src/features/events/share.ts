import * as Linking from 'expo-linking';
import { Share } from 'react-native';

import { cityTimeZone } from '@/features/location/cities';
import { formatEventDate, formatEventTime, type FormatOptions } from '@/shared/lib/formatDate';

import type { DiningEvent } from './domain/types';
import { locationLabel } from './presentation';

/** Public HTTPS landing page (GitHub Pages, source in `site/`). */
export const SHARE_BASE_URL = 'https://mykyta-ciphercross.github.io/timeleft-test-task/';

/** The app's own deep-link scheme (app.json `scheme`). */
export const APP_SCHEME = 'timelefttesttask://';

/**
 * In-app link to one event. `createURL` picks the right form per environment:
 * `exp://<host>:8081/--/event/<key>` in Expo Go, `timelefttesttask://event/<key>` in a build.
 * The composite key (D12) makes it unambiguous even for duplicated server ids.
 */
export function appLink(event: Pick<DiningEvent, 'key'>): string {
  return Linking.createURL(`/event/${encodeURIComponent(event.key)}`);
}

/**
 * Shareable HTTPS link (D7): `https://…/e/?k=<key>`. Custom-scheme links aren't tappable in many
 * messengers; an https link always is. The landing page then opens the app.
 *
 * In Expo Go / dev the in-app link isn't the production scheme (it points at the sender's dev
 * server), so it's carried along as `app=`. The page only follows it for a local-network dev
 * server and the same key (site/e/app-link.js), never an arbitrary host. Built by hand: Hermes'
 * URL has no writable searchParams.
 */
export function eventLink(event: Pick<DiningEvent, 'key'>): string {
  const inApp = appLink(event);
  const params = [`k=${encodeURIComponent(event.key)}`];
  if (!inApp.startsWith(APP_SCHEME)) params.push(`app=${encodeURIComponent(inApp)}`);
  return `${SHARE_BASE_URL}e/?${params.join('&')}`;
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

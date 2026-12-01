import { normaliseText } from '@/shared/lib/normaliseText';

import type { RawEvent } from './schema';
import { KNOWN_SERVER_STATUSES } from './status';
import type { DiningEvent, EventIssue, EventKey, EventLocation, EventTone } from './types';

const KNOWN_TYPES: Record<string, { label: string; tone: EventTone }> = {
  dinner: { label: 'Dinner', tone: 'dinner' },
  drink: { label: 'Drinks', tone: 'drink' },
  run: { label: 'Run', tone: 'run' },
};

const FALLBACK_TYPE = 'event';

const titleCase = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const cleanString = (s: string | null | undefined) => {
  const trimmed = s?.trim();
  return trimmed ? trimmed : null;
};
const isNonNegativeNumber = (n: number | null | undefined): n is number =>
  typeof n === 'number' && Number.isFinite(n) && n >= 0;

/** Composite key (D12). Missing parts become `x` so the key is always defined. */
export function eventKey(id: string, zoneId?: number | null, cityId?: number | null): EventKey {
  return `${id}~${zoneId ?? 'x'}~${cityId ?? 'x'}`;
}

function normaliseType(raw: string | null | undefined, issues: EventIssue[]) {
  const type = raw?.trim().toLowerCase();
  if (!type) {
    issues.push('type-missing');
    return { type: FALLBACK_TYPE, typeLabel: 'Event', tone: 'other' as const };
  }
  const known = KNOWN_TYPES[type];
  if (known) return { type, typeLabel: known.label, tone: known.tone };
  issues.push('type-unknown');
  return { type, typeLabel: titleCase(type), tone: 'other' as const };
}

function normaliseDate(raw: string | null | undefined, issues: EventIssue[]): Date | null {
  if (!raw?.trim()) {
    issues.push('date-missing');
    return null;
  }
  const time = Date.parse(raw);
  if (Number.isNaN(time)) {
    issues.push('date-invalid');
    return null;
  }
  return new Date(time);
}

function normaliseLocation(zone: RawEvent['zone'], issues: EventIssue[]): EventLocation | null {
  if (!zone) {
    issues.push('location-missing');
    return null;
  }
  const zoneName = cleanString(zone.name);
  if (!zoneName) issues.push('zone-name-missing');
  if (!zone.city) issues.push('city-missing');
  return {
    zoneId: zone.id,
    zoneName,
    cityId: zone.city?.id ?? null,
    cityName: cleanString(zone.city?.name),
    countryName: cleanString(zone.city?.country?.name),
  };
}

function normaliseCapacity(raw: RawEvent, issues: EventIssue[]) {
  const booked = isNonNegativeNumber(raw.booked) ? raw.booked : null;
  if (booked === null) issues.push('booked-missing');

  const capacity = isNonNegativeNumber(raw.capacity) && raw.capacity > 0 ? raw.capacity : null;
  if (capacity === null) issues.push('capacity-invalid');

  if (booked !== null && capacity !== null && booked > capacity) issues.push('over-booked');
  return { booked, capacity };
}

function normaliseServerStatus(raw: string | null | undefined, issues: EventIssue[]) {
  const status = raw?.trim().toLowerCase() || null;
  if (!status) issues.push('status-missing');
  else if (!KNOWN_SERVER_STATUSES.has(status)) issues.push('status-unknown');
  return status;
}

/** §5.7: no date, no location or city, no usable capacity or booked count. */
const INCOMPLETE_ISSUES: readonly EventIssue[] = [
  'date-missing',
  'date-invalid',
  'location-missing',
  'city-missing',
  'booked-missing',
  'capacity-invalid',
];

/** Cleans one validated server item. Pure; never throws. */
export function normaliseEvent(raw: RawEvent): DiningEvent {
  const issues: EventIssue[] = [];
  const id = raw.id.trim();
  const { type, typeLabel, tone } = normaliseType(raw.type, issues);
  const startsAt = normaliseDate(raw.date, issues);
  const location = normaliseLocation(raw.zone, issues);
  const { booked, capacity } = normaliseCapacity(raw, issues);
  const serverStatus = normaliseServerStatus(raw.status, issues);

  return {
    key: eventKey(id, raw.zone?.id, raw.zone?.city?.id),
    id,
    type,
    typeLabel,
    tone,
    startsAt,
    location,
    booked,
    capacity,
    serverStatus,
    searchText: normaliseText(
      [typeLabel, location?.zoneName, location?.cityName, location?.countryName]
        .filter(Boolean)
        .join(' '),
    ),
    issues,
    isIncomplete: issues.some((issue) => INCOMPLETE_ISSUES.includes(issue)),
  };
}

export interface NormaliseResult {
  events: DiningEvent[];
  /** Keys seen more than once; only the first occurrence is kept. */
  duplicateKeys: EventKey[];
}

export function normaliseEvents(raws: readonly RawEvent[]): NormaliseResult {
  const seen = new Set<EventKey>();
  const duplicateKeys: EventKey[] = [];
  const events: DiningEvent[] = [];

  for (const raw of raws) {
    const event = normaliseEvent(raw);
    if (seen.has(event.key)) {
      duplicateKeys.push(event.key);
      continue;
    }
    seen.add(event.key);
    events.push(event);
  }
  return { events, duplicateKeys };
}

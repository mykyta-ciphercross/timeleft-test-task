import { calendarDaysBetween, weekdayIndex } from '@/shared/lib/formatDate';

import type { DiningEvent, EventTone, EventView } from '../domain/types';

export type WhenFilter = 'any' | 'today' | 'week' | 'weekend' | 'month';

export const WHEN_LABELS: Record<WhenFilter, string> = {
  any: 'Any time',
  today: 'Today',
  week: 'Next 7 days',
  weekend: 'This weekend',
  month: 'Next 30 days',
};

/** Filter-sheet state (§5.4). Status lives in the summary chips, not here. */
export interface EventFilters {
  /** `null` = all cities. Set by the headline city picker or the filter sheet. */
  cityId: number | null;
  /** Areas within the selected city; empty = all. */
  zoneIds: number[];
  /** Normalised type keys; empty = all. */
  types: string[];
  when: WhenFilter;
  onlyAvailable: boolean;
}

export const NO_FILTERS: EventFilters = {
  cityId: null,
  zoneIds: [],
  types: [],
  when: 'any',
  onlyAvailable: false,
};

/** Same filters with the sheet-only parts reset; the city is kept (it lives in the headline). */
export const clearSheetFilters = (filters: EventFilters): EventFilters => ({
  ...NO_FILTERS,
  cityId: filters.cityId,
});

/** True when nothing but (optionally) the city is set — what the sheet's Clear would produce. */
export const hasSheetFilters = (filters: EventFilters) => activeFilterCount(filters) > 0;

/** Calendar-day offsets (from today, device zone) that count as "this weekend". */
function weekendOffsets(now: Date, timeZone?: string): number[] {
  const today = weekdayIndex(now, timeZone); // 0 = Sunday
  if (today === 0) return [0]; // Sunday: only today is left
  const untilSaturday = 6 - today; // Saturday → 0
  return [untilSaturday, untilSaturday + 1];
}

/**
 * Time windows are calendar days in the DEVICE zone, on purpose: cards and details show device
 * time (D1), so "Today" in the filter matches "Today" on the card. A Bangkok event at 02:00
 * local is "Today" for a Madrid user if it is today in Madrid.
 */
function matchesWhen(event: EventView, when: WhenFilter, now: Date, timeZone?: string) {
  if (when === 'any') return true;
  if (!event.startsAt) return false; // can't place an undated event in a time window
  const offset = calendarDaysBetween(now, event.startsAt, timeZone);
  switch (when) {
    case 'today':
      return offset === 0;
    case 'week':
      return offset >= 0 && offset < 7;
    case 'month':
      return offset >= 0 && offset < 30;
    case 'weekend':
      return weekendOffsets(now, timeZone).includes(offset);
  }
}

export function matchesFilters(
  event: EventView,
  filters: EventFilters,
  now: Date,
  timeZone?: string,
): boolean {
  if (filters.cityId !== null && event.location?.cityId !== filters.cityId) return false;
  if (filters.zoneIds.length > 0 && !filters.zoneIds.includes(event.location?.zoneId ?? -1))
    return false;
  if (filters.types.length > 0 && !filters.types.includes(event.type)) return false;
  if (filters.onlyAvailable && !['open', 'almostFull'].includes(event.availability.kind))
    return false;
  return matchesWhen(event, filters.when, now, timeZone);
}

/** Badge count on the Filters chip. The city is excluded: it's shown in the headline. */
export function activeFilterCount(filters: EventFilters): number {
  return (
    (filters.zoneIds.length > 0 ? 1 : 0) +
    (filters.types.length > 0 ? 1 : 0) +
    (filters.when !== 'any' ? 1 : 0) +
    (filters.onlyAvailable ? 1 : 0)
  );
}

export interface CityOption {
  id: number;
  name: string;
  country: string | null;
  count: number;
}
export interface ZoneOption {
  id: number;
  name: string;
  count: number;
}
export interface TypeOption {
  type: string;
  label: string;
  tone: EventTone;
  count: number;
}

export interface FilterOptions {
  cities: CityOption[];
  zonesByCity: Map<number, ZoneOption[]>;
  types: TypeOption[];
}

const byCountThenName = <T extends { count: number }>(
  a: T & { name?: string; label?: string },
  b: T & { name?: string; label?: string },
) => b.count - a.count || (a.name ?? a.label ?? '').localeCompare(b.name ?? b.label ?? '');

/** Choices for the filter sheet and city picker, derived from the data (cities/types can change). */
export function buildFilterOptions(
  events: readonly Pick<DiningEvent, 'location' | 'type' | 'typeLabel' | 'tone'>[],
): FilterOptions {
  const cities = new Map<number, CityOption>();
  const zones = new Map<number, Map<number, ZoneOption>>();
  const types = new Map<string, TypeOption>();

  for (const e of events) {
    const loc = e.location;
    if (loc?.cityId != null && loc.cityName) {
      const city = cities.get(loc.cityId) ?? {
        id: loc.cityId,
        name: loc.cityName,
        country: loc.countryName,
        count: 0,
      };
      city.count += 1;
      cities.set(loc.cityId, city);

      if (loc.zoneName) {
        const cityZones = zones.get(loc.cityId) ?? new Map<number, ZoneOption>();
        const zone = cityZones.get(loc.zoneId) ?? { id: loc.zoneId, name: loc.zoneName, count: 0 };
        zone.count += 1;
        cityZones.set(loc.zoneId, zone);
        zones.set(loc.cityId, cityZones);
      }
    }
    const type = types.get(e.type) ?? { type: e.type, label: e.typeLabel, tone: e.tone, count: 0 };
    type.count += 1;
    types.set(e.type, type);
  }

  return {
    cities: [...cities.values()].sort(byCountThenName),
    zonesByCity: new Map(
      [...zones.entries()].map(([id, z]) => [id, [...z.values()].sort(byCountThenName)]),
    ),
    types: [...types.values()].sort(byCountThenName),
  };
}

import { makeViews } from '@/test/fixtures/events';

import {
  activeFilterCount,
  buildFilterOptions,
  matchesFilters,
  NO_FILTERS,
  type EventFilters,
} from '../filters';

// Wednesday 2 Dec 2026, 10:00 in Paris
const now = new Date('2026-12-02T09:00:00Z');
const tz = 'Europe/Paris';
const london = {
  id: 28,
  name: 'Brixton',
  city: { id: 11, name: 'London', country: { id: 7, name: 'United Kingdom' } },
};
const views = makeViews(
  [
    { id: 'today', date: '2026-12-02T19:00:00Z' }, // Wed
    { id: 'sat', type: 'run', date: '2026-12-05T08:00:00Z' }, // Sat
    { id: 'sun', type: 'drink', date: '2026-12-06T18:00:00Z', zone: london }, // Sun
    { id: 'in8', date: '2026-12-10T19:00:00Z', booked: 10, capacity: 10 }, // +8 days, full
    { id: 'in40', date: '2027-01-11T19:00:00Z' },
    { id: 'tba', date: null },
  ],
  now,
);
const ids = (filters: Partial<EventFilters>) =>
  views.filter((e) => matchesFilters(e, { ...NO_FILTERS, ...filters }, now, tz)).map((e) => e.id);

describe('matchesFilters', () => {
  it('no filters → everything', () => {
    expect(ids({})).toHaveLength(6);
  });

  it('city and area', () => {
    expect(ids({ cityId: 11 })).toEqual(['sun']);
    expect(ids({ cityId: 1, zoneIds: [1] })).toEqual(['today', 'sat', 'in8', 'in40', 'tba']);
    expect(ids({ zoneIds: [28] })).toEqual(['sun']);
  });

  it('type (multi)', () => {
    expect(ids({ types: ['run', 'drink'] })).toEqual(['sat', 'sun']);
  });

  it.each([
    ['today', ['today']],
    ['weekend', ['sat', 'sun']],
    ['week', ['today', 'sat', 'sun']],
    ['month', ['today', 'sat', 'sun', 'in8']],
  ] as const)('when = %s', (when, expected) => {
    expect(ids({ when })).toEqual(expected);
  });

  it('a date filter excludes events without a date', () => {
    expect(ids({ when: 'month' })).not.toContain('tba');
  });

  it('only with spots left hides full and unknown-capacity events', () => {
    const extra = makeViews([{ id: 'zero', booked: 0, capacity: 0 }], now);
    const matches = [...views, ...extra]
      .filter((e) => matchesFilters(e, { ...NO_FILTERS, onlyAvailable: true }, now, tz))
      .map((e) => e.id);
    expect(matches).not.toContain('in8');
    expect(matches).not.toContain('zero');
    expect(matches).toContain('today');
  });
});

describe('weekend edge cases', () => {
  const weekendIds = (nowIso: string) => {
    const n = new Date(nowIso);
    return makeViews(
      [
        { id: 'sat', date: '2026-12-05T10:00:00Z' },
        { id: 'sun', date: '2026-12-06T10:00:00Z' },
        { id: 'nextSat', date: '2026-12-12T10:00:00Z' },
      ],
      n,
    )
      .filter((e) => matchesFilters(e, { ...NO_FILTERS, when: 'weekend' }, n, tz))
      .map((e) => e.id);
  };

  it('on Saturday: today and tomorrow', () => {
    expect(weekendIds('2026-12-05T08:00:00Z')).toEqual(['sat', 'sun']);
  });

  it('on Sunday: only today is left', () => {
    expect(weekendIds('2026-12-06T08:00:00Z')).toEqual(['sun']);
  });

  it('on Monday: the coming weekend', () => {
    expect(weekendIds('2026-12-07T08:00:00Z')).toEqual(['nextSat']);
  });
});

describe('activeFilterCount', () => {
  it('counts sheet filters but not the city (shown in the headline)', () => {
    expect(activeFilterCount(NO_FILTERS)).toBe(0);
    expect(activeFilterCount({ ...NO_FILTERS, cityId: 1 })).toBe(0);
    expect(
      activeFilterCount({
        cityId: 1,
        zoneIds: [1, 2],
        types: ['run'],
        when: 'week',
        onlyAvailable: true,
      }),
    ).toBe(4);
  });
});

describe('buildFilterOptions', () => {
  it('derives cities, areas and types from the data, busiest first', () => {
    const options = buildFilterOptions(views);
    expect(options.cities.map((c) => [c.name, c.count])).toEqual([
      ['Paris', 5],
      ['London', 1],
    ]);
    expect(options.zonesByCity.get(11)).toEqual([{ id: 28, name: 'Brixton', count: 1 }]);
    expect(options.types.map((t) => t.type)).toEqual(['dinner', 'drink', 'run']);
  });
});

import { makeRawEvent, parisZone, zurichZone } from '@/test/fixtures/rawEvent';

import { normaliseEvent, normaliseEvents } from '../normalise';
import { RawEventSchema } from '../schema';

/** Every anomaly below is a real shape from docs/api-snapshot/anomalies.json. */
const normalise = (overrides: Parameters<typeof makeRawEvent>[0] = {}) =>
  normaliseEvent(RawEventSchema.parse(makeRawEvent(overrides)));

describe('normaliseEvent: clean event', () => {
  it('builds the domain model', () => {
    const event = normalise();
    expect(event).toMatchObject({
      key: 'evt_1~1~1',
      id: 'evt_1',
      type: 'dinner',
      typeLabel: 'Dinner',
      tone: 'dinner',
      startsAt: new Date('2026-12-05T19:30:00Z'),
      location: {
        zoneId: 1,
        zoneName: '11th',
        cityId: 1,
        cityName: 'Paris',
        countryName: 'France',
      },
      booked: 4,
      capacity: 10,
      serverStatus: 'upcoming',
      issues: [],
      isIncomplete: false,
    });
  });

  it('builds an accent-free search string from type, zone, city and country', () => {
    expect(normalise({ zone: zurichZone, type: 'run' }).searchText).toBe(
      'run kreis 4 zurich switzerland',
    );
  });
});

describe('normaliseEvent: type', () => {
  it.each([
    ['DRINK', 'drink', 'Drinks', 'drink'],
    [' drink ', 'drink', 'Drinks', 'drink'],
    ['run ', 'run', 'Run', 'run'],
    ['Dinner', 'dinner', 'Dinner', 'dinner'],
  ])('%p is cleaned to a known type', (raw, type, typeLabel, tone) => {
    const event = normalise({ type: raw });
    expect(event).toMatchObject({ type, typeLabel, tone, issues: [] });
  });

  it('keeps an unknown type, title-cased, with the neutral tone', () => {
    expect(normalise({ type: 'brunch' })).toMatchObject({
      type: 'brunch',
      typeLabel: 'Brunch',
      tone: 'other',
      issues: ['type-unknown'],
      isIncomplete: false,
    });
  });

  it.each(['', null])('falls back to a generic "Event" when type is %p', (raw) => {
    expect(normalise({ type: raw })).toMatchObject({
      type: 'event',
      typeLabel: 'Event',
      tone: 'other',
      issues: ['type-missing'],
    });
  });
});

describe('normaliseEvent: incomplete events', () => {
  it('missing date', () => {
    const event = normalise({ date: null });
    expect(event.startsAt).toBeNull();
    expect(event.issues).toContain('date-missing');
    expect(event.isIncomplete).toBe(true);
  });

  it('unparseable date is reported separately from a missing one', () => {
    const event = normalise({ date: 'next tuesday' });
    expect(event.issues).toEqual(['date-invalid']);
    expect(event.isIncomplete).toBe(true);
  });

  it('missing zone', () => {
    const event = normalise({ zone: null });
    expect(event).toMatchObject({ key: 'evt_1~x~x', location: null, isIncomplete: true });
    expect(event.issues).toContain('location-missing');
  });

  it('zone without a city', () => {
    const event = normalise({ zone: { id: 10, name: 'Malasaña', city: null } });
    expect(event.key).toBe('evt_1~10~x');
    expect(event.location).toMatchObject({ zoneName: 'Malasaña', cityId: null, cityName: null });
    expect(event.issues).toContain('city-missing');
    expect(event.isIncomplete).toBe(true);
  });

  it('empty zone name is flagged but the event stays complete (the city is known)', () => {
    const event = normalise({ zone: { ...parisZone, name: '' } });
    expect(event.location?.zoneName).toBeNull();
    expect(event.issues).toEqual(['zone-name-missing']);
    expect(event.isIncomplete).toBe(false);
  });

  it('booked missing', () => {
    const event = normalise({ booked: null });
    expect(event.booked).toBeNull();
    expect(event.issues).toContain('booked-missing');
    expect(event.isIncomplete).toBe(true);
  });

  it('0/0 capacity', () => {
    const event = normalise({ booked: 0, capacity: 0 });
    expect(event.capacity).toBeNull();
    expect(event.issues).toContain('capacity-invalid');
    expect(event.isIncomplete).toBe(true);
  });
});

describe('normaliseEvent: other flags', () => {
  it('over-booked (16/12) is flagged but still complete — it is simply Full', () => {
    const event = normalise({ booked: 16, capacity: 12 });
    expect(event).toMatchObject({ booked: 16, capacity: 12, issues: ['over-booked'] });
    expect(event.isIncomplete).toBe(false);
  });

  it.each([
    [null, 'status-missing'],
    ['postponed', 'status-unknown'],
  ])('server status %p → %s', (status, issue) => {
    expect(normalise({ status }).issues).toEqual([issue]);
  });

  it('lower-cases the server status', () => {
    expect(normalise({ status: 'Cancelled' }).serverStatus).toBe('cancelled');
  });
});

describe('normaliseEvents: identity (D12)', () => {
  const parse = (items: object[]) => items.map((item) => RawEventSchema.parse(item));

  it('keeps both evt_219 events: same id, different zone and city', () => {
    const london = { id: 28, name: 'Brixton', city: { id: 11, name: 'London', country: null } };
    const { events, duplicateKeys } = normaliseEvents(
      parse([
        makeRawEvent({ id: 'evt_219', zone: { ...parisZone, id: 3 } }),
        makeRawEvent({ id: 'evt_219', zone: london }),
      ]),
    );
    expect(events.map((e) => e.key)).toEqual(['evt_219~3~1', 'evt_219~28~11']);
    expect(duplicateKeys).toEqual([]);
  });

  it('drops a true duplicate (same composite key) and keeps the first', () => {
    const { events, duplicateKeys } = normaliseEvents(
      parse([makeRawEvent({ booked: 1 }), makeRawEvent({ booked: 9 })]),
    );
    expect(events).toHaveLength(1);
    expect(events[0].booked).toBe(1);
    expect(duplicateKeys).toEqual(['evt_1~1~1']);
  });
});

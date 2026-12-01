import { makeViews } from '@/test/fixtures/events';

import {
  availabilityLabel,
  eventAccessibilityLabel,
  eventBadge,
  locationLabel,
} from '../presentation';

const now = new Date('2026-12-01T10:00:00Z');
const fmt = { locale: 'en-GB', timeZone: 'Europe/Paris' };

describe('availabilityLabel', () => {
  it.each([
    [{ kind: 'open', spotsLeft: 8, fill: 0.2 }, '8 spots left'],
    [{ kind: 'open', spotsLeft: 1, fill: 0.5 }, '1 spot left'],
    [{ kind: 'almostFull', spotsLeft: 2, fill: 0.8 }, 'Almost full · 2 left'],
    [{ kind: 'almostFull', spotsLeft: 1, fill: 0.9 }, 'Almost full · 1 left'],
    [{ kind: 'full', spotsLeft: 0, fill: 1 }, 'Full'],
    [{ kind: 'unknown' }, 'Spots TBA'],
  ] as const)('%o → %s', (availability, label) => {
    expect(availabilityLabel(availability)).toBe(label);
  });
});

describe('eventBadge', () => {
  it('prefers "Going" over everything, then live, cancelled, incomplete, past', () => {
    const [mine] = makeViews([{ id: 'a' }], now, new Set(['a~1~1']));
    expect(eventBadge(mine)?.label).toBe('Going ✓');

    const [live] = makeViews([{ date: '2026-12-01T09:30:00Z' }], now);
    expect(eventBadge(live)).toEqual({ label: 'Live now', tone: 'live' });

    const [cancelled] = makeViews([{ status: 'cancelled', date: null }], now);
    expect(eventBadge(cancelled)?.label).toBe('Cancelled');

    const [incomplete] = makeViews([{ date: null }], now);
    expect(eventBadge(incomplete)?.label).toBe('Details TBA');

    const [past] = makeViews([{ date: '2026-11-01T19:00:00Z' }], now);
    expect(eventBadge(past)?.label).toBe('Ended');

    const [plain] = makeViews([{}], now);
    expect(eventBadge(plain)).toBeNull();
  });
});

describe('locationLabel', () => {
  const [event] = makeViews([{}], now);
  it('shows the city only across all cities', () => {
    expect(locationLabel(event, false)).toBe('11th');
    expect(locationLabel(event, true)).toBe('11th, Paris');
  });

  it('handles missing parts', () => {
    const [noZone] = makeViews([{ zone: null }], now);
    expect(locationLabel(noZone, true)).toBe('Location TBA');
    const [noName] = makeViews(
      [{ zone: { id: 1, name: '', city: { id: 1, name: 'Paris' } } }],
      now,
    );
    expect(locationLabel(noName, false)).toBe('Paris');
  });
});

describe('eventAccessibilityLabel', () => {
  it('reads the whole card as one sentence', () => {
    const [event] = makeViews([{ booked: 8, capacity: 10 }], now);
    expect(eventAccessibilityLabel(event, now, fmt)).toBe(
      'Dinner in 11th, Paris, Saturday 5 December at 20:30, Almost full · 2 left',
    );
  });

  it('says when the date is unknown and skips availability for cancelled events', () => {
    const [event] = makeViews([{ date: null, status: 'cancelled' }], now);
    expect(eventAccessibilityLabel(event, now, fmt)).toBe(
      'Dinner in 11th, Paris, date to be announced, Cancelled',
    );
  });
});

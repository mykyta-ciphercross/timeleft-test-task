import { makeViews } from '@/test/fixtures/events';

import { rankEvents } from '../rank';
import { matchesStatuses, statusBucket } from '../status';

const now = new Date('2026-12-01T10:00:00Z');

const views = makeViews(
  [
    { id: 'late-half', date: '2026-12-09T19:00:00Z', booked: 5, capacity: 10 },
    { id: 'no-date', date: null, booked: 1, capacity: 10 },
    { id: 'soon-full', date: '2026-12-02T19:00:00Z', booked: 10, capacity: 10 },
    { id: 'zero-cap', date: '2026-12-01T12:00:00Z', booked: 0, capacity: 0 },
    { id: 'mid-empty', date: '2026-12-05T19:00:00Z', booked: 1, capacity: 20 },
  ],
  now,
);
const ids = (list: { id: string }[]) => list.map((e) => e.id);

describe('rankEvents (§5.7: incomplete events always last)', () => {
  it('soonest', () => {
    expect(ids(rankEvents(views, 'soonest'))).toEqual([
      'soon-full',
      'mid-empty',
      'late-half',
      'zero-cap', // has a date, but no usable capacity → incomplete
      'no-date',
    ]);
  });

  it('most popular (fill ratio, ties by date)', () => {
    expect(ids(rankEvents(views, 'popular')).slice(0, 3)).toEqual([
      'soon-full',
      'late-half',
      'mid-empty',
    ]);
    expect(ids(rankEvents(views, 'popular')).slice(3)).toEqual(['no-date', 'zero-cap']); // 10% full beats no capacity
  });

  it('most spots left', () => {
    expect(ids(rankEvents(views, 'spotsLeft')).slice(0, 3)).toEqual([
      'mid-empty',
      'late-half',
      'soon-full',
    ]);
  });

  it('does not mutate its input and is stable for equal events', () => {
    const copy = [...views];
    rankEvents(views, 'popular');
    expect(views).toEqual(copy);
    const twins = makeViews([{ id: 'b' }, { id: 'a' }], now);
    expect(ids(rankEvents(twins, 'soonest'))).toEqual(['a', 'b']);
  });
});

describe('status buckets', () => {
  it('groups date-less events with upcoming; live has its own chip', () => {
    expect(statusBucket('live')).toBe('live');
    expect(statusBucket('unknown')).toBe('upcoming');
    expect(statusBucket('past')).toBe('past');
    expect(statusBucket('cancelled')).toBe('cancelled');
  });

  it('filters by the selected buckets', () => {
    const [past] = makeViews([{ date: '2026-11-01T10:00:00Z' }], now);
    expect(matchesStatuses(past, ['upcoming'])).toBe(false);
    expect(matchesStatuses(past, ['upcoming', 'past'])).toBe(true);
  });
});

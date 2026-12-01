import { makeViews } from '@/test/fixtures/events';

import { DEFAULT_STATUSES, isAllStatuses, toggleStatus } from '../status';
import { countStatuses } from '../summary';

const now = new Date('2026-12-01T10:00:00Z');

describe('countStatuses', () => {
  it('counts every bucket and the total', () => {
    const views = makeViews(
      [
        { id: 'up', date: '2026-12-05T19:00:00Z' },
        { id: 'tba', date: null },
        { id: 'live', date: '2026-12-01T09:30:00Z' },
        { id: 'past1', date: '2026-11-01T19:00:00Z' },
        { id: 'past2', date: '2026-10-01T19:00:00Z' },
        { id: 'off', status: 'cancelled' },
      ],
      now,
    );
    expect(countStatuses(views)).toEqual({ all: 6, upcoming: 2, live: 1, past: 2, cancelled: 1 });
  });
});

describe('toggleStatus', () => {
  it('adds a status in a stable order', () => {
    expect(toggleStatus(['past'], 'upcoming')).toEqual(['upcoming', 'past']);
  });

  it('removes a status', () => {
    expect(toggleStatus(['upcoming', 'past'], 'past')).toEqual(['upcoming']);
  });

  it('never leaves the selection empty', () => {
    expect(toggleStatus(['past'], 'past')).toEqual(['past']);
  });

  it('knows when everything is selected', () => {
    expect(isAllStatuses(DEFAULT_STATUSES)).toBe(false);
    expect(isAllStatuses(['cancelled', 'past', 'live', 'upcoming'])).toBe(true);
  });
});

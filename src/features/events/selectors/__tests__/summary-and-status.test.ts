import { makeViews } from '@/test/fixtures/events';

import { visibleStatuses } from '../../components/StatusSummary';
import { ALL_STATUSES, DEFAULT_STATUSES, isAllStatuses, toggleStatus } from '../status';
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

  it('from the All state, a chip isolates that status (what the user sees)', () => {
    expect(toggleStatus(ALL_STATUSES, 'live')).toEqual(['live']);
  });

  it('never leaves the selection empty', () => {
    expect(toggleStatus(['past'], 'past')).toEqual(['past']);
  });

  it('knows when everything is selected', () => {
    expect(isAllStatuses(DEFAULT_STATUSES)).toBe(false);
    expect(isAllStatuses(['cancelled', 'past', 'live', 'upcoming'])).toBe(true);
  });
});

describe('visibleStatuses', () => {
  const counts = { all: 5, upcoming: 3, live: 0, past: 2, cancelled: 0 };

  it('hides zero-count chips, keeps Upcoming', () => {
    expect(visibleStatuses({ ...counts, upcoming: 0 }, ['upcoming', 'live'], false)).toEqual([
      'upcoming',
      'past',
    ]);
  });

  it('does not show "Live 0" just because Live is selected by default', () => {
    expect(visibleStatuses(counts, DEFAULT_STATUSES, false)).toEqual(['upcoming', 'past']);
  });

  it('shows a selected zero-count chip when otherwise nothing would look selected', () => {
    expect(visibleStatuses(counts, ['cancelled'], false)).toEqual([
      'upcoming',
      'past',
      'cancelled',
    ]);
  });
});

import { isStatusDisagreement, LIVE_WINDOW_MS, resolveStatus } from '../status';

const start = new Date('2026-12-05T19:00:00Z');
const at = (offsetMs: number) => new Date(start.getTime() + offsetMs);
const event = (serverStatus: string | null, startsAt: Date | null = start) => ({
  serverStatus,
  startsAt,
});

describe('resolveStatus', () => {
  it('is upcoming before the start', () => {
    expect(resolveStatus(event('upcoming'), at(-1))).toBe('upcoming');
  });

  it('is live from the start until the live window ends', () => {
    expect(resolveStatus(event('upcoming'), at(0))).toBe('live');
    expect(resolveStatus(event('upcoming'), at(LIVE_WINDOW_MS - 1))).toBe('live');
  });

  it('is past once the live window is over', () => {
    expect(resolveStatus(event('upcoming'), at(LIVE_WINDOW_MS))).toBe('past');
  });

  it('ignores a stale server status: "upcoming" in the past is past, "past" in the future is upcoming', () => {
    expect(resolveStatus(event('upcoming'), at(LIVE_WINDOW_MS * 10))).toBe('past');
    expect(resolveStatus(event('past'), at(-LIVE_WINDOW_MS))).toBe('upcoming');
  });

  it('keeps cancelled whatever the date', () => {
    expect(resolveStatus(event('cancelled'), at(-1))).toBe('cancelled');
    expect(resolveStatus(event('cancelled'), at(LIVE_WINDOW_MS * 10))).toBe('cancelled');
    expect(resolveStatus(event('cancelled', null), at(0))).toBe('cancelled');
  });

  it('computes a status when the server sent none', () => {
    expect(resolveStatus(event(null), at(-1))).toBe('upcoming');
  });

  it('is unknown without a date', () => {
    expect(resolveStatus(event('upcoming', null), at(0))).toBe('unknown');
  });

  it('accepts a custom live window', () => {
    expect(resolveStatus(event('upcoming'), at(30 * 60_000), 15 * 60_000)).toBe('past');
  });
});

describe('isStatusDisagreement', () => {
  it.each([
    ['upcoming', 'past', true],
    ['past', 'upcoming', true],
    ['past', 'live', true],
    ['upcoming', 'upcoming', false],
    ['upcoming', 'live', false], // the server has no live state
    ['cancelled', 'cancelled', false],
    ['upcoming', 'unknown', false], // can't compare without a date
    ['postponed', 'upcoming', false], // unknown values are reported separately
  ] as const)('server %s vs computed %s → %s', (server, computed, expected) => {
    expect(isStatusDisagreement(server, computed)).toBe(expected);
  });

  it('is false when the server sent no status', () => {
    expect(isStatusDisagreement(null, 'upcoming')).toBe(false);
  });
});

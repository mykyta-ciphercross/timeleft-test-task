import { makeRawEvent } from '@/test/fixtures/rawEvent';

import { normaliseEvents } from '../../domain/normalise';
import { RawEventSchema } from '../../domain/schema';
import { shareEvents } from '../structuralSharing';

const build = (items: Parameters<typeof makeRawEvent>[0][]) =>
  normaliseEvents(items.map((o) => RawEventSchema.parse(makeRawEvent(o)))).events;

describe('shareEvents', () => {
  it('returns the previous array when a refetch brings identical data', () => {
    const before = build([{ id: 'a' }, { id: 'b' }]);
    const after = build([{ id: 'a' }, { id: 'b' }]); // new objects, new Date instances
    expect(shareEvents(before, after)).toBe(before);
  });

  it('keeps unchanged events and replaces only the changed one', () => {
    const before = build([{ id: 'a' }, { id: 'b', booked: 4 }]);
    const after = build([{ id: 'a' }, { id: 'b', booked: 5 }]);
    const shared = shareEvents(before, after);
    expect(shared).not.toBe(before);
    expect(shared[0]).toBe(before[0]);
    expect(shared[1]).toBe(after[1]);
  });

  it('detects a changed date even though both are Date objects', () => {
    const before = build([{ id: 'a', date: '2026-12-05T19:30:00Z' }]);
    const after = build([{ id: 'a', date: '2026-12-05T20:00:00Z' }]);
    expect(shareEvents(before, after)[0]).toBe(after[0]);
  });

  it('handles removals and the first load', () => {
    const before = build([{ id: 'a' }, { id: 'b' }]);
    const after = build([{ id: 'a' }]);
    expect(shareEvents(before, after)).toEqual([before[0]]);
    expect(shareEvents(undefined, after)).toBe(after);
  });
});

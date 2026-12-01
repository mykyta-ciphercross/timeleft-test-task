import { makeRawEvent, parisZone } from '@/test/fixtures/rawEvent';

import { normaliseEvents } from '../../domain/normalise';
import { RawEventSchema } from '../../domain/schema';
import { findEvent } from '../queries';

const london = { id: 28, name: 'Brixton', city: { id: 11, name: 'London', country: null } };
const { events } = normaliseEvents(
  [
    makeRawEvent({ id: 'evt_219', zone: { ...parisZone, id: 3 } }),
    makeRawEvent({ id: 'evt_219', zone: london }),
    makeRawEvent({ id: 'evt_7' }),
  ].map((e) => RawEventSchema.parse(e)),
);

describe('findEvent (deep-link lookup, §4.4)', () => {
  it('finds by exact composite key — the London evt_219, not the Paris one', () => {
    expect(findEvent(events, 'evt_219~28~11')?.location?.cityName).toBe('London');
  });

  it('falls back to the first event with a plain id (old-style links)', () => {
    expect(findEvent(events, 'evt_219')?.key).toBe('evt_219~3~1');
    expect(findEvent(events, 'evt_7')?.key).toBe('evt_7~1~1');
  });

  it('does not fall back for a composite key that no longer matches', () => {
    expect(findEvent(events, 'evt_219~99~1')).toBeUndefined();
  });

  it('returns undefined for an unknown id', () => {
    expect(findEvent(events, 'evt_404')).toBeUndefined();
  });
});

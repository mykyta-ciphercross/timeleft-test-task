import { makeRawEvent } from '@/test/fixtures/rawEvent';

import { SchemaError } from '../errors';
import { parseEventsResponse } from '../parse';

describe('parseEventsResponse', () => {
  it('accepts a valid list', () => {
    const { events, rejected } = parseEventsResponse([makeRawEvent(), makeRawEvent({ id: 'b' })]);
    expect(events).toHaveLength(2);
    expect(rejected).toEqual([]);
  });

  it('accepts nulls the API really sends (repaired later by normalise)', () => {
    const { events } = parseEventsResponse([
      makeRawEvent({ type: null, date: null, zone: null, booked: null, status: null }),
      makeRawEvent({ zone: { id: 10, name: 'Malasaña', city: null } }),
      makeRawEvent({ status: undefined }), // missing key
    ]);
    expect(events).toHaveLength(3);
  });

  it('drops only the items whose types are wrong and says why', () => {
    const { events, rejected } = parseEventsResponse([
      makeRawEvent({ id: 'ok' }),
      makeRawEvent({ id: 'bad-capacity', capacity: '12' }),
      makeRawEvent({ id: 'bad-zone', zone: 'Paris' }),
      makeRawEvent({ id: '' }),
      'not an object',
    ]);
    expect(events.map((e) => e.id)).toEqual(['ok']);
    expect(rejected.map((r) => r.index)).toEqual([1, 2, 3, 4]);
    expect(rejected[0]).toMatchObject({
      id: 'bad-capacity',
      reason: expect.stringContaining('capacity'),
    });
  });

  it('treats an empty list as valid (an empty city, not a broken API)', () => {
    expect(parseEventsResponse([])).toEqual({ events: [], rejected: [] });
  });

  it.each([
    ['an object', { events: [] }],
    ['a string', 'Not Found'],
    ['null', null],
  ])('throws SchemaError when the body is %s', (_, body) => {
    expect(() => parseEventsResponse(body)).toThrow(SchemaError);
  });

  it('throws SchemaError when no item is valid', () => {
    expect(() => parseEventsResponse([{ foo: 1 }, { id: 42 }])).toThrow(SchemaError);
  });
});

import { makeRawEvent } from '@/test/fixtures/rawEvent';

import { computeAvailability } from '../availability';
import { normaliseEvent } from '../normalise';
import { RawEventSchema } from '../schema';
import { getBookingBlocker, toEventView } from '../view';

describe('computeAvailability', () => {
  it.each([
    [0, 10, { kind: 'open', spotsLeft: 10, fill: 0 }],
    [7, 10, { kind: 'open', spotsLeft: 3, fill: 0.7 }],
    [8, 10, { kind: 'almostFull', spotsLeft: 2, fill: 0.8 }],
    [9, 10, { kind: 'almostFull', spotsLeft: 1, fill: 0.9 }],
    [10, 10, { kind: 'full', spotsLeft: 0, fill: 1 }],
    [16, 12, { kind: 'full', spotsLeft: 0, fill: 1 }], // over-booked → Full (D6)
  ])('%i/%i', (booked, capacity, expected) => {
    expect(computeAvailability(booked, capacity)).toEqual(expected);
  });

  it.each([
    [null, 10],
    [4, null],
    [0, 0],
  ])('%p/%p is unknown', (booked, capacity) => {
    expect(computeAvailability(booked, capacity)).toEqual({ kind: 'unknown' });
  });
});

describe('getBookingBlocker', () => {
  const base = {
    isMine: false,
    status: 'upcoming' as const,
    availability: { kind: 'open' as const, spotsLeft: 3, fill: 0.7 },
    isIncomplete: false,
  };

  it('is null for a bookable event', () => {
    expect(getBookingBlocker(base)).toBeNull();
  });

  it.each([
    [{ isMine: true }, 'booked'],
    [{ status: 'cancelled' }, 'cancelled'],
    [{ status: 'past' }, 'past'],
    [{ status: 'live' }, 'live'],
    [{ isIncomplete: true }, 'incomplete'],
    [{ status: 'unknown' }, 'incomplete'],
    [{ availability: { kind: 'full', spotsLeft: 0, fill: 1 } }, 'full'],
  ] as const)('%o → %s', (patch, expected) => {
    expect(getBookingBlocker({ ...base, ...patch })).toBe(expected);
  });

  it('reports "booked" before "full" — your own booking can fill the event', () => {
    expect(
      getBookingBlocker({
        ...base,
        isMine: true,
        availability: { kind: 'full', spotsLeft: 0, fill: 1 },
      }),
    ).toBe('booked');
  });
});

describe('toEventView', () => {
  const event = normaliseEvent(RawEventSchema.parse(makeRawEvent({ booked: 9, capacity: 10 })));
  const before = new Date('2026-12-01T10:00:00Z');

  it('derives status, availability and bookability', () => {
    const view = toEventView(event, before, new Set());
    expect(view).toMatchObject({
      status: 'upcoming',
      isMine: false,
      effectiveBooked: 9,
      availability: { kind: 'almostFull', spotsLeft: 1 },
      bookingBlocker: null,
    });
  });

  it('counts our own booking: 9/10 + me → Full, shown as booked', () => {
    const view = toEventView(event, before, new Set([event.key]));
    expect(view).toMatchObject({
      isMine: true,
      effectiveBooked: 10,
      availability: { kind: 'full' },
      bookingBlocker: 'booked',
    });
  });

  it('moves with time without re-normalising', () => {
    const later = new Date('2026-12-06T10:00:00Z');
    expect(toEventView(event, later, new Set()).status).toBe('past');
  });
});

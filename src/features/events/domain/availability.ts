import type { Availability } from './types';

/** From this fill ratio an event is shown as "Almost full". */
export const ALMOST_FULL_AT = 0.8;

/**
 * Availability from booked / capacity (both already validated by `normalise`).
 * Over-booked events (16/12) are simply Full for the user (D6).
 */
export function computeAvailability(booked: number | null, capacity: number | null): Availability {
  if (booked === null || capacity === null || capacity <= 0) return { kind: 'unknown' };

  const spotsLeft = Math.max(0, capacity - booked);
  if (spotsLeft === 0) return { kind: 'full', spotsLeft: 0, fill: 1 };

  const fill = booked / capacity;
  return { kind: fill >= ALMOST_FULL_AT ? 'almostFull' : 'open', spotsLeft, fill };
}

/**
 * Builds API-shaped event objects for tests. Defaults are a valid Paris dinner;
 * override any field, including with the broken shapes seen in docs/api-snapshot.
 */
export interface RawEventInput {
  id?: unknown;
  type?: unknown;
  date?: unknown;
  zone?: unknown;
  booked?: unknown;
  capacity?: unknown;
  status?: unknown;
}

export const parisZone = {
  id: 1,
  name: '11th',
  city: { id: 1, name: 'Paris', country: { id: 1, name: 'France' } },
};

export const zurichZone = {
  id: 40,
  name: 'Kreis 4',
  city: { id: 14, name: 'Zürich', country: { id: 10, name: 'Switzerland' } },
};

export function makeRawEvent(overrides: RawEventInput = {}): Record<string, unknown> {
  return {
    id: 'evt_1',
    type: 'dinner',
    date: '2026-12-05T19:30:00Z',
    zone: parisZone,
    booked: 4,
    capacity: 10,
    status: 'upcoming',
    ...overrides,
  };
}

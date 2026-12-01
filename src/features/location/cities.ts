/**
 * Static facts the API doesn't send (§12 asks the backend for them): city-centre coordinates
 * for "nearest city" matching (D8) and IANA time zones for "20:30 in Paris" (D1).
 * Keyed by the API's `city.id`. A city missing here still works everywhere; it just can't be
 * matched by GPS and its local time isn't shown.
 */
export interface KnownCity {
  name: string;
  timeZone: string;
  latitude: number;
  longitude: number;
}

export const KNOWN_CITIES: Readonly<Record<number, KnownCity>> = {
  1: { name: 'Paris', timeZone: 'Europe/Paris', latitude: 48.8566, longitude: 2.3522 },
  2: { name: 'Lyon', timeZone: 'Europe/Paris', latitude: 45.764, longitude: 4.8357 },
  3: { name: 'Málaga', timeZone: 'Europe/Madrid', latitude: 36.7213, longitude: -4.4214 },
  4: { name: 'Madrid', timeZone: 'Europe/Madrid', latitude: 40.4168, longitude: -3.7038 },
  5: { name: 'São Paulo', timeZone: 'America/Sao_Paulo', latitude: -23.5505, longitude: -46.6333 },
  6: { name: 'Manaus', timeZone: 'America/Manaus', latitude: -3.119, longitude: -60.0217 },
  7: { name: 'New York', timeZone: 'America/New_York', latitude: 40.7128, longitude: -74.006 },
  8: {
    name: 'Los Angeles',
    timeZone: 'America/Los_Angeles',
    latitude: 34.0522,
    longitude: -118.2437,
  },
  9: { name: 'Kraków', timeZone: 'Europe/Warsaw', latitude: 50.0647, longitude: 19.945 },
  10: { name: 'Zürich', timeZone: 'Europe/Zurich', latitude: 47.3769, longitude: 8.5417 },
  11: { name: 'London', timeZone: 'Europe/London', latitude: 51.5074, longitude: -0.1278 },
  12: { name: 'Bangkok', timeZone: 'Asia/Bangkok', latitude: 13.7563, longitude: 100.5018 },
  13: {
    name: 'Melbourne',
    timeZone: 'Australia/Melbourne',
    latitude: -37.8136,
    longitude: 144.9631,
  },
  14: { name: 'Lisboa', timeZone: 'Europe/Lisbon', latitude: 38.7223, longitude: -9.1393 },
};

export function cityTimeZone(cityId: number | null | undefined): string | undefined {
  return cityId == null ? undefined : KNOWN_CITIES[cityId]?.timeZone;
}

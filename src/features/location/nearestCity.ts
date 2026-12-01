import { KNOWN_CITIES } from './cities';

export interface Coordinates {
  latitude: number;
  longitude: number;
}

/** Great-circle distance in km (haversine). */
export function distanceKm(a: Coordinates, b: Coordinates): number {
  const R = 6371;
  const rad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = rad(b.latitude - a.latitude);
  const dLon = rad(b.longitude - a.longitude);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(rad(a.latitude)) * Math.cos(rad(b.latitude)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

/** How far a user can be from a city centre and still get it by default (D8). */
export const NEARBY_KM = 100;

/**
 * Nearest supported city within `maxKm`, else null (e.g. the iOS simulator's default Cupertino
 * location). Matching against our own coordinates avoids reverse-geocoding name mismatches
 * ("Lisbon" vs "Lisboa", "Zurich" vs "Zürich").
 */
export function nearestCity(
  position: Coordinates,
  maxKm: number = NEARBY_KM,
  cities: Readonly<Record<number, Coordinates>> = KNOWN_CITIES,
): number | null {
  let best: { id: number; km: number } | null = null;
  for (const [id, city] of Object.entries(cities)) {
    const km = distanceKm(position, city);
    if (km <= maxKm && (!best || km < best.km)) best = { id: Number(id), km };
  }
  return best?.id ?? null;
}

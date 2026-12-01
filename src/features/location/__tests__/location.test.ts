import * as Location from 'expo-location';

import { detectCity, locationPermission, requestLocationPermission } from '../location';
import { distanceKm, nearestCity } from '../nearestCity';

jest.mock('expo-location', () => ({
  getForegroundPermissionsAsync: jest.fn(),
  requestForegroundPermissionsAsync: jest.fn(),
  getLastKnownPositionAsync: jest.fn(),
  getCurrentPositionAsync: jest.fn(),
  Accuracy: { Low: 2 },
}));

const perms = Location.getForegroundPermissionsAsync as jest.Mock;
const request = Location.requestForegroundPermissionsAsync as jest.Mock;
const lastKnown = Location.getLastKnownPositionAsync as jest.Mock;
const current = Location.getCurrentPositionAsync as jest.Mock;
const at = (latitude: number, longitude: number) => ({ coords: { latitude, longitude } });

beforeEach(() => jest.resetAllMocks());

describe('nearestCity', () => {
  it.each([
    [48.8606, 2.3376, 1], // Louvre → Paris
    [48.8049, 2.1204, 1], // Versailles (~20 km) → Paris
    [45.75, 4.85, 2], // Lyon
    [40.4168, -3.7038, 4], // Madrid
    [-23.55, -46.63, 5], // São Paulo
    [47.37, 8.54, 10], // Zürich
  ])('(%p, %p) → city %p', (lat, lon, id) => {
    expect(nearestCity({ latitude: lat, longitude: lon })).toBe(id);
  });

  it('is null far from every city (the iOS simulator default, Cupertino)', () => {
    expect(nearestCity({ latitude: 37.3349, longitude: -122.009 })).toBeNull();
  });

  it('measures great-circle distance', () => {
    const paris = { latitude: 48.8566, longitude: 2.3522 };
    const london = { latitude: 51.5074, longitude: -0.1278 };
    expect(distanceKm(paris, london)).toBeCloseTo(344, -1);
  });
});

describe('permissions', () => {
  it.each([
    [{ granted: true, status: 'granted', canAskAgain: true }, 'granted'],
    [{ granted: false, status: 'undetermined', canAskAgain: true }, 'undetermined'],
    [{ granted: false, status: 'denied', canAskAgain: true }, 'denied'],
    [{ granted: false, status: 'denied', canAskAgain: false }, 'blocked'],
  ])('%o → %s', async (response, state) => {
    perms.mockResolvedValue(response);
    await expect(locationPermission()).resolves.toBe(state);
  });

  it('a refused request that cannot be asked again is "blocked" (Settings only)', async () => {
    request.mockResolvedValue({ granted: false, status: 'denied', canAskAgain: false });
    await expect(requestLocationPermission()).resolves.toBe('blocked');
  });
});

describe('detectCity', () => {
  it('never prompts: without permission it is unavailable', async () => {
    perms.mockResolvedValue({ granted: false, status: 'undetermined', canAskAgain: true });
    await expect(detectCity()).resolves.toEqual({ kind: 'unavailable' });
    expect(request).not.toHaveBeenCalled();
  });

  it('prefers a recent cached fix (fast) over a fresh one', async () => {
    perms.mockResolvedValue({ granted: true });
    lastKnown.mockResolvedValue(at(48.86, 2.34));
    await expect(detectCity()).resolves.toEqual({ kind: 'city', cityId: 1 });
    expect(current).not.toHaveBeenCalled();
  });

  it('falls back to a low-accuracy current fix', async () => {
    perms.mockResolvedValue({ granted: true });
    lastKnown.mockResolvedValue(null);
    current.mockResolvedValue(at(51.5, -0.12));
    await expect(detectCity()).resolves.toEqual({ kind: 'city', cityId: 11 });
    expect(current).toHaveBeenCalledWith({ accuracy: 2 });
  });

  it('located but nowhere near a city → no-city', async () => {
    perms.mockResolvedValue({ granted: true });
    lastKnown.mockResolvedValue(at(37.33, -122.01));
    await expect(detectCity()).resolves.toEqual({ kind: 'no-city' });
  });

  it('location services error → unavailable, never throws', async () => {
    perms.mockResolvedValue({ granted: true });
    lastKnown.mockRejectedValue(new Error('Location services are disabled'));
    await expect(detectCity()).resolves.toEqual({ kind: 'unavailable' });
  });
});

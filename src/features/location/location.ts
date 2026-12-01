import * as Location from 'expo-location';

import { nearestCity } from './nearestCity';

export type PermissionState = 'granted' | 'undetermined' | 'denied' | 'blocked';

/** `blocked` = denied and the OS won't show the prompt again → only Settings can fix it. */
export async function locationPermission(): Promise<PermissionState> {
  const p = await Location.getForegroundPermissionsAsync();
  if (p.granted) return 'granted';
  if (p.status === 'undetermined') return 'undetermined';
  return p.canAskAgain ? 'denied' : 'blocked';
}

export async function requestLocationPermission(): Promise<PermissionState> {
  const p = await Location.requestForegroundPermissionsAsync();
  if (p.granted) return 'granted';
  return p.canAskAgain ? 'denied' : 'blocked';
}

export type DetectResult =
  | { kind: 'city'; cityId: number }
  | { kind: 'no-city' } // located, but no supported city nearby
  | { kind: 'unavailable' }; // no permission, services off, timeout…

/**
 * One-shot, foreground only (works in Expo Go): a recent cached fix if there is one (fast,
 * no GPS spin-up), else a low-accuracy current fix. City-level accuracy is all we need.
 * Never prompts — callers ask for permission first where appropriate.
 */
export async function detectCity(): Promise<DetectResult> {
  try {
    if ((await locationPermission()) !== 'granted') return { kind: 'unavailable' };
    const position =
      (await Location.getLastKnownPositionAsync({ maxAge: 60 * 60 * 1000 })) ??
      (await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Low }));
    const cityId = nearestCity(position.coords);
    return cityId === null ? { kind: 'no-city' } : { kind: 'city', cityId };
  } catch {
    return { kind: 'unavailable' };
  }
}

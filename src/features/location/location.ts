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
 * One-shot, foreground only (works in Expo Go): a recent (≤10 min) cached fix if there is one
 * (fast, no GPS spin-up), else a low-accuracy current fix, with a timeout. City-level accuracy
 * is all we need. Never prompts — callers ask for permission first where appropriate.
 */
export const DETECT_TIMEOUT_MS = 8000;

export async function detectCity(timeoutMs = DETECT_TIMEOUT_MS): Promise<DetectResult> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<DetectResult>((resolve) => {
    timer = setTimeout(() => resolve({ kind: 'unavailable' }), timeoutMs);
  });
  const attempt = (async (): Promise<DetectResult> => {
    try {
      if ((await locationPermission()) !== 'granted') return { kind: 'unavailable' };
      const position =
        (await Location.getLastKnownPositionAsync({ maxAge: 10 * 60 * 1000 })) ??
        (await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Low }));
      const cityId = nearestCity(position.coords);
      return cityId === null ? { kind: 'no-city' } : { kind: 'city', cityId };
    } catch {
      return { kind: 'unavailable' };
    }
  })();
  // A GPS fix can take long indoors; never leave the user waiting more than a few seconds.
  const result = await Promise.race([attempt, timeout]);
  clearTimeout(timer);
  return result;
}

/**
 * Apply a GPS city only if the user hasn't changed the city since the lookup started —
 * a slow fix must never overwrite a manual choice made in the meantime (D8).
 */
export function cityWhenStarted(state: { cityId: number | null; source: string | null }) {
  return (current: { cityId: number | null; source: string | null }) =>
    current.cityId === state.cityId && current.source === state.source;
}

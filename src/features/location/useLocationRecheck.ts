import { useEffect, useRef } from 'react';

import { useDiscoverStore } from '@/features/events/store/discoverStore';
import { usePrefsStore } from '@/features/onboarding/prefsStore';
import { usePersistHydrated } from '@/shared/lib/persistHydration';

import { cityWhenStarted, detectCity } from './location';

/**
 * D8 cold-start re-check, once per launch: if the user was ALREADY onboarded when saved data
 * loaded and "Use my location" is on, re-read the position (no prompt) and set the nearest
 * city. No fix / no city nearby → the remembered city stays. A manual city change made while
 * the lookup runs wins. Runs after the first render, never blocks.
 */
export function useLocationRecheck() {
  // Wait for BOTH: a GPS city set before the saved city loads would be overwritten by it.
  const hydrated = usePersistHydrated(usePrefsStore, useDiscoverStore);
  const decided = useRef(false);

  useEffect(() => {
    if (!hydrated || decided.current) return;
    decided.current = true; // decide once, from the state at launch (not after onboarding)
    const { onboarded, useLocation } = usePrefsStore.getState();
    if (!onboarded || !useLocation) return;

    const read = () => {
      const s = useDiscoverStore.getState();
      return { cityId: s.filters.cityId, source: s.citySource };
    };
    const unchanged = cityWhenStarted(read());
    detectCity().then((result) => {
      if (result.kind === 'city' && unchanged(read())) {
        useDiscoverStore.getState().setCity(result.cityId, 'gps');
      }
    });
  }, [hydrated]);
}

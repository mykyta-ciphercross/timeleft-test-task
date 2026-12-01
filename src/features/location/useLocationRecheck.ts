import { useEffect, useRef } from 'react';

import { useDiscoverStore } from '@/features/events/store/discoverStore';
import { usePrefsStore } from '@/features/onboarding/prefsStore';
import { usePersistHydrated } from '@/shared/lib/persistHydration';

import { detectCity } from './location';

/**
 * D8 cold-start re-check: once per launch, after preferences load, if onboarding is done and
 * "Use my location" is on, re-read the position (no prompt) and set the nearest city. If there's
 * no fix or no city nearby, the remembered city stays. Runs after the first render, never blocks.
 */
export function useLocationRecheck() {
  // Wait for BOTH: a GPS city set before the saved city loads would be overwritten by it.
  const hydrated = usePersistHydrated(usePrefsStore, useDiscoverStore);
  const onboarded = usePrefsStore((s) => s.onboarded);
  const useLocation = usePrefsStore((s) => s.useLocation);
  const done = useRef(false);

  useEffect(() => {
    if (done.current || !hydrated || !onboarded || !useLocation) return;
    done.current = true;
    detectCity().then((result) => {
      if (result.kind === 'city') useDiscoverStore.getState().setCity(result.cityId, 'gps');
    });
  }, [hydrated, onboarded, useLocation]);
}

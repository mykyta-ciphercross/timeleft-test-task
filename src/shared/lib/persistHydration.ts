import { useEffect, useState } from 'react';

/** The part of a zustand `persist` store we need to know whether it has loaded. */
export interface PersistApi {
  persist: {
    hasHydrated: () => boolean;
    onFinishHydration: (fn: () => void) => () => void;
  };
}

/**
 * True once every given persisted store has loaded from AsyncStorage (async on React Native).
 * Before that, stores hold their defaults: deciding on them would flash wrong UI ("Book" on a
 * booked event, the welcome screen for a returning user) or let a tap be overwritten by the
 * incoming saved state. The root layout keeps the splash screen up until this is true.
 */
export function usePersistHydrated(...stores: PersistApi[]): boolean {
  const allDone = () => stores.every((s) => s.persist.hasHydrated());
  const [hydrated, setHydrated] = useState(allDone);

  useEffect(() => {
    if (hydrated) return;
    const check = () => {
      if (stores.every((s) => s.persist.hasHydrated())) setHydrated(true);
    };
    const unsubscribers = stores.map((s) => s.persist.onFinishHydration(check));
    check();
    return () => unsubscribers.forEach((u) => u());
    // Stores are module singletons; the list never changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hydrated]);

  return hydrated;
}

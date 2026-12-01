import { useMemo } from 'react';
import { create } from 'zustand';
import { persist } from 'zustand/middleware';

import type { EventKey } from '@/features/events/domain/types';
import { persistStorage } from '@/shared/lib/storage';

/**
 * Local, fake bookings (D9, D15): nothing is sent to a server. Saved so "My bookings" survives
 * a restart. Keyed by the composite event key (D12) — server ids are not unique.
 */
interface BookingsState {
  /** Booked keys, most recent first. */
  keys: EventKey[];
  book: (key: EventKey) => void;
  cancel: (key: EventKey) => void;
  clear: () => void;
}

export const useBookingsStore = create<BookingsState>()(
  persist(
    (set) => ({
      keys: [],
      book: (key) => set((s) => (s.keys.includes(key) ? s : { keys: [key, ...s.keys] })),
      cancel: (key) => set((s) => ({ keys: s.keys.filter((k) => k !== key) })),
      clear: () => set({ keys: [] }),
    }),
    {
      name: 'bookings/v1',
      storage: persistStorage,
      version: 1,
      // Belt and braces: a booking made before saved data finished loading is kept (union),
      // not overwritten. The splash screen normally prevents that window entirely.
      merge: (persisted, current) => {
        const saved = (persisted as Partial<BookingsState> | undefined)?.keys ?? [];
        return { ...current, keys: [...new Set([...current.keys, ...saved])] };
      },
    },
  ),
);

/** Stable Set of booked keys for selectors (new Set only when bookings change). */
export function useBookedKeys(): ReadonlySet<EventKey> {
  const keys = useBookingsStore((s) => s.keys);
  return useMemo(() => new Set(keys), [keys]);
}

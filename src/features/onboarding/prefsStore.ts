import { create } from 'zustand';
import { persist } from 'zustand/middleware';

import { persistStorage } from '@/shared/lib/storage';

/** App preferences (D8, D17), saved across launches. */
interface PrefsState {
  onboarded: boolean;
  /** "Use my location" switch in Settings. The OS permission is separate (and only the user can revoke it). */
  useLocation: boolean;
  finishOnboarding: (useLocation: boolean) => void;
  setUseLocation: (value: boolean) => void;
  /** D17: show the welcome flow again without reinstalling. */
  replayWelcome: () => void;
}

export const usePrefsStore = create<PrefsState>()(
  persist(
    (set) => ({
      onboarded: false,
      useLocation: false,
      finishOnboarding: (useLocation) => set({ onboarded: true, useLocation }),
      setUseLocation: (useLocation) => set({ useLocation }),
      replayWelcome: () => set({ onboarded: false }),
    }),
    { name: 'prefs/v1', storage: persistStorage, version: 1 },
  ),
);

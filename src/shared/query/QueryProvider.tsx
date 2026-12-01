import {
  focusManager,
  onlineManager,
  QueryClient,
  QueryClientProvider,
} from '@tanstack/react-query';
import * as Network from 'expo-network';
import { useEffect, useState, type ReactNode } from 'react';
import { AppState, Platform, type AppStateStatus } from 'react-native';

import { isDeviceOffline, isOfflineState } from './network';

let managersReady = false;

/**
 * React Native has no window focus or online events, so TanStack Query is told about them
 * explicitly (official RN guide). Idempotent: safe under fast refresh and in tests.
 *
 * The initial state is read once: `onlineManager` assumes "online", so an app launched offline
 * would otherwise never see an offline → online transition and never refetch on reconnect.
 */
export function setupQueryManagers() {
  if (managersReady) return;
  managersReady = true;
  // Web (incl. server rendering) keeps TanStack's built-in browser online detection.
  if (Platform.OS === 'web') return;

  onlineManager.setEventListener((setOnline) => {
    isDeviceOffline().then((offline) => setOnline(!offline));
    const subscription = Network.addNetworkStateListener((state) =>
      setOnline(!isOfflineState(state)),
    );
    return () => subscription.remove();
  });
}

function onAppStateChange(status: AppStateStatus) {
  if (Platform.OS !== 'web') focusManager.setFocused(status === 'active');
}

export function createQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        // Always run the query function, even when onlineManager says offline: our fetch
        // classifies the failure itself (OfflineError), so the UI shows "You're offline"
        // instead of an endless paused spinner. Reconnect still triggers a refetch.
        networkMode: 'always',
      },
    },
  });
}

export function QueryProvider({ children }: { children: ReactNode }) {
  const [client] = useState(() => {
    setupQueryManagers();
    return createQueryClient();
  });

  useEffect(() => {
    const subscription = AppState.addEventListener('change', onAppStateChange);
    return () => subscription.remove();
  }, []);

  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}

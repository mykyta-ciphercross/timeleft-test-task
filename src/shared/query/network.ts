import * as Network from 'expo-network';

/** One definition of "offline" for fetch errors and for TanStack's onlineManager. */
export function isOfflineState(state: Network.NetworkState): boolean {
  return state.isConnected === false || state.isInternetReachable === false;
}

/** `false` when the state can't be read: unknown is treated as online. */
export async function isDeviceOffline(): Promise<boolean> {
  try {
    return isOfflineState(await Network.getNetworkStateAsync());
  } catch {
    return false;
  }
}

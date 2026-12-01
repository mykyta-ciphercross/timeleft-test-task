import { onlineManager } from '@tanstack/react-query';
import * as Network from 'expo-network';

import { setupQueryManagers } from '../QueryProvider';

jest.mock('expo-network', () => ({
  getNetworkStateAsync: jest.fn(),
  addNetworkStateListener: jest.fn(),
}));

const flush = () => new Promise<void>((resolve) => setImmediate(resolve));

it('seeds onlineManager with the real state, so an app launched offline refetches on reconnect', async () => {
  let emit: (state: Network.NetworkState) => void = () => {};
  (Network.getNetworkStateAsync as jest.Mock).mockResolvedValue({ isConnected: false });
  (Network.addNetworkStateListener as jest.Mock).mockImplementation((listener) => {
    emit = listener;
    return { remove: jest.fn() };
  });

  setupQueryManagers();
  setupQueryManagers(); // idempotent
  await flush();
  expect(onlineManager.isOnline()).toBe(false);
  expect(Network.addNetworkStateListener).toHaveBeenCalledTimes(1);

  const onReconnect = jest.fn();
  const unsubscribe = onlineManager.subscribe(onReconnect);
  emit({ isConnected: true, isInternetReachable: true });
  expect(onlineManager.isOnline()).toBe(true);
  expect(onReconnect).toHaveBeenCalledWith(true);

  emit({ isConnected: true, isInternetReachable: false }); // captive portal / no route
  expect(onlineManager.isOnline()).toBe(false);
  unsubscribe();
});

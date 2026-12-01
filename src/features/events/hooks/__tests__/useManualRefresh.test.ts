import { act, renderHook } from '@testing-library/react-native';

import { useManualRefresh } from '../useEventViews';

it('spins only while a user-started refresh runs', async () => {
  let finish!: () => void;
  const refetch = jest.fn(() => new Promise<void>((resolve) => (finish = resolve)));
  const { result } = await renderHook(() => useManualRefresh(refetch));
  expect(result.current.refreshing).toBe(false);

  let pending!: Promise<void>;
  await act(async () => {
    pending = result.current.onRefresh();
  });
  expect(result.current.refreshing).toBe(true);
  expect(refetch).toHaveBeenCalledTimes(1);

  await act(async () => {
    finish();
    await pending;
  });
  expect(result.current.refreshing).toBe(false);
});

it('stops spinning even when the refresh fails', async () => {
  const refetch = jest.fn().mockRejectedValue(new Error('boom'));
  const { result } = await renderHook(() => useManualRefresh(refetch));
  await act(async () => {
    await result.current.onRefresh().catch(() => {});
  });
  expect(result.current.refreshing).toBe(false);
});

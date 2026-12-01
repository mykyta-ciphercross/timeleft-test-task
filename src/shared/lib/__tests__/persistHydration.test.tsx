import { act, renderHook } from '@testing-library/react-native';

import { usePersistHydrated, type PersistApi } from '../persistHydration';

function fakeStore(initially: boolean) {
  let hydrated = initially;
  const listeners = new Set<() => void>();
  const store: PersistApi = {
    persist: {
      hasHydrated: () => hydrated,
      onFinishHydration: (fn) => {
        listeners.add(fn);
        return () => listeners.delete(fn);
      },
    },
  };
  const finish = () => {
    hydrated = true;
    listeners.forEach((fn) => fn());
  };
  return { store, finish };
}

it('is true only once every store has loaded', async () => {
  const a = fakeStore(false);
  const b = fakeStore(false);
  const { result } = await renderHook(() => usePersistHydrated(a.store, b.store));
  expect(result.current).toBe(false);
  await act(async () => a.finish());
  expect(result.current).toBe(false);
  await act(async () => b.finish());
  expect(result.current).toBe(true);
});

it('is true immediately when already hydrated', async () => {
  const { result } = await renderHook(() => usePersistHydrated(fakeStore(true).store));
  expect(result.current).toBe(true);
});

import { act, renderHook } from '@testing-library/react-native';
import { AppState } from 'react-native';

import { useNow } from '../useNow';

beforeEach(() => jest.useFakeTimers({ now: new Date('2026-12-01T10:00:00Z') }));
afterEach(() => jest.useRealTimers());

it('ticks on its interval', async () => {
  const { result } = await renderHook(() => useNow(60_000));
  const first = result.current.getTime();
  await act(async () => {
    jest.advanceTimersByTime(60_000);
  });
  expect(result.current.getTime()).toBe(first + 60_000);
});

it('ticks when the app comes back to the foreground', async () => {
  let listener: (s: string) => void = () => {};
  jest.spyOn(AppState, 'addEventListener').mockImplementation((_, l) => {
    listener = l as (s: string) => void;
    return { remove: jest.fn() } as never;
  });
  const { result } = await renderHook(() => useNow(60_000));
  const first = result.current.getTime();
  jest.setSystemTime(new Date('2026-12-01T13:00:00Z')); // app was in background for 3 h
  await act(async () => listener('active'));
  expect(result.current.getTime() - first).toBe(3 * 60 * 60 * 1000);
});

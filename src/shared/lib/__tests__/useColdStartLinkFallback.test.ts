import { renderHook, waitFor } from '@testing-library/react-native';
import * as Linking from 'expo-linking';
import { router, usePathname } from 'expo-router';

import { deepLinkRoute, useColdStartLinkFallback } from '../useColdStartLinkFallback';

jest.mock('expo-router', () => ({ router: { push: jest.fn() }, usePathname: jest.fn() }));
jest.mock('expo-linking', () => ({ getInitialURL: jest.fn() }));

const initialUrl = Linking.getInitialURL as jest.Mock;
const pathname = usePathname as jest.Mock;

beforeEach(() => jest.clearAllMocks());

it('navigates to the deep-link path when the router stayed on "/" (Expo Go cold start)', async () => {
  pathname.mockReturnValue('/');
  initialUrl.mockResolvedValue('exp://127.0.0.1:8081/--/event/evt_780~29~12');
  await renderHook(() => useColdStartLinkFallback());
  await waitFor(() => expect(router.push).toHaveBeenCalledWith('/event/evt_780~29~12'));
});

it('drops Expo Go internal query params', async () => {
  pathname.mockReturnValue('/');
  initialUrl.mockResolvedValue('exp://127.0.0.1:8081/--/settings?__expo_disable_fab=1');
  await renderHook(() => useColdStartLinkFallback());
  await waitFor(() => expect(router.push).toHaveBeenCalledWith('/settings'));
});

it('does nothing when the router already handled the link', async () => {
  pathname.mockReturnValue('/event/evt_1~1~1');
  initialUrl.mockResolvedValue('timelefttesttask://event/evt_1~1~1');
  await renderHook(() => useColdStartLinkFallback());
  await new Promise((r) => setTimeout(r, 0));
  expect(router.push).not.toHaveBeenCalled();
});

it('does not double-navigate when the router lands on the link after mount', async () => {
  let resolveUrl!: (url: string) => void;
  initialUrl.mockReturnValue(new Promise<string>((r) => (resolveUrl = r)));
  pathname.mockReturnValue('/');
  const { rerender } = await renderHook(() => useColdStartLinkFallback());
  pathname.mockReturnValue('/event/evt_1~1~1'); // router navigated by itself
  await rerender({});
  resolveUrl('exp://127.0.0.1:8081/--/event/evt_1~1~1');
  await new Promise((r) => setTimeout(r, 0));
  expect(router.push).not.toHaveBeenCalled();
});

it('does nothing for a plain launch', async () => {
  pathname.mockReturnValue('/');
  initialUrl.mockResolvedValue('exp://127.0.0.1:8081');
  await renderHook(() => useColdStartLinkFallback());
  await new Promise((r) => setTimeout(r, 0));
  expect(router.push).not.toHaveBeenCalled();
});

describe('deepLinkRoute', () => {
  it.each([
    ['exp://127.0.0.1:8081/--/event/evt_1~1~1', '/event/evt_1~1~1'],
    ['exp://192.168.1.5:8081/--/event/evt_1?__expo_disable_fab=1', '/event/evt_1'],
    ['exp://127.0.0.1:8081/--/event/evt_1?ref=share', '/event/evt_1?ref=share'],
    ['timelefttesttask://event/evt_1~1~1', '/event/evt_1~1~1'],
    ['exp://127.0.0.1:8081', null],
    ['exp://127.0.0.1:8081/--/', null],
    ['timelefttesttask://', null],
    ['timelefttesttask://event/evt_1#section', '/event/evt_1'],
    [null, null],
  ])('%p → %p', (url, route) => {
    expect(deepLinkRoute(url)).toBe(route);
  });
});

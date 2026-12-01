import { fireEvent, renderHook, screen, waitFor } from '@testing-library/react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Alert } from 'react-native';

import { fetchEvents } from '@/features/events/api/fetchEvents';
import { useDiscoverStore } from '@/features/events/store/discoverStore';
import {
  detectCity,
  locationPermission,
  requestLocationPermission,
} from '@/features/location/location';
import { useLocationRecheck } from '@/features/location/useLocationRecheck';
import { SettingsScreen } from '@/features/settings/SettingsScreen';
import { makeEvents } from '@/test/fixtures/events';
import { renderWithQuery } from '@/test/render';

import { usePrefsStore } from '../prefsStore';
import { CityStepScreen, DEFAULT_CITY_ID } from '../screens/CityStepScreen';
import { LocationStepScreen } from '../screens/LocationStepScreen';

jest.mock('@/features/events/api/fetchEvents', () => ({ fetchEvents: jest.fn() }));
jest.mock('@/features/location/location', () => ({
  detectCity: jest.fn(),
  locationPermission: jest.fn(),
  requestLocationPermission: jest.fn(),
  cityWhenStarted: jest.requireActual('@/features/location/location').cityWhenStarted,
}));
jest.mock('expo-router', () => ({
  router: { push: jest.fn(), replace: jest.fn(), back: jest.fn(), canGoBack: () => true },
  useLocalSearchParams: jest.fn(() => ({})),
}));

const detect = detectCity as jest.Mock;
const permission = locationPermission as jest.Mock;
const request = requestLocationPermission as jest.Mock;

beforeEach(() => {
  jest.clearAllMocks();
  (fetchEvents as jest.Mock).mockResolvedValue(makeEvents([{ id: 'a' }]));
  (useLocalSearchParams as jest.Mock).mockReturnValue({});
  useDiscoverStore.getState().reset();
  usePrefsStore.setState({ onboarded: false, useLocation: false });
});

describe('Location step (D8)', () => {
  it('granted + nearby city → GPS city, location on, onboarding done', async () => {
    request.mockResolvedValue('granted');
    detect.mockResolvedValue({ kind: 'city', cityId: 4 });
    await renderWithQuery(<LocationStepScreen />);
    await fireEvent.press(screen.getByTestId('use-location'));

    await waitFor(() => expect(router.replace).toHaveBeenCalledWith('/'));
    expect(useDiscoverStore.getState()).toMatchObject({
      filters: expect.objectContaining({ cityId: 4 }),
      citySource: 'gps',
    });
    expect(usePrefsStore.getState()).toMatchObject({ onboarded: true, useLocation: true });
  });

  it('denied → city step (the alternative to consent)', async () => {
    request.mockResolvedValue('denied');
    await renderWithQuery(<LocationStepScreen />);
    await fireEvent.press(screen.getByTestId('use-location'));
    await waitFor(() =>
      expect(router.push).toHaveBeenCalledWith({
        pathname: '/onboarding/city',
        params: { reason: 'denied' },
      }),
    );
    expect(detect).not.toHaveBeenCalled();
  });

  it('granted but nowhere near a city (simulator default) → city step, location kept on', async () => {
    request.mockResolvedValue('granted');
    detect.mockResolvedValue({ kind: 'no-city' });
    await renderWithQuery(<LocationStepScreen />);
    await fireEvent.press(screen.getByTestId('use-location'));
    await waitFor(() =>
      expect(router.push).toHaveBeenCalledWith({
        pathname: '/onboarding/city',
        params: { reason: 'far' },
      }),
    );
    expect(usePrefsStore.getState().useLocation).toBe(true);
  });

  it('granted but no fix (services off / timeout) → honest message, location not turned on', async () => {
    request.mockResolvedValue('granted');
    detect.mockResolvedValue({ kind: 'unavailable' });
    await renderWithQuery(<LocationStepScreen />);
    await fireEvent.press(screen.getByTestId('use-location'));
    await waitFor(() =>
      expect(router.push).toHaveBeenCalledWith({
        pathname: '/onboarding/city',
        params: { reason: 'unavailable' },
      }),
    );
    expect(usePrefsStore.getState().useLocation).toBe(false);
  });

  it('"Choose a city" skips the permission prompt entirely', async () => {
    await renderWithQuery(<LocationStepScreen />);
    await fireEvent.press(screen.getByTestId('choose-city'));
    expect(request).not.toHaveBeenCalled();
    expect(router.push).toHaveBeenCalledWith('/onboarding/city');
  });
});

describe('City step (D8)', () => {
  it('replaying the welcome keeps the city chosen earlier', async () => {
    useDiscoverStore.getState().setCity(11, 'manual');
    await renderWithQuery(<CityStepScreen />);
    expect(screen.getByTestId('onboarding-city-11')).toBeSelected();
    await fireEvent.press(screen.getByTestId('city-continue'));
    expect(useDiscoverStore.getState().citySource).toBe('manual');
  });

  it('Paris is preselected; Continue saves it as the default and finishes', async () => {
    await renderWithQuery(<CityStepScreen />);
    expect(screen.getByTestId(`onboarding-city-${DEFAULT_CITY_ID}`)).toBeSelected();
    await fireEvent.press(screen.getByTestId('city-continue'));
    expect(useDiscoverStore.getState()).toMatchObject({
      filters: expect.objectContaining({ cityId: 1 }),
      citySource: 'default',
    });
    expect(usePrefsStore.getState()).toMatchObject({ onboarded: true, useLocation: false });
    expect(router.replace).toHaveBeenCalledWith('/');
  });

  it('another city is a manual choice; the "denied" reason is explained', async () => {
    (useLocalSearchParams as jest.Mock).mockReturnValue({ reason: 'denied' });
    await renderWithQuery(<CityStepScreen />);
    expect(screen.getByText(/pick a city instead/)).toBeTruthy();
    await fireEvent.press(screen.getByTestId('onboarding-city-11'));
    await fireEvent.press(screen.getByTestId('city-continue'));
    expect(useDiscoverStore.getState()).toMatchObject({
      filters: expect.objectContaining({ cityId: 11 }),
      citySource: 'manual',
    });
  });
});

describe('cold-start re-check (D8)', () => {
  it('updates the city from GPS when onboarded and location is on', async () => {
    usePrefsStore.setState({ onboarded: true, useLocation: true });
    useDiscoverStore.getState().setCity(1, 'gps');
    detect.mockResolvedValue({ kind: 'city', cityId: 4 });
    await renderHook(() => useLocationRecheck());
    await waitFor(() => expect(useDiscoverStore.getState().filters.cityId).toBe(4));
  });

  it('keeps the remembered city when there is no fix', async () => {
    usePrefsStore.setState({ onboarded: true, useLocation: true });
    useDiscoverStore.getState().setCity(1, 'gps');
    detect.mockResolvedValue({ kind: 'unavailable' });
    await renderHook(() => useLocationRecheck());
    await waitFor(() => expect(detect).toHaveBeenCalled());
    expect(useDiscoverStore.getState().filters.cityId).toBe(1);
  });

  it('a manual city change made while the lookup runs wins over the late GPS result', async () => {
    usePrefsStore.setState({ onboarded: true, useLocation: true });
    useDiscoverStore.getState().setCity(1, 'gps');
    let resolve!: (r: { kind: 'city'; cityId: number }) => void;
    detect.mockReturnValue(new Promise((r) => (resolve = r)));
    await renderHook(() => useLocationRecheck());
    await waitFor(() => expect(detect).toHaveBeenCalled());
    useDiscoverStore.getState().setCity(11, 'manual'); // user picks London meanwhile
    resolve({ kind: 'city', cityId: 4 });
    await new Promise((r) => setTimeout(r, 0));
    expect(useDiscoverStore.getState().filters.cityId).toBe(11);
  });

  it('does not run right after a first-time onboarding (only for returning users)', async () => {
    usePrefsStore.setState({ onboarded: false, useLocation: false });
    const { rerender } = await renderHook(() => useLocationRecheck());
    usePrefsStore.setState({ onboarded: true, useLocation: true });
    await rerender({});
    expect(detect).not.toHaveBeenCalled();
  });

  it('does nothing when location is off', async () => {
    usePrefsStore.setState({ onboarded: true, useLocation: false });
    await renderHook(() => useLocationRecheck());
    expect(detect).not.toHaveBeenCalled();
  });
});

describe('Settings (§5.6)', () => {
  it('turning location on asks for permission and applies the nearest city', async () => {
    usePrefsStore.setState({ onboarded: true, useLocation: false });
    permission.mockResolvedValue('undetermined');
    request.mockResolvedValue('granted');
    detect.mockResolvedValue({ kind: 'city', cityId: 11 });
    await renderWithQuery(<SettingsScreen />);
    await fireEvent(screen.getByTestId('location-switch'), 'valueChange', true);
    await waitFor(() => expect(useDiscoverStore.getState().filters.cityId).toBe(11));
    expect(usePrefsStore.getState().useLocation).toBe(true);
  });

  it('when blocked, offers to open the phone settings (iOS will not ask twice)', async () => {
    permission.mockResolvedValue('blocked');
    const alert = jest.spyOn(Alert, 'alert');
    await renderWithQuery(<SettingsScreen />);
    await waitFor(() => expect(permission).toHaveBeenCalled());
    await fireEvent(screen.getByTestId('location-switch'), 'valueChange', true);
    expect(alert).toHaveBeenCalledWith(
      'Location is off for Timeleft',
      expect.any(String),
      expect.arrayContaining([expect.objectContaining({ text: 'Open Settings' })]),
    );
    expect(request).not.toHaveBeenCalled();
  });

  it('shows the saved switch state immediately, before the permission check returns', async () => {
    usePrefsStore.setState({ onboarded: true, useLocation: true });
    permission.mockReturnValue(new Promise(() => {})); // never resolves
    await renderWithQuery(<SettingsScreen />);
    expect(screen.getByTestId('location-switch')).toHaveProp('value', true);
  });

  it('turning location off stops using it', async () => {
    usePrefsStore.setState({ onboarded: true, useLocation: true });
    permission.mockResolvedValue('granted');
    await renderWithQuery(<SettingsScreen />);
    await waitFor(() => expect(screen.getByTestId('location-switch')).toHaveProp('value', true));
    await fireEvent(screen.getByTestId('location-switch'), 'valueChange', false);
    expect(usePrefsStore.getState().useLocation).toBe(false);
  });

  it('Replay welcome resets onboarding (D17)', async () => {
    usePrefsStore.setState({ onboarded: true });
    permission.mockResolvedValue('granted');
    await renderWithQuery(<SettingsScreen />);
    await fireEvent.press(screen.getByTestId('replay-welcome'));
    expect(usePrefsStore.getState().onboarded).toBe(false); // the tabs gate does the redirect
  });

  it('shows where the city came from', async () => {
    useDiscoverStore.getState().setCity(1, 'gps');
    permission.mockResolvedValue('granted');
    await renderWithQuery(<SettingsScreen />);
    expect(await screen.findByText('Paris · from your location')).toBeTruthy();
  });
});

describe('Settings city row (user test feedback)', () => {
  it('hides the City picker while "Use my location" is on, and names the city in the caption', async () => {
    usePrefsStore.setState({ onboarded: true, useLocation: true });
    useDiscoverStore.getState().setCity(1, 'gps');
    permission.mockResolvedValue('granted');
    await renderWithQuery(<SettingsScreen />);
    await waitFor(() => expect(permission).toHaveBeenCalled());
    expect(screen.queryByTestId('settings-city')).toBeNull();
    expect(screen.getByTestId('location-caption')).toHaveTextContent(/Your city: Paris/);
  });

  it('shows the City picker again once location is turned off', async () => {
    usePrefsStore.setState({ onboarded: true, useLocation: true });
    permission.mockResolvedValue('granted');
    await renderWithQuery(<SettingsScreen />);
    await waitFor(() => expect(screen.getByTestId('location-switch')).toHaveProp('value', true));
    await fireEvent(screen.getByTestId('location-switch'), 'valueChange', false);
    expect(screen.getByTestId('settings-city')).toBeTruthy();
  });

  it('keeps the City picker when location is on but no Timeleft city is nearby', async () => {
    usePrefsStore.setState({ onboarded: true, useLocation: false });
    useDiscoverStore.getState().setCity(4, 'manual');
    permission.mockResolvedValue('granted');
    detect.mockResolvedValue({ kind: 'no-city' });
    jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    await renderWithQuery(<SettingsScreen />);
    await waitFor(() => expect(permission).toHaveBeenCalled());
    await fireEvent(screen.getByTestId('location-switch'), 'valueChange', true);
    await waitFor(() => expect(detect).toHaveBeenCalled());
    expect(usePrefsStore.getState().useLocation).toBe(true); // re-checked on the next launch
    expect(screen.getByTestId('settings-city')).toBeTruthy(); // "You can pick one below"
  });

  it('turns the switch back off when no location fix comes back', async () => {
    usePrefsStore.setState({ onboarded: true, useLocation: false });
    permission.mockResolvedValue('granted');
    detect.mockResolvedValue({ kind: 'unavailable' });
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    await renderWithQuery(<SettingsScreen />);
    await waitFor(() => expect(permission).toHaveBeenCalled());
    await fireEvent(screen.getByTestId('location-switch'), 'valueChange', true);
    await waitFor(() =>
      expect(alert).toHaveBeenCalledWith("Couldn't get your location", expect.any(String)),
    );
    expect(usePrefsStore.getState().useLocation).toBe(false);
    expect(screen.getByTestId('location-switch')).toHaveProp('value', false);
    expect(screen.getByTestId('settings-city')).toBeTruthy();
  });

  it('keeps the City picker when location is on but the permission was revoked', async () => {
    usePrefsStore.setState({ onboarded: true, useLocation: true });
    permission.mockResolvedValue('denied');
    await renderWithQuery(<SettingsScreen />);
    expect(await screen.findByTestId('settings-city')).toBeTruthy();
  });
});

describe('discover store persistence', () => {
  it('saves only the city and its source', () => {
    useDiscoverStore.getState().setSearch('run');
    useDiscoverStore.getState().setCity(4, 'gps');
    const options = useDiscoverStore.persist.getOptions();
    expect(options.partialize!(useDiscoverStore.getState())).toEqual({
      filters: { cityId: 4, zoneIds: [], types: [], when: 'any', onlyAvailable: false },
      citySource: 'gps',
    });
  });
});

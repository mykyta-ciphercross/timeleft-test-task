import { QueryClientProvider } from '@tanstack/react-query';
import { renderRouter, screen } from 'expo-router/testing-library';
import type { ReactNode } from 'react';

import TabLayout from '@/app/(tabs)/_layout';
import BookingsScreen from '@/app/(tabs)/bookings';
import DiscoverScreen from '@/app/(tabs)/index';
import SettingsScreen from '@/app/(tabs)/settings';
import NotFoundScreen from '@/app/+not-found';
import OnboardingLayout from '@/app/onboarding/_layout';
import WelcomeScreen from '@/app/onboarding/welcome';
import EventDetailsScreen from '@/app/event/[key]';
import { fetchEvents } from '@/features/events/api/fetchEvents';
import { usePrefsStore } from '@/features/onboarding/prefsStore';
import { createTestQueryClient } from '@/test/render';

jest.mock('@/features/events/api/fetchEvents', () => ({ fetchEvents: jest.fn() }));

const routes = {
  '(tabs)/_layout': TabLayout,
  '(tabs)/index': DiscoverScreen,
  '(tabs)/bookings': BookingsScreen,
  '(tabs)/settings': SettingsScreen,
  'event/[key]': EventDetailsScreen,
  '+not-found': NotFoundScreen,
  'onboarding/_layout': OnboardingLayout,
  'onboarding/welcome': WelcomeScreen,
};

const render = (initialUrl: string) => {
  const client = createTestQueryClient();
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  return renderRouter(routes, { initialUrl, wrapper });
};

beforeEach(() => {
  (fetchEvents as jest.Mock).mockResolvedValue([]);
  usePrefsStore.setState({ onboarded: true });
});

describe('routing', () => {
  it('opens Discover at /', async () => {
    await render('/');
    expect(screen).toHavePathname('/');
    expect(screen.getByText('Meet people')).toBeTruthy();
  });

  it('exposes the three tabs', async () => {
    await render('/');
    for (const name of ['Discover', 'My bookings', 'Settings']) {
      expect(screen.getAllByText(name).length).toBeGreaterThan(0);
    }
  });

  it('resolves the event deep link path', async () => {
    await render('/event/evt_219~28~11');
    expect(screen).toHavePathnameWithParams('/event/evt_219~28~11');
  });

  it('a first launch is redirected to the welcome screen (D8)', async () => {
    usePrefsStore.setState({ onboarded: false });
    await render('/');
    expect(screen).toHavePathname('/onboarding/welcome');
  });

  it('does not redirect before saved prefs have loaded (returning users never see welcome)', async () => {
    usePrefsStore.setState({ onboarded: false });
    const spy = jest.spyOn(usePrefsStore.persist, 'hasHydrated').mockReturnValue(false);
    try {
      await render('/');
      expect(screen).not.toHavePathname('/onboarding/welcome');
    } finally {
      spy.mockRestore();
    }
  });

  it('deep links to an event skip onboarding', async () => {
    usePrefsStore.setState({ onboarded: false });
    await render('/event/evt_1~1~1');
    expect(screen).toHavePathnameWithParams('/event/evt_1~1~1');
  });

  it('shows the not-found screen for an unknown deep link path', async () => {
    await render('/no/such/page');
    expect(screen.getByText("Oops, this page doesn't exist")).toBeTruthy();
  });
});

import { renderRouter, screen } from 'expo-router/testing-library';

import TabLayout from '@/app/(tabs)/_layout';
import BookingsScreen from '@/app/(tabs)/bookings';
import DiscoverScreen from '@/app/(tabs)/index';
import SettingsScreen from '@/app/(tabs)/settings';
import NotFoundScreen from '@/app/+not-found';

const routes = {
  '(tabs)/_layout': TabLayout,
  '(tabs)/index': DiscoverScreen,
  '(tabs)/bookings': BookingsScreen,
  '(tabs)/settings': SettingsScreen,
  '+not-found': NotFoundScreen,
};

describe('routing', () => {
  it('opens Discover at /', async () => {
    await renderRouter(routes, { initialUrl: '/' });
    expect(screen).toHavePathname('/');
    expect(screen.getByText('Meet people in')).toBeTruthy();
  });

  it('exposes the three tabs', async () => {
    await renderRouter(routes, { initialUrl: '/' });
    for (const name of ['Discover', 'My bookings', 'Settings']) {
      expect(screen.getAllByText(name).length).toBeGreaterThan(0);
    }
  });

  it('shows the not-found screen for an unknown deep link path', async () => {
    await renderRouter(routes, { initialUrl: '/no/such/page' });
    expect(screen.getByText("Oops, this page doesn't exist")).toBeTruthy();
  });
});

import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { router } from 'expo-router';

import { makeEvents } from '@/test/fixtures/events';
import { renderWithQuery } from '@/test/render';

import { fetchEvents } from '../../api/fetchEvents';
import { NO_FILTERS } from '../../selectors/filters';
import { useDiscoverStore } from '../../store/discoverStore';
import { CityPickerSheet } from '../CityPickerSheet';
import { FilterSheet } from '../FilterSheet';
import { SortSheet } from '../SortSheet';

jest.mock('../../api/fetchEvents', () => ({ fetchEvents: jest.fn() }));
const mockNow = new Date('2026-12-02T09:00:00Z');
jest.mock('@/shared/lib/useNow', () => ({ useNow: () => mockNow }));
jest.mock('expo-router', () => ({
  router: { back: jest.fn(), replace: jest.fn(), canGoBack: () => true },
}));

const london = {
  id: 28,
  name: 'Brixton',
  city: { id: 11, name: 'London', country: { id: 7, name: 'United Kingdom' } },
};
const events = makeEvents([
  { id: 'a', type: 'dinner', date: '2026-12-03T19:00:00Z' },
  { id: 'b', type: 'run', date: '2026-12-04T08:00:00Z' },
  { id: 'c', type: 'drink', date: '2026-12-05T19:00:00Z', zone: london },
]);

beforeEach(() => {
  jest.clearAllMocks();
  (fetchEvents as jest.Mock).mockResolvedValue(events);
  useDiscoverStore.getState().reset();
});

describe('FilterSheet (draft → apply)', () => {
  const open = async () => {
    await renderWithQuery(<FilterSheet />);
    await screen.findByRole('button', { name: 'London, 1' });
  };

  it('shows a live result count for the draft and applies only on Apply', async () => {
    await open();
    expect(screen.getByTestId('filters-apply')).toHaveTextContent('Show 3 upcoming events');

    await fireEvent.press(screen.getByRole('button', { name: 'Run, 1' }));
    expect(screen.getByTestId('filters-apply')).toHaveTextContent('Show 1 upcoming event');
    expect(useDiscoverStore.getState().filters).toEqual(NO_FILTERS); // not applied yet

    await fireEvent.press(screen.getByTestId('filters-apply'));
    expect(useDiscoverStore.getState().filters.types).toEqual(['run']);
    expect(router.back).toHaveBeenCalled();
  });

  it('Cancel discards the draft', async () => {
    await open();
    await fireEvent.press(screen.getByRole('button', { name: 'Run, 1' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Cancel' }));
    expect(useDiscoverStore.getState().filters).toEqual(NO_FILTERS);
    expect(router.back).toHaveBeenCalled();
  });

  it('Clear resets the draft (enabled only when something is set)', async () => {
    await open();
    expect(screen.getByRole('button', { name: 'Clear' })).toBeDisabled();
    await fireEvent.press(screen.getByRole('button', { name: 'Run, 1' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Clear' }));
    expect(screen.getByTestId('filters-apply')).toHaveTextContent('Show 3 upcoming events');
  });

  it('Clear keeps the city (it lives in the headline) and resets the rest', async () => {
    useDiscoverStore.getState().setFilters({ ...NO_FILTERS, cityId: 11, types: ['drink'] });
    await open();
    await fireEvent.press(screen.getByRole('button', { name: 'Clear' }));
    await fireEvent.press(screen.getByTestId('filters-apply'));
    expect(useDiscoverStore.getState().filters).toEqual({ ...NO_FILTERS, cityId: 11 });
  });

  it('says "events" without "upcoming" when every status is shown', async () => {
    useDiscoverStore.getState().toggleAllStatuses();
    await open();
    expect(screen.getByTestId('filters-apply')).toHaveTextContent('Show 3 events');
  });

  it('areas appear for the chosen city', async () => {
    await open();
    expect(screen.getByText('Pick a city to choose areas.')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'London, 1' }));
    expect(screen.getByRole('button', { name: 'Brixton, 1' })).toBeTruthy();
  });
});

describe('CityPickerSheet', () => {
  it('sets the city and closes', async () => {
    await renderWithQuery(<CityPickerSheet />);
    await fireEvent.press(await screen.findByTestId('city-11'));
    expect(useDiscoverStore.getState().filters.cityId).toBe(11);
    expect(router.back).toHaveBeenCalled();
  });

  it('marks the current choice', async () => {
    useDiscoverStore.getState().setCity(11);
    await renderWithQuery(<CityPickerSheet />);
    await waitFor(() => expect(screen.getByTestId('city-11')).toBeSelected());
    expect(screen.getByTestId('city-all')).not.toBeSelected();
  });
});

describe('SortSheet', () => {
  it('applies the choice and closes', async () => {
    await renderWithQuery(<SortSheet />);
    expect(screen.getByTestId('sort-soonest')).toBeSelected();
    await fireEvent.press(screen.getByTestId('sort-popular'));
    expect(useDiscoverStore.getState().sort).toBe('popular');
    expect(router.back).toHaveBeenCalled();
  });
});

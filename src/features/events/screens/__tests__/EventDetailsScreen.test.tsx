import { fireEvent, screen } from '@testing-library/react-native';
import { router, useLocalSearchParams } from 'expo-router';

import { makeEvents } from '@/test/fixtures/events';
import { renderWithQuery } from '@/test/render';

import { ApiGoneError } from '../../api/errors';
import { fetchEvents } from '../../api/fetchEvents';
import { EventDetailsScreen, safeDecode } from '../EventDetailsScreen';

jest.mock('../../api/fetchEvents', () => ({ fetchEvents: jest.fn() }));
const mockNow = new Date('2026-12-01T10:00:00Z');
jest.mock('@/shared/lib/useNow', () => ({ useNow: () => mockNow }));
jest.mock('expo-router', () => ({
  router: { replace: jest.fn(), back: jest.fn(), canGoBack: () => true },
  useLocalSearchParams: jest.fn(),
  Stack: { Screen: () => null },
}));

const fetchMock = fetchEvents as jest.Mock;
const setParam = (key: string) => (useLocalSearchParams as jest.Mock).mockReturnValue({ key });

const london = {
  id: 28,
  name: 'Brixton',
  city: { id: 11, name: 'London', country: { id: 7, name: 'United Kingdom' } },
};
const events = makeEvents([
  { id: 'evt_219', date: '2026-12-05T19:30:00Z', booked: 2, capacity: 8 },
  { id: 'evt_219', type: 'drink', zone: london, date: '2026-12-06T19:00:00Z' },
  { id: 'off', status: 'cancelled' },
]);

beforeEach(() => {
  jest.clearAllMocks();
  fetchMock.mockResolvedValue(events);
});

it('shows a skeleton — never "not found" — while the list loads', async () => {
  fetchMock.mockReturnValue(new Promise(() => {}));
  setParam('evt_219~3~1');
  await renderWithQuery(<EventDetailsScreen />);
  expect(screen.getByTestId('details-loading')).toBeTruthy();
  expect(screen.queryByTestId('event-not-found')).toBeNull();
});

it('renders the event for its composite key (the London evt_219, not Paris)', async () => {
  setParam('evt_219~28~11');
  await renderWithQuery(<EventDetailsScreen />);
  expect(await screen.findByText('Drinks in Brixton, London')).toBeTruthy();
  expect(screen.getByText('London, United Kingdom')).toBeTruthy();
});

it('shows availability with booked / capacity', async () => {
  setParam('evt_219~1~1');
  await renderWithQuery(<EventDetailsScreen />);
  expect(await screen.findByText('6 spots left')).toBeTruthy();
  expect(screen.getByText('2 / 8 booked')).toBeTruthy();
});

it('accepts an old-style plain id (first match)', async () => {
  setParam('evt_219');
  await renderWithQuery(<EventDetailsScreen />);
  expect(await screen.findByText('Dinner in 11th, Paris')).toBeTruthy();
});

it('says a cancelled event was cancelled', async () => {
  setParam('off~1~1');
  await renderWithQuery(<EventDetailsScreen />);
  expect(await screen.findByTestId('details-availability')).toHaveTextContent(
    /This event was cancelled/,
  );
});

it('unknown id → "isn\'t available" with a way back to Discover (D5)', async () => {
  setParam('evt_99999');
  await renderWithQuery(<EventDetailsScreen />);
  expect(await screen.findByTestId('event-not-found')).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: 'Discover events' }));
  expect(router.replace).toHaveBeenCalledWith('/');
});

it('list failed to load → the error state, not "not found"', async () => {
  fetchMock.mockRejectedValue(new ApiGoneError('HTTP 404', 404));
  setParam('evt_219~1~1');
  await renderWithQuery(<EventDetailsScreen />);
  expect(await screen.findByText('Seems like the API was taken down')).toBeTruthy();
  expect(screen.queryByTestId('event-not-found')).toBeNull();
});

it('a stray "%" in the link shows "not available" instead of crashing', async () => {
  setParam('100%');
  await renderWithQuery(<EventDetailsScreen />);
  expect(await screen.findByTestId('event-not-found')).toBeTruthy();
});

it('safeDecode tolerates malformed input', () => {
  expect(safeDecode('evt_1~1~1')).toBe('evt_1~1~1');
  expect(safeDecode('evt%201')).toBe('evt 1');
  expect(safeDecode('100%')).toBe('100%');
});

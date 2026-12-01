import { fireEvent, screen, waitFor } from '@testing-library/react-native';

import { makeEvents } from '@/test/fixtures/events';
import { renderWithQuery } from '@/test/render';

import { fetchEvents } from '../../api/fetchEvents';
import { ApiGoneError, OfflineError, SchemaError } from '../../api/errors';
import { useDiscoverStore } from '../../store/discoverStore';
import { DiscoverScreen } from '../DiscoverScreen';

jest.mock('../../api/fetchEvents', () => ({ fetchEvents: jest.fn() }));
// One stable instance, like the real hook between ticks — so memoisation is exercised.
const mockNow = new Date('2026-12-01T10:00:00Z');
jest.mock('@/shared/lib/useNow', () => ({ useNow: () => mockNow }));

const fetchMock = fetchEvents as jest.Mock;

const events = makeEvents([
  { id: 'later', type: 'run', date: '2026-12-09T08:00:00Z' },
  { id: 'soon', type: 'dinner', date: '2026-12-02T19:00:00Z' },
  { id: 'old', date: '2026-11-01T19:00:00Z' },
  { id: 'tba', date: null },
  { id: 'off', status: 'cancelled', date: '2026-12-03T19:00:00Z' },
]);

beforeEach(() => {
  fetchMock.mockReset();
  useDiscoverStore.getState().reset();
});

const cardIds = () =>
  screen
    .getAllByTestId(/^event-card-/)
    .map((el) => String(el.props.testID).replace('event-card-', '').split('~')[0]);

it('lists upcoming events soonest first, incomplete last; hides past and cancelled (D4)', async () => {
  fetchMock.mockResolvedValue(events);
  await renderWithQuery(<DiscoverScreen />);
  await screen.findByTestId('status-summary');
  expect(cardIds()).toEqual(['soon', 'later', 'tba']);
});

it('shows the card content and one accessible label per card', async () => {
  fetchMock.mockResolvedValue(events);
  await renderWithQuery(<DiscoverScreen />);
  const card = await screen.findByTestId('event-card-soon~1~1');
  expect(card.props.accessibilityLabel).toMatch(/^Dinner in 11th, Paris, Tomorrow at /);
  expect(screen.getByText('Details TBA')).toBeTruthy();
});

it('shows an empty state when nothing is upcoming', async () => {
  fetchMock.mockResolvedValue([]);
  await renderWithQuery(<DiscoverScreen />);
  expect(await screen.findByTestId('events-empty')).toBeTruthy();
});

it.each([
  [new ApiGoneError('HTTP 404', 404), 'Seems like the API was taken down'],
  [new SchemaError('format'), 'The API changed its JSON format'],
  [new OfflineError(), "You're offline"],
])('full-screen state for %p without cached data', async (error, title) => {
  fetchMock.mockRejectedValue(error);
  await renderWithQuery(<DiscoverScreen />);
  expect(await screen.findByText(title)).toBeTruthy();
});

it('the easter egg screen appears after automatic retries, and Try again recovers', async () => {
  const gone = new ApiGoneError('HTTP 500', 500);
  // first attempt + 2 automatic retries fail, the manual retry succeeds
  fetchMock
    .mockRejectedValueOnce(gone)
    .mockRejectedValueOnce(gone)
    .mockRejectedValueOnce(gone)
    .mockResolvedValue(events);
  await renderWithQuery(<DiscoverScreen />);
  await fireEvent.press(await screen.findByRole('button', { name: 'Try again' }));
  await waitFor(() => expect(cardIds()).toEqual(['soon', 'later', 'tba']));
  expect(fetchMock).toHaveBeenCalledTimes(4);
});

it('keeps cached events and shows a banner when a refresh fails (§5.8)', async () => {
  fetchMock.mockResolvedValueOnce(events);
  const { client } = await renderWithQuery(<DiscoverScreen />);
  await screen.findByTestId('status-summary');

  fetchMock.mockRejectedValue(new ApiGoneError('HTTP 503', 503));
  await client.refetchQueries({ queryKey: ['events'] }).catch(() => {});

  expect(await screen.findByText("Couldn't refresh. Showing the last loaded events.")).toBeTruthy();
  expect(cardIds()).toEqual(['soon', 'later', 'tba']);

  // Retry from the banner refetches; on success the banner goes away
  fetchMock.mockResolvedValue(events);
  const calls = fetchMock.mock.calls.length;
  await fireEvent.press(screen.getByRole('button', { name: 'Retry' }));
  await waitFor(() =>
    expect(screen.queryByText("Couldn't refresh. Showing the last loaded events.")).toBeNull(),
  );
  expect(fetchMock.mock.calls.length).toBeGreaterThan(calls);
});

describe('search, status summary and sort (M4)', () => {
  const load = async () => {
    fetchMock.mockResolvedValue(events);
    await renderWithQuery(<DiscoverScreen />);
    await screen.findByTestId('status-summary');
  };

  it('shows faceted counts: All and every non-empty bucket', async () => {
    await load();
    expect(screen.getByRole('button', { name: 'All events, 5' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Upcoming, 3' })).toBeSelected();
    expect(screen.getByRole('button', { name: 'Past, 1' })).not.toBeSelected();
    expect(screen.getByRole('button', { name: 'Cancelled, 1' })).toBeTruthy();
    expect(screen.queryByTestId('status-chip-live')).toBeNull(); // zero → hidden
  });

  it('a status chip adds that status to the list', async () => {
    await load();
    await fireEvent.press(screen.getByTestId('status-chip-past'));
    // FlashList recycles views, so tree order ≠ visual order after an update: compare as a set.
    expect([...cardIds()].sort()).toEqual(['later', 'old', 'soon', 'tba']);
  });

  it('"Show past events" in the footer reveals past events', async () => {
    await load();
    await fireEvent.press(screen.getByRole('button', { name: 'Show past events (1)' }));
    expect(cardIds()).toContain('old');
  });

  it('search narrows the list and the counts together', async () => {
    await load();
    await fireEvent.changeText(screen.getByTestId('search-input'), 'runn');
    await waitFor(() => expect(cardIds()).toEqual(['later']));
    expect(screen.getByRole('button', { name: 'All events, 1' })).toBeTruthy();
  });

  it('no results → message with the query and a Clear action', async () => {
    await load();
    await fireEvent.changeText(screen.getByTestId('search-input'), 'tokyo');
    expect(await screen.findByText('No results for “tokyo”')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Clear search' }));
    await waitFor(() => expect(cardIds()).toEqual(['soon', 'later', 'tba']));
  });

  it('a search whose hits are all past says so instead of "No results" (review of M4)', async () => {
    fetchMock.mockResolvedValue(
      makeEvents([
        { id: 'up', date: '2026-12-05T19:00:00Z' },
        {
          id: 'gone',
          date: '2026-11-01T19:00:00Z',
          zone: { id: 9, name: 'Harlem', city: { id: 5, name: 'New York' } },
        },
      ]),
    );
    await renderWithQuery(<DiscoverScreen />);
    await screen.findByTestId('status-summary');
    await fireEvent.changeText(screen.getByTestId('search-input'), 'harlem');
    expect(await screen.findByTestId('events-empty-status')).toBeTruthy();
    expect(screen.getByText('No upcoming results for “harlem”')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Show all' }));
    await waitFor(() => expect(cardIds()).toEqual(['gone']));
  });

  it('applies the sort from the store', async () => {
    await load();
    useDiscoverStore.getState().setSort('popular');
    await waitFor(() =>
      expect(screen.getByRole('button', { name: /^Sort: Most popular/ })).toBeTruthy(),
    );
  });
});

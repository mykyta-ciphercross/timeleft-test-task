import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, fireEvent, screen } from '@testing-library/react-native';
import * as Haptics from 'expo-haptics';
import { router, useLocalSearchParams } from 'expo-router';
import { Alert } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';

import { fetchEvents } from '@/features/events/api/fetchEvents';
import { EventDetailsScreen } from '@/features/events/screens/EventDetailsScreen';
import { Confetti } from '@/shared/ui';
import { makeEvents, makeViews } from '@/test/fixtures/events';
import { renderWithQuery } from '@/test/render';

import { BookingsScreen, orderBookings } from '../screens/BookingsScreen';
import { ManageBookingSheet } from '../screens/ManageBookingSheet';
import { useBookingsStore } from '../store/bookingsStore';

jest.mock('@/features/events/api/fetchEvents', () => ({ fetchEvents: jest.fn() }));
const mockNow = new Date('2026-12-01T10:00:00Z');
jest.mock('@/shared/lib/useNow', () => ({ useNow: () => mockNow }));
jest.mock('expo-haptics', () => ({
  notificationAsync: jest.fn(() => Promise.resolve()),
  NotificationFeedbackType: { Success: 'success' },
}));
jest.mock('expo-router', () => ({
  router: {
    push: jest.fn(),
    back: jest.fn(),
    replace: jest.fn(),
    navigate: jest.fn(),
    canGoBack: () => true,
  },
  useLocalSearchParams: jest.fn(),
  Stack: { Screen: () => null },
}));
jest.mock('react-native-reanimated', () => ({
  __esModule: true, // keep the default export (Animated) when spreading the real module
  ...jest.requireActual('react-native-reanimated'),
  useReducedMotion: jest.fn(() => false),
}));

// Confetti is decorative (hidden from screen readers), so queries must opt in.
const hidden = { includeHiddenElements: true };

const events = makeEvents([
  { id: 'open', date: '2026-12-05T19:00:00Z', booked: 6, capacity: 20 },
  { id: 'last', date: '2026-12-06T19:00:00Z', booked: 9, capacity: 10 },
  { id: 'full', date: '2026-12-07T19:00:00Z', booked: 10, capacity: 10 },
  { id: 'old', date: '2026-11-01T19:00:00Z' },
]);

beforeEach(() => {
  jest.clearAllMocks();
  (useReducedMotion as jest.Mock).mockReturnValue(false);
  (fetchEvents as jest.Mock).mockResolvedValue(events);
  useBookingsStore.getState().clear(); // before render: no act needed
});

const openDetails = async (key: string) => {
  (useLocalSearchParams as jest.Mock).mockReturnValue({ key });
  await renderWithQuery(<EventDetailsScreen />);
};

describe('Book (D9)', () => {
  it('books: Going ✓, count +1, haptic, confetti', async () => {
    await openDetails('open~1~1');
    await fireEvent.press(await screen.findByTestId('book'));

    expect(useBookingsStore.getState().keys).toEqual(['open~1~1']);
    // "Going" is a status, not a dead button
    expect(screen.getByTestId('going')).toHaveProp('accessibilityLabel', "You're going");
    expect(screen.queryByRole('button', { name: /Going/ })).toBeNull();
    expect(screen.getByTestId('details-booked')).toHaveTextContent('7 / 20 booked');
    expect(screen.getByText('13 spots left')).toBeTruthy();
    expect(Haptics.notificationAsync).toHaveBeenCalledWith('success');
    expect(screen.getByTestId('confetti', hidden)).toBeTruthy();
  });

  it('taking the last spot makes the event Full for everyone else, but shows Going for you', async () => {
    await openDetails('last~1~1');
    await fireEvent.press(await screen.findByTestId('book'));
    expect(screen.getByText('Full')).toBeTruthy();
    expect(screen.getByTestId('going')).toBeTruthy();
  });

  it.each([
    ['full~1~1', 'This event is full'],
    ['old~1~1', 'This event has ended'],
  ])('%s cannot be booked: "%s"', async (key, reason) => {
    await openDetails(key);
    const book = await screen.findByTestId('book');
    expect(book).toBeDisabled();
    expect(book).toHaveProp('accessibilityHint', reason); // the reason is announced with the button
    expect(screen.getByTestId('book-blocker', { includeHiddenElements: true })).toHaveTextContent(
      reason,
    );
  });

  it('Manage opens the manage sheet for this event', async () => {
    useBookingsStore.getState().book('open~1~1');
    await openDetails('open~1~1');
    await fireEvent.press(await screen.findByTestId('manage-booking'));
    expect(router.push).toHaveBeenCalledWith({
      pathname: '/manage-booking',
      params: { key: 'open~1~1' },
    });
  });
});

describe('past and stale bookings', () => {
  it('a past booking shows "You went" and no Manage', async () => {
    useBookingsStore.getState().book('old~1~1');
    await openDetails('old~1~1');
    expect(await screen.findByText('You went ✓')).toBeTruthy();
    expect(screen.queryByTestId('manage-booking')).toBeNull();
  });

  it('Manage for a key that is not booked shows a plain message (stale deep link)', async () => {
    (useLocalSearchParams as jest.Mock).mockReturnValue({ key: 'open~1~1' });
    await renderWithQuery(<ManageBookingSheet />);
    expect(screen.getByTestId('manage-not-booked')).toBeTruthy();
    expect(screen.queryByTestId('cancel-booking')).toBeNull();
  });
});

describe('bookings persistence', () => {
  it('a booking made before saved data loads is kept (merge, not overwrite)', async () => {
    useBookingsStore.getState().book('new~1~1');
    await AsyncStorage.setItem(
      'bookings/v1',
      JSON.stringify({ state: { keys: ['saved~1~1'] }, version: 1 }),
    );
    await useBookingsStore.persist.rehydrate();
    expect(useBookingsStore.getState().keys.sort()).toEqual(['new~1~1', 'saved~1~1']);
  });
});

describe('ManageBookingSheet (D16)', () => {
  it('cancels only after confirmation', async () => {
    useBookingsStore.getState().book('open~1~1');
    (useLocalSearchParams as jest.Mock).mockReturnValue({ key: 'open~1~1' });
    const alert = jest.spyOn(Alert, 'alert');
    await renderWithQuery(<ManageBookingSheet />);

    await fireEvent.press(screen.getByTestId('cancel-booking'));
    expect(useBookingsStore.getState().keys).toEqual(['open~1~1']); // not yet

    const buttons = alert.mock.calls[0][2]!;
    await act(async () => buttons.find((b) => b.style === 'destructive')!.onPress!());
    expect(useBookingsStore.getState().keys).toEqual([]);
    expect(router.back).toHaveBeenCalled();
  });
});

describe('My bookings (D11)', () => {
  it('empty state with a way to Discover', async () => {
    await renderWithQuery(<BookingsScreen />);
    expect(await screen.findByTestId('bookings-empty')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Discover events' }));
    expect(router.navigate).toHaveBeenCalledWith('/');
  });

  it('lists booked events, upcoming then past, and hides events no longer in the API', async () => {
    const { book } = useBookingsStore.getState();
    book('old~1~1');
    book('last~1~1');
    book('gone~9~9');
    await renderWithQuery(<BookingsScreen />);
    expect(await screen.findByText('Coming up')).toBeTruthy();
    expect(screen.getByText('Past')).toBeTruthy();
    expect(screen.getByTestId('event-card-last~1~1')).toBeTruthy();
    expect(screen.getByTestId('event-card-old~1~1')).toBeTruthy();
    expect(screen.queryByTestId('event-card-gone~9~9')).toBeNull();
  });

  it('orders upcoming soonest first and past most recent first', () => {
    const views = makeViews(
      [
        { id: 'a', date: '2026-12-09T10:00:00Z' },
        { id: 'b', date: '2026-12-03T10:00:00Z' },
        { id: 'c', date: '2026-10-01T10:00:00Z' },
        { id: 'd', date: '2026-11-20T10:00:00Z' },
      ],
      mockNow,
      new Set(['a~1~1', 'b~1~1', 'c~1~1', 'd~1~1']),
    );
    const { upcoming, past } = orderBookings(views);
    expect(upcoming.map((e) => e.id)).toEqual(['b', 'a']);
    expect(past.map((e) => e.id)).toEqual(['d', 'c']);
  });
});

describe('Confetti lifecycle', () => {
  it('unmounts its pieces after the burst', async () => {
    jest.useFakeTimers();
    try {
      await renderWithQuery(<Confetti burstKey={1} />);
      expect(screen.getByTestId('confetti', hidden)).toBeTruthy();
      await act(async () => {
        jest.advanceTimersByTime(2000);
      });
      expect(screen.queryByTestId('confetti', hidden)).toBeNull();
    } finally {
      jest.useRealTimers();
    }
  });
});

describe('Confetti', () => {
  it('stays hidden until triggered and respects Reduce Motion', async () => {
    const { rerender } = await renderWithQuery(<Confetti burstKey={0} />);
    expect(screen.queryByTestId('confetti', hidden)).toBeNull();
    await rerender(<Confetti burstKey={1} />);
    expect(screen.getByTestId('confetti', hidden)).toBeTruthy();

    (useReducedMotion as jest.Mock).mockReturnValue(true);
    await rerender(<Confetti burstKey={2} />);
    expect(screen.queryByTestId('confetti', hidden)).toBeNull();
  });
});

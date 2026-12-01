import * as Linking from 'expo-linking';
import { Share } from 'react-native';

import { makeEvents } from '@/test/fixtures/events';

import { eventLink, shareEvent, shareMessage } from '../share';

jest.mock('expo-linking', () => ({
  createURL: jest.fn((path: string) => `exp://127.0.0.1:8081/--${path}`),
}));

const now = new Date('2026-12-01T10:00:00Z');
const [event] = makeEvents([{ id: 'evt_219', date: '2026-12-01T19:30:00Z' }]);
const fmt = { locale: 'en-GB', timeZone: 'Europe/Paris' };

describe('eventLink', () => {
  it('links to the composite key (D12) through createURL, so Expo Go and builds both work', () => {
    expect(eventLink(event)).toBe('exp://127.0.0.1:8081/--/event/evt_219~1~1');
    expect(Linking.createURL).toHaveBeenCalledWith('/event/evt_219~1~1');
  });
});

describe('shareMessage', () => {
  it('uses an absolute date — the friend reads it later, "Today" would be wrong', () => {
    expect(shareMessage(event, now, 'LINK', fmt)).toBe(
      'Join me for Dinner in 11th, Paris on Tuesday 1 December at 20:30 👉 LINK',
    );
  });

  it('omits the date when unknown', () => {
    const [tba] = makeEvents([{ date: null }]);
    expect(shareMessage(tba, now, 'LINK', fmt)).toBe('Join me for Dinner in 11th, Paris 👉 LINK');
  });
});

describe('shareEvent', () => {
  it('opens the native share sheet with the message and the url', async () => {
    const share = jest
      .spyOn(Share, 'share')
      .mockResolvedValue({ action: 'sharedAction', activityType: undefined });
    await shareEvent(event, now);
    expect(share).toHaveBeenCalledWith({
      message: expect.stringContaining('exp://127.0.0.1:8081/--/event/evt_219~1~1'),
      url: 'exp://127.0.0.1:8081/--/event/evt_219~1~1',
    });
  });
});

import * as Linking from 'expo-linking';
import { Share } from 'react-native';

import { makeEvents } from '@/test/fixtures/events';

import { appLink, eventLink, SHARE_BASE_URL, shareEvent, shareMessage } from '../share';

jest.mock('expo-linking', () => ({
  createURL: jest.fn((path: string) => `exp://127.0.0.1:8081/--${path}`),
}));

const createURL = Linking.createURL as jest.Mock;
const devURL = (path: string) => `exp://127.0.0.1:8081/--${path}`;
beforeEach(() => createURL.mockImplementation(devURL));

const now = new Date('2026-12-01T10:00:00Z');
const [event] = makeEvents([{ id: 'evt_219', date: '2026-12-01T19:30:00Z' }]);
const fmt = { locale: 'en-GB' };

describe('eventLink (D7: https, opened through the GitHub Pages landing page)', () => {
  it('is an https link to the landing page, keyed by the composite key (D12)', () => {
    createURL.mockImplementation((path: string) => `timelefttesttask://${path.slice(1)}`);
    expect(eventLink(event)).toBe(`${SHARE_BASE_URL}e/?k=evt_219~1~1`);
    expect(eventLink(event).startsWith('https://')).toBe(true);
  });

  it('in Expo Go carries the dev link along, so the page can open the right app', () => {
    expect(eventLink(event)).toBe(
      `${SHARE_BASE_URL}e/?k=evt_219~1~1&app=${encodeURIComponent('exp://127.0.0.1:8081/--/event/evt_219~1~1')}`,
    );
    expect(Linking.createURL).toHaveBeenCalledWith('/event/evt_219~1~1');
  });

  it('encodes keys that need it', () => {
    createURL.mockImplementation((path: string) => `timelefttesttask://${path.slice(1)}`);
    expect(eventLink({ key: 'a b&c~1~1' })).toBe(`${SHARE_BASE_URL}e/?k=a%20b%26c~1~1`);
  });
});

describe('appLink', () => {
  it('goes through createURL, so Expo Go and builds both work', () => {
    expect(appLink(event)).toBe('exp://127.0.0.1:8081/--/event/evt_219~1~1');
  });
});

describe('shareMessage', () => {
  it('uses an absolute date — the friend reads it later, "Today" would be wrong', () => {
    expect(shareMessage(event, now, 'LINK', fmt)).toBe(
      'Join me for Dinner in 11th, Paris on Tuesday 1 December at 20:30 (Paris time) 👉 LINK',
    );
  });

  it("uses the event city's time, not the sender's (a friend may be elsewhere)", () => {
    const [bangkok] = makeEvents([
      {
        date: '2026-12-13T19:00:00Z',
        zone: { id: 29, name: 'Sukhumvit', city: { id: 12, name: 'Bangkok' } },
      },
    ]);
    expect(shareMessage(bangkok, now, 'LINK', fmt)).toBe(
      'Join me for Dinner in Sukhumvit, Bangkok on Monday 14 December at 2:00 (Bangkok time) 👉 LINK',
    );
  });

  it('omits the date when unknown', () => {
    const [tba] = makeEvents([{ date: null }]);
    expect(shareMessage(tba, now, 'LINK', fmt)).toBe('Join me for Dinner in 11th, Paris 👉 LINK');
  });

  it('gives the date only when the city time zone is unknown (a bare time would be ambiguous)', () => {
    const [unknownCity] = makeEvents([
      {
        date: '2026-12-13T19:00:00Z',
        zone: { id: 99, name: 'Centro', city: { id: 99, name: 'Atlantis' } },
      },
    ]);
    expect(shareMessage(unknownCity, now, 'LINK', fmt)).toBe(
      'Join me for Dinner in Centro, Atlantis on Sunday 13 December 👉 LINK',
    );
  });

  it('omits the place when unknown (no "in Location TBA")', () => {
    const [nowhere] = makeEvents([{ zone: null, date: null }]);
    expect(shareMessage(nowhere, now, 'LINK', fmt)).toBe('Join me for Dinner 👉 LINK');
  });
});

describe('shareEvent', () => {
  it('opens the native share sheet with the message and the url', async () => {
    const share = jest
      .spyOn(Share, 'share')
      .mockResolvedValue({ action: 'sharedAction', activityType: undefined });
    await shareEvent(event, now);
    expect(share).toHaveBeenCalledWith({
      message: expect.stringContaining(`👉 ${SHARE_BASE_URL}e/?k=evt_219~1~1`),
      url: expect.stringMatching(/^https:\/\/.+\/e\/\?k=evt_219~1~1/),
    });
  });
});

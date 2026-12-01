/**
 * The HTTPS share landing page (site/e/) turns `?k=<key>[&app=<dev link>]` into the in-app link.
 * It is public, so it must never become an open redirect, and above all never make Expo Go load
 * a JS bundle from an arbitrary server: only a local-network Metro and the same event qualify.
 */
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { resolveAppLink } = require('../../../../site/e/app-link.js') as {
  resolveAppLink: (
    search: string,
  ) => { key: string; url: string; dev: boolean; host?: string } | null;
};

const KEY = 'evt_219~1~1';
const withApp = (app: string, key = KEY) => `?k=${key}&app=${encodeURIComponent(app)}`;
const PROD = `timelefttesttask://event/${KEY}`;

describe('share landing page link resolver', () => {
  it('opens the production scheme for a plain key', () => {
    expect(resolveAppLink(`?k=${KEY}`)).toEqual({ key: KEY, url: PROD, dev: false });
  });

  it.each([
    'exp://192.168.1.5:8081/--/event/evt_219~1~1',
    'exp://10.0.0.7:8081/--/event/evt_219~1~1',
    'exp://172.20.1.2:8081/--/event/evt_219~1~1',
    'exp://127.0.0.1:8081/--/event/evt_219~1~1',
    'exp://macbook.local:8081/--/event/evt_219~1~1',
  ])('follows an Expo Go link to a local-network dev server (%s)', (app) => {
    expect(resolveAppLink(withApp(app))).toMatchObject({ url: app, dev: true });
  });

  it.each([
    ['a public host (would run its JS in Expo Go)', 'exp://attacker.example/--/event/evt_219~1~1'],
    ['a public IP', 'exp://8.8.8.8:8081/--/event/evt_219~1~1'],
    ['a look-alike private host', 'exp://192.168.1.5.attacker.example/--/event/evt_219~1~1'],
    ['another event than k', 'exp://192.168.1.5:8081/--/event/evt_1~1~1'],
    ['a path that is not an event', 'exp://192.168.1.5:8081/--/settings'],
    ['extra path after the key', 'exp://192.168.1.5:8081/--/event/evt_219~1~1/x'],
    ['an https URL', 'https://evil.example/--/event/evt_219~1~1'],
    ['javascript:', 'javascript:alert(1)//--/event/evt_219~1~1'],
  ])('ignores %s and falls back to the app scheme', (_label, app) => {
    expect(resolveAppLink(withApp(app))).toEqual({ key: KEY, url: PROD, dev: false });
  });

  it.each(['', '?k=', '?k=<script>', '?k=a/b', '?x=1'])(
    'rejects a missing or invalid key (%s)',
    (search) => {
      expect(resolveAppLink(search)).toBeNull();
    },
  );
});

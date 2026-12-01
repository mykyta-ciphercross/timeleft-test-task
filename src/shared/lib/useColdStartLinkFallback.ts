import * as Linking from 'expo-linking';
import { router, usePathname } from 'expo-router';
import { useEffect, useLayoutEffect, useRef } from 'react';

/**
 * In-app route of a deep link, without Expo Go's internal params or a #fragment:
 *   exp://127.0.0.1:8081/--/event/evt_1~1~1   → /event/evt_1~1~1
 *   timelefttesttask://event/evt_1~1~1         → /event/evt_1~1~1
 *   exp://127.0.0.1:8081 (plain launch)        → null
 * Explicit instead of `Linking.parse`, whose result for exp:// depends on Expo Go's manifest.
 */
export function deepLinkRoute(url: string | null | undefined): string | null {
  if (!url) return null;
  const withoutFragment = url.split('#')[0];
  const expoGo = withoutFragment.indexOf('/--/');
  let rest: string;
  if (expoGo >= 0) rest = withoutFragment.slice(expoGo + 4);
  else if (/^exps?:\/\//.test(withoutFragment)) return null;
  else {
    const scheme = /^[a-z][a-z0-9+.-]*:\/\/(.*)$/i.exec(withoutFragment);
    if (!scheme) return null;
    rest = scheme[1];
  }
  const [path, query = ''] = rest.split('?');
  const cleanPath = path.replace(/^\/+|\/+$/g, '');
  if (!cleanPath) return null;
  const params = new URLSearchParams(query);
  for (const key of [...params.keys()]) if (key.startsWith('__expo')) params.delete(key);
  const search = params.toString();
  return `/${cleanPath}${search ? `?${search}` : ''}`;
}

/**
 * Expo Go workaround (verified on the iOS simulator, SDK 58): on a COLD start from a deep link
 * such as `exp://host:8081/--/event/<key>`, `Linking.getInitialURL()` returns the right URL but
 * the router still opens on `/`. Warm links work.
 *
 * Once per launch: when the initial URL resolves, if the app is STILL on `/` (read from a ref,
 * not the value captured at mount, so a router that lands late is respected), navigate there.
 * In dev/production builds the router has already handled the link and this does nothing.
 */
export function useColdStartLinkFallback() {
  const pathname = usePathname();
  const current = useRef(pathname);
  useLayoutEffect(() => {
    current.current = pathname;
  });
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;

    Linking.getInitialURL()
      .then((url) => {
        const route = deepLinkRoute(url);
        if (!route || current.current !== '/') return; // router handled it (or user moved on)
        router.push(route as never);
      })
      .catch(() => {});
  }, []);
}

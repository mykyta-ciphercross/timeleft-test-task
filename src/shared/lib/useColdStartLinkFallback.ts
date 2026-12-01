import * as Linking from 'expo-linking';
import { router, usePathname } from 'expo-router';
import { useEffect, useRef } from 'react';

/**
 * In-app route of a deep link, without Expo Go's internal params:
 *   exp://127.0.0.1:8081/--/event/evt_1~1~1   → /event/evt_1~1~1
 *   timelefttesttask://event/evt_1~1~1         → /event/evt_1~1~1
 *   exp://127.0.0.1:8081 (plain launch)        → null
 * Explicit instead of `Linking.parse`, whose result for exp:// depends on Expo Go's manifest.
 */
export function deepLinkRoute(url: string | null | undefined): string | null {
  if (!url) return null;
  const expoGo = url.indexOf('/--/');
  let rest: string;
  if (expoGo >= 0) rest = url.slice(expoGo + 4);
  else if (url.startsWith('exp://') || url.startsWith('exps://')) return null;
  else {
    const scheme = /^[a-z][a-z0-9+.-]*:\/\/(.*)$/i.exec(url);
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
 * the router still opens on `/`. Warm links work. Once, on mount, if we're on `/` but the
 * initial URL has a route, navigate there. In dev/production builds the router has already
 * handled the link, the pathname isn't `/`, and this does nothing.
 */
export function useColdStartLinkFallback() {
  const pathname = usePathname();
  const handled = useRef(false);

  useEffect(() => {
    if (handled.current) return;
    handled.current = true;
    if (pathname !== '/') return;

    Linking.getInitialURL()
      .then((url) => {
        const route = deepLinkRoute(url);
        if (route && route !== '/') router.push(route as never);
      })
      .catch(() => {});
  }, [pathname]);
}

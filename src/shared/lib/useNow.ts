import { useEffect, useState } from 'react';
import { AppState } from 'react-native';

/**
 * Current time that ticks every `intervalMs` and when the app returns to the foreground,
 * so client-side status (upcoming → live → past) moves without a refetch (§11).
 */
export function useNow(intervalMs = 60_000): Date {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const tick = () => setNow(new Date());
    const id = setInterval(tick, intervalMs);
    const subscription = AppState.addEventListener('change', (status) => {
      if (status === 'active') tick();
    });
    return () => {
      clearInterval(id);
      subscription.remove();
    };
  }, [intervalMs]);

  return now;
}

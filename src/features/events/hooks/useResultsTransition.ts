import { useEffect, useLayoutEffect, useRef } from 'react';
import {
  Easing,
  useReducedMotion,
  useSharedValue,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';

export const RESULTS_FADE_MS = 260;

/**
 * Makes a changed result set visible (user test feedback): after applying filters, a sort or a
 * status chip the list used to swap in place and it wasn't clear anything had happened.
 *
 * Returns a shared `progress` value for the cards (see FadeInView). Whenever `resultsKey`
 * changes, progress restarts 0 → 1. Background refetches and the minute tick don't change the
 * key, so they never flash the list. With Reduce Motion the list just updates.
 */
export function useResultsTransition(resultsKey: string): SharedValue<number> {
  const progress = useSharedValue(1);
  const reducedMotion = useReducedMotion();
  const previous = useRef(resultsKey);

  // Layout effect: reset before the new rows are painted, so they never flash at full opacity
  // for a frame before fading in.
  useLayoutEffect(() => {
    if (previous.current === resultsKey) return;
    previous.current = resultsKey;
    if (reducedMotion) return;
    progress.set(0);
    progress.set(withTiming(1, { duration: RESULTS_FADE_MS, easing: Easing.out(Easing.cubic) }));
  }, [resultsKey, reducedMotion, progress]);

  return progress;
}

/** Runs `onChange` when `key` changes (not on mount). */
export function useOnChange(key: string, onChange: () => void) {
  const previous = useRef(key);
  const callback = useRef(onChange);
  useEffect(() => {
    callback.current = onChange;
  });
  useEffect(() => {
    if (previous.current === key) return;
    previous.current = key;
    callback.current();
  }, [key]);
}

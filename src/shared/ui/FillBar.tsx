import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import { useTheme, useThemedStyles, type Theme } from './theme';

export interface FillBarProps {
  /** 0…1, clamped. */
  value: number;
  color: string;
  /** Bar thickness, default 4 pt. */
  height?: number;
}

export const clampFill = (value: number) =>
  Number.isFinite(value) ? Math.min(1, Math.max(0, value)) : 0;

/**
 * Availability bar (design-system §4.2). Animates when the value changes, e.g. after booking.
 * Decorative: the availability is always also written as text next to it.
 */
export function FillBar({ value, color, height }: FillBarProps) {
  const { motion, size } = useTheme();
  const styles = useThemedStyles(createStyles);
  const reducedMotion = useReducedMotion();
  const target = clampFill(value);
  const progress = useSharedValue(target);

  useEffect(() => {
    progress.set(reducedMotion ? target : withTiming(target, { duration: motion.barDurationMs }));
  }, [target, reducedMotion, motion.barDurationMs, progress]);

  const fillStyle = useAnimatedStyle(() => ({ width: `${progress.get() * 100}%` }));
  const barHeight = height ?? size.bar;

  return (
    <View
      style={[styles.track, { height: barHeight, borderRadius: barHeight / 2 }]}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <Animated.View
        style={[styles.fill, { backgroundColor: color, borderRadius: barHeight / 2 }, fillStyle]}
      />
    </View>
  );
}

const createStyles = ({ colors }: Theme) =>
  StyleSheet.create({
    track: { width: '100%', backgroundColor: colors.bg.track, overflow: 'hidden' },
    fill: { height: '100%' },
  });

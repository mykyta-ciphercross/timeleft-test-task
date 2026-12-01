import { LinearGradient } from 'expo-linear-gradient';
import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import { useTheme, useThemedStyles, type Theme } from './theme';

export interface ProgressBarProps {
  step: number;
  total: number;
}

export const PROGRESS_ANIMATION_MS = 350;

/**
 * Onboarding progress with the brand gradient (design-system §1.2 / §4.4). The fill animates to
 * each new step, so a bar that stays mounted across screens visibly "fills up" (Reduce Motion:
 * jumps).
 */
export function ProgressBar({ step, total }: ProgressBarProps) {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const reducedMotion = useReducedMotion();
  const fraction = total > 0 ? Math.min(1, Math.max(0, step / total)) : 0;
  const progress = useSharedValue(fraction);

  useEffect(() => {
    progress.set(
      reducedMotion
        ? fraction
        : withTiming(fraction, {
            duration: PROGRESS_ANIMATION_MS,
            easing: Easing.out(Easing.cubic),
          }),
    );
  }, [fraction, reducedMotion, progress]);

  const fillStyle = useAnimatedStyle(() => ({ width: `${progress.get() * 100}%` }));

  return (
    <View
      style={styles.track}
      accessibilityRole="progressbar"
      accessibilityLabel={`Step ${step} of ${total}`}
      accessibilityValue={{ min: 0, max: total, now: step }}
    >
      <Animated.View style={[styles.fillClip, fillStyle]}>
        <LinearGradient
          colors={colors.gradient}
          start={{ x: 0, y: 0.5 }}
          end={{ x: 1, y: 0.5 }}
          style={StyleSheet.absoluteFill}
        />
      </Animated.View>
    </View>
  );
}

const createStyles = ({ colors, radius, size }: Theme) =>
  StyleSheet.create({
    track: {
      height: size.bar,
      borderRadius: radius.bar,
      backgroundColor: colors.bg.track,
      overflow: 'hidden',
    },
    fillClip: { height: '100%', borderRadius: radius.bar, overflow: 'hidden' },
  });

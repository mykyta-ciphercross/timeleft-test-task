import type { ReactNode } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, type SharedValue } from 'react-native-reanimated';

/**
 * Fades and lifts its child in as `progress` goes 0 → 1. Many items can share one `progress`
 * value, so a whole result set animates together on the UI thread with no per-item state.
 */
export function FadeInView({
  progress,
  children,
  style,
}: {
  progress: SharedValue<number>;
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  const animated = useAnimatedStyle(() => {
    const p = progress.get();
    return { opacity: p, transform: [{ translateY: (1 - p) * 8 }] };
  });
  return <Animated.View style={[style, animated]}>{children}</Animated.View>;
}

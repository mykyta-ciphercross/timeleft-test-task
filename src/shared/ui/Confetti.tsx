import { useEffect, useMemo } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';

import { useTheme } from './theme';

const PIECES = 48;
const DURATION_MS = 1600;

interface Piece {
  x: number;
  peak: number;
  drift: number;
  rotate: number;
  delay: number;
  size: number;
  color: string;
  round: boolean;
}

/** Deterministic pseudo-random so a burst looks the same in tests and re-renders. */
function seeded(seed: number) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

/**
 * Booking celebration (D9): a burst of brand-gradient confetti rising from the bottom of the
 * screen and falling away. Pure Reanimated (no extra dependency), pointer-transparent, and
 * skipped entirely when the user prefers reduced motion. Re-fires whenever `burstKey` changes.
 */
export function Confetti({ burstKey, extraColor }: { burstKey: number; extraColor?: string }) {
  const { colors } = useTheme();
  const { width, height } = useWindowDimensions();
  const reducedMotion = useReducedMotion();

  const pieces = useMemo<Piece[]>(() => {
    const rand = seeded(burstKey + 1);
    const palette = [...colors.gradient, extraColor ?? colors.gradient[1]];
    return Array.from({ length: PIECES }, (_, i) => ({
      x: width / 2 + (rand() - 0.5) * width * 0.5,
      peak: height * (0.35 + rand() * 0.4),
      drift: (rand() - 0.5) * width * 0.9,
      rotate: (rand() - 0.5) * 900,
      delay: rand() * 120,
      size: 6 + rand() * 6,
      color: palette[i % palette.length],
      round: rand() > 0.6,
    }));
  }, [burstKey, width, height, colors.gradient, extraColor]);

  if (burstKey === 0 || reducedMotion) return null;

  return (
    <View
      pointerEvents="none"
      style={StyleSheet.absoluteFill}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      testID="confetti"
    >
      {pieces.map((piece, i) => (
        <ConfettiPiece key={`${burstKey}-${i}`} piece={piece} height={height} />
      ))}
    </View>
  );
}

function ConfettiPiece({ piece, height }: { piece: Piece; height: number }) {
  const t = useSharedValue(0);

  useEffect(() => {
    t.set(withDelay(piece.delay, withTiming(1, { duration: DURATION_MS, easing: Easing.linear })));
  }, [t, piece.delay]);

  const style = useAnimatedStyle(() => {
    const p = t.get();
    // Up fast, then fall with gravity: a parabola peaking at ~35% of the flight.
    const rise = 1 - Math.pow((p - 0.35) / 0.65, 2);
    return {
      opacity: p < 0.85 ? 1 : (1 - p) / 0.15,
      transform: [
        { translateX: piece.drift * p },
        { translateY: -piece.peak * Math.max(rise, -0.6) },
        { rotate: `${piece.rotate * p}deg` },
      ],
    };
  });

  return (
    <Animated.View
      style={[
        {
          position: 'absolute',
          left: piece.x,
          top: height - 40,
          width: piece.size,
          height: piece.round ? piece.size : piece.size * 1.6,
          borderRadius: piece.round ? piece.size / 2 : 2,
          backgroundColor: piece.color,
        },
        style,
      ]}
    />
  );
}

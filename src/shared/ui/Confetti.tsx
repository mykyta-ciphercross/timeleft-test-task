import { useEffect, useMemo, useState } from 'react';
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
/** Longest delay + flight: after this the pieces are unmounted. */
const LIFETIME_MS = DURATION_MS + 200;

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
  // Unmount a burst once it's over, so 48 animated views don't linger after the show.
  const [expiredKey, setExpiredKey] = useState(0);
  useEffect(() => {
    if (burstKey === 0) return;
    const id = setTimeout(() => setExpiredKey(burstKey), LIFETIME_MS);
    return () => clearTimeout(id);
  }, [burstKey]);
  const active = burstKey !== expiredKey ? burstKey : 0;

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

  if (active === 0 || reducedMotion) return null;

  return (
    <View
      pointerEvents="none"
      style={StyleSheet.absoluteFill}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      testID="confetti"
    >
      {pieces.map((piece, i) => (
        <ConfettiPiece key={`${active}-${i}`} piece={piece} />
      ))}
    </View>
  );
}

function ConfettiPiece({ piece }: { piece: Piece }) {
  const t = useSharedValue(0);

  useEffect(() => {
    t.set(withDelay(piece.delay, withTiming(1, { duration: DURATION_MS, easing: Easing.linear })));
  }, [t, piece.delay]);

  const style = useAnimatedStyle(() => {
    const p = t.get();
    // Launch from the bottom (0), peak at 35% of the flight (1), then fall back past the start.
    const height01 = 1 - Math.pow((p - 0.35) / 0.35, 2);
    return {
      // Invisible until its (staggered) launch, fades out at the end.
      opacity: p === 0 ? 0 : p < 0.85 ? 1 : (1 - p) / 0.15,
      transform: [
        { translateX: piece.drift * p },
        { translateY: -piece.peak * Math.max(height01, -1.5) },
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
          bottom: 24,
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

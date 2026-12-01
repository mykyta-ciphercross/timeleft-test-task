import { LinearGradient } from 'expo-linear-gradient';
import { StyleSheet, View } from 'react-native';

import { useTheme, useThemedStyles, type Theme } from './theme';

export interface ProgressBarProps {
  step: number;
  total: number;
}

/** Onboarding progress with the brand gradient (design-system §1.2 / §4.4). */
export function ProgressBar({ step, total }: ProgressBarProps) {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const fraction = total > 0 ? Math.min(1, Math.max(0, step / total)) : 0;

  return (
    <View
      style={styles.track}
      accessibilityRole="progressbar"
      accessibilityLabel={`Step ${step} of ${total}`}
      accessibilityValue={{ min: 0, max: total, now: step }}
    >
      <View style={[styles.fillClip, { width: `${fraction * 100}%` }]}>
        <LinearGradient
          colors={colors.gradient}
          start={{ x: 0, y: 0.5 }}
          end={{ x: 1, y: 0.5 }}
          style={StyleSheet.absoluteFill}
        />
      </View>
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

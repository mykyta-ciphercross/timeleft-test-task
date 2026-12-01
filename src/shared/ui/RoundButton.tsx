import { StyleSheet, View } from 'react-native';

import { Icon, type IconName } from './Icon';
import { PressableScale } from './PressableScale';
import { useTheme, useThemedStyles, type Theme } from './theme';

export interface RoundButtonProps {
  icon: IconName;
  /** Required: icon-only buttons need a spoken label. */
  accessibilityLabel: string;
  /** `dark`: 32 pt black arrow (event cards). `surface`: 40 pt white (header actions). */
  variant?: 'dark' | 'surface';
  onPress?: () => void;
  /** Show the orange notification dot. */
  badge?: boolean;
  testID?: string;
}

export function RoundButton({
  icon,
  accessibilityLabel,
  variant = 'surface',
  onPress,
  badge = false,
  testID,
}: RoundButtonProps) {
  const { colors, size } = useTheme();
  const styles = useThemedStyles(createStyles);
  const isDark = variant === 'dark';
  const diameter = isDark ? size.arrowButton : size.iconButton;

  const circle = (
    <View
      style={[
        styles.circle,
        { width: diameter, height: diameter, borderRadius: diameter / 2 },
        isDark ? styles.dark : styles.surface,
      ]}
    >
      <Icon
        name={icon}
        size={isDark ? size.arrowIcon : 20}
        color={isDark ? colors.action.onPrimary : colors.text.primary}
      />
      {badge ? <View style={styles.badge} /> : null}
    </View>
  );

  // A purely visual arrow inside a pressable card is not its own control.
  if (!onPress) return circle;

  return (
    <PressableScale
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      hitSlop={(size.minTouch - diameter) / 2}
      testID={testID}
    >
      {circle}
    </PressableScale>
  );
}

const createStyles = ({ colors }: Theme) =>
  StyleSheet.create({
    circle: { alignItems: 'center', justifyContent: 'center' },
    dark: { backgroundColor: colors.action.primary },
    surface: { backgroundColor: colors.bg.surface },
    badge: {
      position: 'absolute',
      top: 6,
      right: 6,
      width: 8,
      height: 8,
      borderRadius: 4,
      backgroundColor: colors.accent.dot,
    },
  });

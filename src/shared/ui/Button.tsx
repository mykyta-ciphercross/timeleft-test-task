import { ActivityIndicator, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { Icon, type IconName } from './Icon';
import { PressableScale } from './PressableScale';
import { Text } from './Text';
import { useTheme, useThemedStyles, type Theme } from './theme';

export type ButtonVariant = 'primary' | 'outline' | 'text';

export interface ButtonProps {
  label: string;
  onPress: () => void;
  variant?: ButtonVariant;
  /** `danger`: destructive action (e.g. Cancel booking) — error-coloured label. */
  tone?: 'default' | 'danger';
  icon?: IconName;
  disabled?: boolean;
  loading?: boolean;
  /** Stretch to the container width (default for primary/outline). */
  fullWidth?: boolean;
  accessibilityHint?: string;
  /** Layout only (flex, margins) — visuals come from `variant`. */
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

/** Pill button (design-system §3/§4.3): black primary, outlined secondary, or plain text. */
export function Button({
  label,
  onPress,
  variant = 'primary',
  tone = 'default',
  icon,
  disabled = false,
  loading = false,
  fullWidth = variant !== 'text',
  accessibilityHint,
  style,
  testID,
}: ButtonProps) {
  const theme = useTheme();
  const styles = useThemedStyles(createStyles);
  const isDisabled = disabled || loading;

  const textColor = isDisabled
    ? theme.colors.action.disabledText
    : variant === 'primary'
      ? theme.colors.action.onPrimary
      : tone === 'danger'
        ? theme.colors.feedback.error
        : theme.colors.text.primary;

  return (
    <PressableScale
      onPress={onPress}
      disabled={isDisabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: isDisabled, busy: loading }}
      testID={testID}
      style={[
        styles.base,
        variant === 'primary' && styles.primary,
        variant === 'outline' && styles.outline,
        variant === 'text' && styles.text,
        isDisabled && variant !== 'text' && styles.disabled,
        fullWidth && styles.fullWidth,
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={textColor} />
      ) : (
        <View style={styles.content}>
          {icon ? <Icon name={icon} size={18} color={textColor} /> : null}
          <Text
            variant="bodyStrong"
            align="center"
            style={[styles.label, { color: textColor }]}
            numberOfLines={2}
          >
            {label}
          </Text>
        </View>
      )}
    </PressableScale>
  );
}

const createStyles = ({ colors, radius, size, space }: Theme) =>
  StyleSheet.create({
    base: {
      minHeight: size.primaryButton,
      borderRadius: radius.pill,
      paddingHorizontal: space.xxl,
      alignItems: 'center',
      justifyContent: 'center',
    },
    primary: { backgroundColor: colors.action.primary },
    outline: {
      backgroundColor: colors.bg.surface,
      borderWidth: 1.5,
      borderColor: colors.border.strong,
    },
    text: { minHeight: size.minTouch, paddingHorizontal: space.m },
    disabled: { backgroundColor: colors.action.disabledBg, borderColor: colors.action.disabledBg },
    fullWidth: { alignSelf: 'stretch' },
    content: { flexDirection: 'row', alignItems: 'center', gap: space.s, maxWidth: '100%' },
    // Wraps to a second line rather than truncating (long counts, large Dynamic Type).
    label: { flexShrink: 1 },
  });

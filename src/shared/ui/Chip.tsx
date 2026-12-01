import { StyleSheet, View } from 'react-native';

import { Icon, type IconName } from './Icon';
import { PressableScale } from './PressableScale';
import { Text } from './Text';
import { useTheme, useThemedStyles, type Theme } from './theme';

export interface ChipProps {
  label: string;
  onPress: () => void;
  selected?: boolean;
  /** Trailing count, e.g. "Upcoming 312". */
  count?: number;
  icon?: IconName;
  /** Small dot showing that something is active (e.g. filters applied). */
  indicator?: boolean;
  accessibilityLabel?: string;
  testID?: string;
}

/** Pill chip (design-system §3): white by default, black when selected. */
export function Chip({
  label,
  onPress,
  selected = false,
  count,
  icon,
  indicator = false,
  accessibilityLabel,
  testID,
}: ChipProps) {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const fg = selected ? colors.action.onPrimary : colors.text.primary;
  const spoken = accessibilityLabel ?? (count === undefined ? label : `${label}, ${count}`);

  return (
    <PressableScale
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={spoken}
      accessibilityState={{ selected }}
      hitSlop={6}
      testID={testID}
      style={[styles.chip, selected ? styles.selected : styles.idle]}
    >
      <View style={styles.row}>
        {icon ? <Icon name={icon} size={14} color={fg} /> : null}
        <Text variant="caption" style={{ color: fg }}>
          {label}
        </Text>
        {count !== undefined ? (
          <Text variant="caption" style={{ color: fg, opacity: 0.7 }}>
            {count}
          </Text>
        ) : null}
        {indicator ? <View style={styles.indicator} /> : null}
      </View>
    </PressableScale>
  );
}

const createStyles = ({ colors, radius, size, space }: Theme) =>
  StyleSheet.create({
    chip: {
      minHeight: size.chip, // grows with Dynamic Type instead of clipping
      borderRadius: radius.chip,
      paddingHorizontal: space.m,
      paddingVertical: space.xs,
      justifyContent: 'center',
    },
    idle: { backgroundColor: colors.bg.surface },
    selected: { backgroundColor: colors.action.primary },
    row: { flexDirection: 'row', alignItems: 'center', gap: space.xs + 2 },
    indicator: { width: 6, height: 6, borderRadius: 3, backgroundColor: colors.accent.dot },
  });

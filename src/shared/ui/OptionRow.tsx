import { StyleSheet, View } from 'react-native';

import { Icon } from './Icon';
import { PressableScale } from './PressableScale';
import { Text } from './Text';
import { useTheme, useThemedStyles, type Theme } from './theme';

export interface OptionRowProps {
  label: string;
  selected: boolean;
  onPress: () => void;
  /** Secondary text under the label. */
  detail?: string;
  /** `radio` for single choice, `checkbox` for multiple. */
  role?: 'radio' | 'checkbox';
  testID?: string;
}

/** Selectable row in sheets and pickers: white card, black border + check when selected. */
export function OptionRow({
  label,
  selected,
  onPress,
  detail,
  role = 'radio',
  testID,
}: OptionRowProps) {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  return (
    <PressableScale
      onPress={onPress}
      accessibilityRole={role}
      accessibilityLabel={detail ? `${label}, ${detail}` : label}
      accessibilityState={role === 'radio' ? { selected } : { checked: selected }}
      style={[styles.row, selected && styles.selected]}
      testID={testID}
    >
      <View style={styles.text}>
        <Text variant="body">{label}</Text>
        {detail ? (
          <Text variant="meta" color="secondary">
            {detail}
          </Text>
        ) : null}
      </View>
      {selected ? <Icon name="check" size={18} color={colors.text.primary} /> : null}
    </PressableScale>
  );
}

const createStyles = ({ colors, radius, size, space }: Theme) =>
  StyleSheet.create({
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: space.m,
      minHeight: size.primaryButton,
      paddingHorizontal: space.l,
      paddingVertical: space.m,
      borderRadius: radius.card,
      backgroundColor: colors.bg.surface,
      borderWidth: 1.5,
      borderColor: 'transparent',
    },
    selected: { borderColor: colors.border.strong },
    text: { flex: 1, gap: 2 },
  });

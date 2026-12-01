import { StyleSheet } from 'react-native';

import { PressableScale } from './PressableScale';
import { Text } from './Text';
import { useThemedStyles, type Theme } from './theme';

export interface OptionCardProps {
  label: string;
  emoji?: string;
  selected?: boolean;
  onPress: () => void;
  accessibilityHint?: string;
  testID?: string;
}

/** Big white choice card from Timeleft's onboarding (design-system §4.4). */
export function OptionCard({
  label,
  emoji,
  selected = false,
  onPress,
  accessibilityHint,
  testID,
}: OptionCardProps) {
  const styles = useThemedStyles(createStyles);
  return (
    <PressableScale
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ selected }}
      testID={testID}
      style={[styles.card, selected && styles.selected]}
    >
      <Text variant="option" align="center">
        {emoji ? `${emoji}  ` : ''}
        {label}
      </Text>
    </PressableScale>
  );
}

const createStyles = ({ colors, radius, size, space }: Theme) =>
  StyleSheet.create({
    card: {
      minHeight: size.optionCardHeight,
      borderRadius: radius.option,
      backgroundColor: colors.bg.surface,
      borderWidth: 1.5,
      borderColor: 'transparent',
      paddingHorizontal: space.xxl,
      paddingVertical: space.l,
      alignItems: 'center',
      justifyContent: 'center',
    },
    selected: { borderColor: colors.border.strong },
  });

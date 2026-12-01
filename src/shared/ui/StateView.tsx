import { StyleSheet, View } from 'react-native';

import { Button } from './Button';
import { Text } from './Text';
import { useThemedStyles, type Theme } from './theme';

export interface StateViewProps {
  emoji: string;
  title: string;
  message?: string;
  actionLabel?: string;
  onAction?: () => void;
  testID?: string;
}

/** Centred empty / error state (design-system §4.7): emoji, serif title, one black pill. */
export function StateView({
  emoji,
  title,
  message,
  actionLabel,
  onAction,
  testID,
}: StateViewProps) {
  const styles = useThemedStyles(createStyles);
  return (
    <View style={styles.root} testID={testID}>
      <Text style={styles.emoji} accessibilityElementsHidden importantForAccessibility="no">
        {emoji}
      </Text>
      <Text variant="title" align="center" accessibilityRole="header">
        {title}
      </Text>
      {message ? (
        <Text variant="meta" color="secondary" align="center">
          {message}
        </Text>
      ) : null}
      {actionLabel && onAction ? (
        <View style={styles.action}>
          <Button label={actionLabel} onPress={onAction} fullWidth={false} />
        </View>
      ) : null}
    </View>
  );
}

const createStyles = ({ space }: Theme) =>
  StyleSheet.create({
    root: {
      alignItems: 'center',
      justifyContent: 'center',
      gap: space.m,
      paddingHorizontal: space.xxl,
      paddingVertical: space.huge,
    },
    emoji: { fontSize: 48, lineHeight: 56 },
    action: { marginTop: space.m },
  });

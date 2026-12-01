import { StyleSheet, View } from 'react-native';

import { Button } from './Button';
import { Text } from './Text';
import { useThemedStyles, type Theme } from './theme';

export interface BannerProps {
  message: string;
  actionLabel?: string;
  onAction?: () => void;
}

/** Non-blocking inline notice above content (e.g. refresh failed but cached data shown). */
export function Banner({ message, actionLabel, onAction }: BannerProps) {
  const styles = useThemedStyles(createStyles);
  return (
    <View style={styles.root} accessibilityRole="alert">
      <Text variant="meta" style={styles.text}>
        {message}
      </Text>
      {actionLabel && onAction ? (
        <Button label={actionLabel} onPress={onAction} variant="text" />
      ) : null}
    </View>
  );
}

const createStyles = ({ colors, radius, space }: Theme) =>
  StyleSheet.create({
    root: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: space.s,
      backgroundColor: colors.bg.surface,
      borderRadius: radius.card,
      paddingLeft: space.l,
      paddingRight: space.xs,
      paddingVertical: space.xs,
      borderWidth: 1,
      borderColor: colors.border.hairline,
    },
    text: { flex: 1 },
  });

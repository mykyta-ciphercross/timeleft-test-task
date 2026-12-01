import { StyleSheet, View, type ViewProps } from 'react-native';

import { useThemedStyles, type Theme } from './theme';

/** Flat white surface, radius 20, 16 pt padding (design-system §3). */
export function Card({ style, ...rest }: ViewProps) {
  const styles = useThemedStyles(createStyles);
  return <View {...rest} style={[styles.card, style]} />;
}

const createStyles = ({ colors, radius, size }: Theme) =>
  StyleSheet.create({
    card: {
      backgroundColor: colors.bg.surface,
      borderRadius: radius.card,
      padding: size.cardPadding,
    },
  });

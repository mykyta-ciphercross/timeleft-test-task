import { StyleSheet } from 'react-native';

import { Screen, Text, useThemedStyles, type Theme } from '@/shared/ui';

/** My bookings — placeholder. Implemented in milestone 7. */
export default function BookingsScreen() {
  const styles = useThemedStyles(createStyles);

  return (
    <Screen padded>
      <Text variant="display" accessibilityRole="header" style={styles.title}>
        My bookings
      </Text>
      <Text variant="meta" color="secondary">
        Events you book will show up here.
      </Text>
    </Screen>
  );
}

const createStyles = ({ space }: Theme) =>
  StyleSheet.create({
    title: { paddingTop: space.xl, paddingBottom: space.m },
  });

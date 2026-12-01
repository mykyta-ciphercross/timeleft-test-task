import { StyleSheet } from 'react-native';

import { Screen, Text, useThemedStyles, type Theme } from '@/shared/ui';

/** Settings — placeholder. Location switch, city and replay-welcome arrive in milestone 8. */
export default function SettingsScreen() {
  const styles = useThemedStyles(createStyles);

  return (
    <Screen padded>
      <Text variant="display" accessibilityRole="header" style={styles.title}>
        Settings
      </Text>
      <Text variant="meta" color="secondary">
        Location and city preferences will live here.
      </Text>
    </Screen>
  );
}

const createStyles = ({ space }: Theme) =>
  StyleSheet.create({
    title: { paddingTop: space.xl, paddingBottom: space.m },
  });

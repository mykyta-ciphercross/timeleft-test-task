import { StyleSheet, View } from 'react-native';

import { Screen, Text, useThemedStyles, type Theme } from '@/shared/ui';

/** Discover — placeholder header in the Timeleft style. The list arrives in milestone 3. */
export default function DiscoverScreen() {
  const styles = useThemedStyles(createStyles);

  return (
    <Screen padded>
      <View style={styles.header}>
        <Text variant="callout">Hi there 👋</Text>
        <View>
          <Text variant="display" accessibilityRole="header">
            Meet people in
          </Text>
          <Text variant="display" color="serifMuted">
            Paris
          </Text>
        </View>
      </View>
      <Text variant="section">Upcoming events</Text>
      <Text variant="meta" color="secondary" style={styles.note}>
        The event list arrives in milestone 3.
      </Text>
    </Screen>
  );
}

const createStyles = ({ space }: Theme) =>
  StyleSheet.create({
    header: { gap: space.xxl, paddingTop: space.xl, paddingBottom: space.xxl },
    note: { marginTop: space.s },
  });

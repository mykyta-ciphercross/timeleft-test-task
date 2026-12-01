import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { Button, Screen, Text, useThemedStyles, type Theme } from '@/shared/ui';

/** Unknown route (bad deep link path). Unknown *event ids* are handled on the details screen. */
export default function NotFoundScreen() {
  const styles = useThemedStyles(createStyles);

  return (
    <Screen padded edges={['top', 'bottom']} style={styles.root}>
      <View style={styles.body}>
        <Text style={styles.emoji} accessibilityElementsHidden>
          🧭
        </Text>
        <Text variant="title" align="center" accessibilityRole="header">
          Oops, this page doesn&apos;t exist
        </Text>
        <Text variant="meta" color="secondary" align="center">
          The link may be broken or out of date.
        </Text>
      </View>
      <Button label="Discover events" onPress={() => router.replace('/')} />
    </Screen>
  );
}

const createStyles = ({ space }: Theme) =>
  StyleSheet.create({
    root: { justifyContent: 'space-between', paddingBottom: space.l },
    body: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: space.m },
    emoji: { fontSize: 48, lineHeight: 56 },
  });

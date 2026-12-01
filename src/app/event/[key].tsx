import { Stack, useLocalSearchParams } from 'expo-router';

import { Screen, Text } from '@/shared/ui';

/** Event details — placeholder; implemented in milestone 6. */
export default function EventDetailsScreen() {
  const { key } = useLocalSearchParams<{ key: string }>();
  return (
    <Screen padded edges={[]}>
      <Stack.Screen options={{ title: 'Event' }} />
      <Text variant="meta" color="secondary">
        {key}
      </Text>
    </Screen>
  );
}

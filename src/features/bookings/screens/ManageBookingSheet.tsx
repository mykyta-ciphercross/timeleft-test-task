import { router, useLocalSearchParams } from 'expo-router';
import { Alert, StyleSheet, View } from 'react-native';

import { useEvent } from '@/features/events/api/queries';
import { locationLabel } from '@/features/events/presentation';
import { Button, SheetLayout, Text, useThemedStyles, type Theme } from '@/shared/ui';

import { useBookingsStore } from '../store/bookingsStore';

/**
 * Manage a booking (D16): opened from "Manage" next to "Going ✓". Cancelling asks for
 * confirmation — it's destructive (the spot goes back to others).
 */
export function ManageBookingSheet() {
  const styles = useThemedStyles(createStyles);
  const { key } = useLocalSearchParams<{ key: string }>();
  const { data: event } = useEvent(key);
  const cancel = useBookingsStore((s) => s.cancel);
  const close = () => (router.canGoBack() ? router.back() : router.replace('/bookings'));

  const confirmCancel = () => {
    Alert.alert('Cancel your booking?', 'Your spot will go back to other guests.', [
      { text: 'Keep my spot', style: 'cancel' },
      {
        text: 'Cancel booking',
        style: 'destructive',
        onPress: () => {
          if (key) cancel(key);
          close();
        },
      },
    ]);
  };

  return (
    <SheetLayout title="Your booking">
      {event ? (
        <Text variant="body" color="secondary">
          {event.typeLabel} · {locationLabel(event, true)}
        </Text>
      ) : null}
      <View style={styles.actions}>
        <Button label="Keep my spot" variant="outline" onPress={close} />
        <Button
          label="Cancel booking"
          variant="text"
          tone="danger"
          onPress={confirmCancel}
          testID="cancel-booking"
        />
      </View>
    </SheetLayout>
  );
}

const createStyles = ({ space }: Theme) =>
  StyleSheet.create({
    actions: { gap: space.s, paddingTop: space.l },
  });

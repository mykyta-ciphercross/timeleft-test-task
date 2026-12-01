import { router } from 'expo-router';
import { useCallback, useMemo } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { EventCard } from '@/features/events/components/EventCard';
import { EventListSkeleton } from '@/features/events/components/EventCardSkeleton';
import { EventsErrorState } from '@/features/events/components/EventsErrorState';
import type { EventView } from '@/features/events/domain/types';
import { useEventViews } from '@/features/events/hooks/useEventViews';
import { Screen, StateView, Text, useThemedStyles, type Theme } from '@/shared/ui';

/** Dated events by time (ascending or descending), undated ones always last. */
const byTime = (direction: 1 | -1) => (a: EventView, b: EventView) => {
  if (!a.startsAt || !b.startsAt) return Number(!a.startsAt) - Number(!b.startsAt);
  return direction * (a.startsAt.getTime() - b.startsAt.getTime());
};

/** Upcoming bookings soonest first, then past ones most recent first. */
export function orderBookings(views: readonly EventView[]) {
  const mine = views.filter((e) => e.isMine);
  const isOver = (e: EventView) => e.status === 'past' || e.status === 'cancelled';
  return {
    upcoming: mine.filter((e) => !isOver(e)).sort(byTime(1)),
    past: mine.filter(isOver).sort(byTime(-1)),
  };
}

/**
 * My bookings tab (D11). Bookings whose event is no longer in the API response stay saved
 * but aren't shown (trade-off in the README).
 */
export function BookingsScreen() {
  const styles = useThemedStyles(createStyles);
  const { query, views, now } = useEventViews();
  const { upcoming, past } = useMemo(() => orderBookings(views ?? []), [views]);

  const open = useCallback((event: EventView) => {
    router.push({ pathname: '/event/[key]', params: { key: event.key } });
  }, []);

  let body: React.ReactNode;
  if (!views && query.isError) {
    body = <EventsErrorState error={query.error} onRetry={() => query.refetch()} />;
  } else if (!views) {
    body = <EventListSkeleton count={2} />;
  } else if (upcoming.length + past.length === 0) {
    body = (
      <StateView
        emoji="🎟️"
        title="No bookings yet"
        message="Book a dinner, a drink or a run and it will show up here."
        actionLabel="Discover events"
        onAction={() => router.navigate('/')}
        testID="bookings-empty"
      />
    );
  } else {
    body = (
      <>
        {upcoming.length > 0 ? (
          <Section title="Coming up">
            {upcoming.map((e) => (
              <EventCard key={e.key} event={e} now={now} showCity onPress={open} />
            ))}
          </Section>
        ) : null}
        {past.length > 0 ? (
          <Section title="Past">
            {past.map((e) => (
              <EventCard key={e.key} event={e} now={now} showCity onPress={open} />
            ))}
          </Section>
        ) : null}
      </>
    );
  }

  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.content}>
        <Text variant="display" accessibilityRole="header" style={styles.title}>
          My bookings
        </Text>
        {body}
      </ScrollView>
    </Screen>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  const styles = useThemedStyles(createStyles);
  return (
    <View style={styles.section}>
      <Text variant="section" accessibilityRole="header">
        {title}
      </Text>
      {children}
    </View>
  );
}

const createStyles = ({ size, space }: Theme) =>
  StyleSheet.create({
    content: { paddingHorizontal: size.screenGutter, paddingBottom: space.xxl, gap: space.xxl },
    title: { paddingTop: space.xl },
    section: { gap: size.cardGap },
  });

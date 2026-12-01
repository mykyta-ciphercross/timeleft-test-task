import { FlashList } from '@shopify/flash-list';
import { router } from 'expo-router';
import { useCallback, useMemo } from 'react';
import { StyleSheet, View } from 'react-native';

import { Screen, StateView, Text, useThemedStyles, type Theme } from '@/shared/ui';

import { EventCard } from '../components/EventCard';
import { EventListSkeleton } from '../components/EventCardSkeleton';
import { EventsErrorBanner, EventsErrorState } from '../components/EventsErrorState';
import type { EventView } from '../domain/types';
import { useEventViews, useManualRefresh } from '../hooks/useEventViews';
import { rankEvents } from '../selectors/rank';
import { DEFAULT_STATUSES, matchesStatuses } from '../selectors/status';

const keyExtractor = (event: EventView) => event.key;

export function DiscoverScreen() {
  const styles = useThemedStyles(createStyles);
  const { query, views, now } = useEventViews();
  const { refreshing, onRefresh } = useManualRefresh(query.refetch);

  const events = useMemo(
    () =>
      views
        ? rankEvents(
            views.filter((e) => matchesStatuses(e, DEFAULT_STATUSES)),
            'soonest',
          )
        : [],
    [views],
  );

  const openEvent = useCallback((event: EventView) => {
    router.push({ pathname: '/event/[key]', params: { key: event.key } });
  }, []);

  const renderItem = useCallback(
    ({ item }: { item: EventView }) => (
      <EventCard event={item} now={now} showCity onPress={openEvent} />
    ),
    [now, openEvent],
  );

  const hasData = query.data !== undefined;
  // §5.8: with cached data an error is a banner; without data it's the full-screen state.
  const showBanner = hasData && query.isError && !query.isFetching;

  const header = (
    <View style={styles.header}>
      <Text variant="callout">Hi there 👋</Text>
      <View>
        <Text variant="display" accessibilityRole="header">
          Meet people
        </Text>
        <Text variant="display" color="serifMuted">
          everywhere
        </Text>
      </View>
      {showBanner ? (
        <EventsErrorBanner error={query.error} onRetry={() => query.refetch()} />
      ) : null}
      {hasData ? <Text variant="section">Upcoming events</Text> : null}
    </View>
  );

  let empty: React.ReactElement;
  if (!hasData && query.isError) {
    empty = <EventsErrorState error={query.error} onRetry={() => query.refetch()} />;
  } else if (!hasData) {
    empty = <EventListSkeleton />;
  } else {
    empty = (
      <StateView
        emoji="🗓️"
        title="No upcoming events"
        message="Pull down to check for new ones."
        testID="events-empty"
      />
    );
  }

  return (
    <Screen>
      <FlashList
        data={events}
        renderItem={renderItem}
        keyExtractor={keyExtractor}
        ListHeaderComponent={header}
        ListEmptyComponent={empty}
        ItemSeparatorComponent={Separator}
        contentContainerStyle={styles.content}
        refreshing={refreshing}
        onRefresh={hasData ? onRefresh : undefined}
        keyboardDismissMode="on-drag"
        testID="discover-list"
      />
    </Screen>
  );
}

function Separator() {
  const styles = useThemedStyles(createStyles);
  return <View style={styles.separator} />;
}

const createStyles = ({ size, space }: Theme) =>
  StyleSheet.create({
    content: { paddingHorizontal: size.screenGutter, paddingBottom: space.xxl },
    header: { gap: space.xxl, paddingTop: space.xl, paddingBottom: space.l },
    separator: { height: size.cardGap },
  });

import { FlashList } from '@shopify/flash-list';
import { router } from 'expo-router';
import { useCallback, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import {
  Button,
  Chip,
  Screen,
  SearchField,
  StateView,
  Text,
  useThemedStyles,
  type Theme,
} from '@/shared/ui';

import { EventCard } from '../components/EventCard';
import { EventListSkeleton } from '../components/EventCardSkeleton';
import { EventsErrorBanner, EventsErrorState } from '../components/EventsErrorState';
import { StatusSummary } from '../components/StatusSummary';
import type { EventView } from '../domain/types';
import { useDiscoverEvents } from '../hooks/useDiscoverEvents';
import { useManualRefresh } from '../hooks/useEventViews';
import { SORT_LABELS } from '../selectors/rank';
import { useDiscoverStore } from '../store/discoverStore';

const keyExtractor = (event: EventView) => event.key;

export function DiscoverScreen() {
  const styles = useThemedStyles(createStyles);
  const [search, setSearch] = useState('');
  const { query, now, events, counts, isNarrowed } = useDiscoverEvents(search);
  const { refreshing, onRefresh } = useManualRefresh(query.refetch);
  const statuses = useDiscoverStore((s) => s.statuses);
  const sort = useDiscoverStore((s) => s.sort);
  const toggleStatus = useDiscoverStore((s) => s.toggleStatus);
  const toggleAllStatuses = useDiscoverStore((s) => s.toggleAllStatuses);
  const showStatus = useDiscoverStore((s) => s.showStatus);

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
  const pastHidden = !statuses.includes('past') && counts.past > 0;

  const header = (
    <View style={styles.header}>
      <View style={styles.intro}>
        <Text variant="callout">Hi there 👋</Text>
        <View>
          <Text variant="display" accessibilityRole="header">
            Meet people
          </Text>
          <Text variant="display" color="serifMuted">
            everywhere
          </Text>
        </View>
      </View>
      <SearchField
        value={search}
        onChangeText={setSearch}
        placeholder="Search type, area or city…"
        accessibilityLabel="Search events by type, area or city"
      />
      {hasData ? (
        <>
          <StatusSummary
            counts={counts}
            selected={statuses}
            onToggle={toggleStatus}
            onToggleAll={toggleAllStatuses}
          />
          <View style={styles.controls}>
            <Chip
              label={SORT_LABELS[sort]}
              icon="sort"
              onPress={() => router.push('/sort')}
              accessibilityLabel={`Sort: ${SORT_LABELS[sort]}. Change sort`}
              testID="sort-chip"
            />
          </View>
        </>
      ) : null}
      {showBanner ? (
        <EventsErrorBanner error={query.error} onRetry={() => query.refetch()} />
      ) : null}
    </View>
  );

  let empty: React.ReactElement;
  if (!hasData && query.isError) {
    empty = <EventsErrorState error={query.error} onRetry={() => query.refetch()} />;
  } else if (!hasData) {
    empty = <EventListSkeleton />;
  } else if (isNarrowed) {
    empty = (
      <StateView
        emoji="🔍"
        title={`No results for “${search.trim()}”`}
        message="Try another type, area or city — typos are fine."
        actionLabel="Clear search"
        onAction={() => setSearch('')}
        testID="events-empty-search"
      />
    );
  } else if (counts.all > 0) {
    empty = (
      <StateView
        emoji="🗂️"
        title="Nothing with this status"
        message="Pick another status above, or show everything."
        actionLabel="Show all"
        onAction={toggleAllStatuses}
        testID="events-empty-status"
      />
    );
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

  const footer =
    hasData && pastHidden && events.length > 0 ? (
      <View style={styles.footer}>
        <Button
          label={`Show past events (${counts.past})`}
          variant="outline"
          fullWidth={false}
          onPress={() => showStatus('past')}
        />
      </View>
    ) : null;

  return (
    <Screen>
      <FlashList
        data={events}
        renderItem={renderItem}
        keyExtractor={keyExtractor}
        ListHeaderComponent={header}
        ListEmptyComponent={empty}
        ListFooterComponent={footer}
        ItemSeparatorComponent={Separator}
        contentContainerStyle={styles.content}
        refreshing={refreshing}
        onRefresh={hasData ? onRefresh : undefined}
        // Filtering replaces the list; keeping the old scroll position would land mid-list.
        maintainVisibleContentPosition={{ disabled: true }}
        keyboardDismissMode="on-drag"
        keyboardShouldPersistTaps="handled"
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
    header: { gap: space.l, paddingTop: space.xl, paddingBottom: space.l },
    intro: { gap: space.xxl, paddingBottom: space.s },
    controls: { flexDirection: 'row', gap: space.s },
    footer: { alignItems: 'center', paddingTop: space.xxl },
    separator: { height: size.cardGap },
  });

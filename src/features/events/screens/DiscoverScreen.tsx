import { FlashList, type FlashListRef } from '@shopify/flash-list';
import { router } from 'expo-router';
import { useCallback, useMemo, useRef } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { KNOWN_CITIES } from '@/features/location/cities';
import {
  Button,
  Chip,
  FadeInView,
  Icon,
  Screen,
  SearchField,
  StateView,
  Text,
  useTheme,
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
import { useOnChange, useResultsTransition } from '../hooks/useResultsTransition';
import { buildFilterOptions, clearSheetFilters } from '../selectors/filters';
import { SORT_LABELS } from '../selectors/rank';
import { useDiscoverStore } from '../store/discoverStore';

const keyExtractor = (event: EventView) => event.key;

export function DiscoverScreen() {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const { query, now, events, counts, isSearching, activeFilters, appliedSearch } =
    useDiscoverEvents();
  const { refreshing, onRefresh } = useManualRefresh(query.refetch);
  const search = useDiscoverStore((s) => s.search);
  const setSearch = useDiscoverStore((s) => s.setSearch);
  const filters = useDiscoverStore((s) => s.filters);
  const setFilters = useDiscoverStore((s) => s.setFilters);
  const statuses = useDiscoverStore((s) => s.statuses);
  const sort = useDiscoverStore((s) => s.sort);
  const toggleStatus = useDiscoverStore((s) => s.toggleStatus);
  const toggleAllStatuses = useDiscoverStore((s) => s.toggleAllStatuses);
  const showStatus = useDiscoverStore((s) => s.showStatus);

  // From the cached data (not `views`, which change every minute); static table as fallback.
  const cityName = useMemo(() => {
    if (filters.cityId === null) return null;
    const fromData = buildFilterOptions(query.data ?? []).cities.find(
      (c) => c.id === filters.cityId,
    );
    return fromData?.name ?? KNOWN_CITIES[filters.cityId]?.name ?? 'your city';
  }, [query.data, filters.cityId]);
  const showCity = filters.cityId === null;

  const openEvent = useCallback((event: EventView) => {
    router.push({ pathname: '/event/[key]', params: { key: event.key } });
  }, []);

  // Results transition: cards fade in whenever what's shown changes (search, filters, status,
  // sort); changing the controls also scrolls back to the top so the new results are in view.
  const listRef = useRef<FlashListRef<EventView>>(null);
  const controlsKey = `${sort}|${statuses.join()}|${JSON.stringify(filters)}`;
  const resultsKey = `${appliedSearch.trim()}|${controlsKey}`;
  const fade = useResultsTransition(resultsKey);
  // New results start at the top, so the fade plays on the first rows, not wherever you were.
  useOnChange(resultsKey, () => listRef.current?.scrollToOffset({ offset: 0, animated: true }));

  const renderItem = useCallback(
    ({ item }: { item: EventView }) => (
      <FadeInView progress={fade}>
        <EventCard event={item} now={now} showCity={showCity} onPress={openEvent} />
      </FadeInView>
    ),
    [fade, now, showCity, openEvent],
  );

  const hasData = query.data !== undefined;
  // §5.8: with cached data an error is a banner; without data it's the full-screen state.
  const showBanner = hasData && query.isError && !query.isFetching;
  const pastHidden = !statuses.includes('past') && counts.past > 0;
  const narrowed = isSearching || activeFilters > 0;

  const header = (
    <View style={styles.header}>
      <View style={styles.intro}>
        <Text variant="callout">Hi there 👋</Text>
        <Pressable
          onPress={() => router.push('/city-picker')}
          accessibilityRole="button"
          accessibilityLabel={`Meet people ${cityName ? `in ${cityName}` : 'everywhere'}. Change city`}
          testID="city-headline"
        >
          <Text variant="display" accessibilityRole="header">
            {cityName ? 'Meet people in' : 'Meet people'}
          </Text>
          <View style={styles.cityRow}>
            <Text variant="display" color="serifMuted">
              {cityName ?? 'everywhere'}
            </Text>
            <Icon name="chevronDown" size={22} color={colors.text.serifMuted} />
          </View>
        </Pressable>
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
              label="Filters"
              icon="filter"
              count={activeFilters || undefined}
              selected={activeFilters > 0}
              onPress={() => router.push('/filters')}
              accessibilityLabel={
                activeFilters ? `Filters, ${activeFilters} active` : 'Filters, none active'
              }
              testID="filters-chip"
            />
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
  } else if (counts.all > 0) {
    // Matches exist, the status chips hide them (e.g. a search whose hits are all past).
    empty = (
      <StateView
        emoji="🗂️"
        title={
          isSearching
            ? `No upcoming results for “${appliedSearch.trim()}”`
            : 'Nothing with this status'
        }
        message="They're in another status — pick it above, or show everything."
        actionLabel="Show all"
        onAction={toggleAllStatuses}
        testID="events-empty-status"
      />
    );
  } else if (isSearching) {
    empty = (
      <StateView
        emoji="🔍"
        title={`No results for “${appliedSearch.trim()}”`}
        message={
          activeFilters > 0
            ? 'Your filters may be hiding results too.'
            : 'Try another type, area or city — typos are fine.'
        }
        actionLabel="Clear search"
        onAction={() => setSearch('')}
        testID="events-empty-search"
      />
    );
  } else if (narrowed) {
    empty = (
      <StateView
        emoji="🧭"
        title="No events match your filters"
        message="Try fewer filters or another time window."
        actionLabel="Clear filters"
        onAction={() => setFilters(clearSheetFilters(filters))}
        testID="events-empty-filters"
      />
    );
  } else {
    empty = (
      <StateView
        emoji="🗓️"
        title={cityName ? `No events in ${cityName} yet` : 'No upcoming events'}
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
        ref={listRef}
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
    cityRow: { flexDirection: 'row', alignItems: 'center', gap: space.xs },
    controls: { flexDirection: 'row', gap: space.s },
    footer: { alignItems: 'center', paddingTop: space.xxl },
    separator: { height: size.cardGap },
  });

import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useMemo } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { cityTimeZone } from '@/features/location/cities';
import { differsFromDeviceTime, formatEventTime } from '@/shared/lib/formatDate';
import { useNow } from '@/shared/lib/useNow';
import {
  Card,
  FillBar,
  Icon,
  RoundButton,
  StateView,
  Text,
  TypeBubble,
  useTheme,
  useThemedStyles,
  type IconName,
  type Theme,
} from '@/shared/ui';

import { useEvent } from '../api/queries';
import { EventsErrorState } from '../components/EventsErrorState';
import type { EventKey, EventView } from '../domain/types';
import { toEventView } from '../domain/view';
import { availabilityLabel, dayLabel, eventBadge, timeLabel } from '../presentation';
import { shareEvent } from '../share';

const NO_BOOKINGS: ReadonlySet<EventKey> = new Set();

/**
 * Event details (§5.5) and the deep-link target (D5, §4.4). States:
 * loading (skeleton — never "not found" while the list loads), list failed (error state),
 * no such event (not available + Discover), or the event.
 */
export function EventDetailsScreen() {
  const { key } = useLocalSearchParams<{ key: string }>();
  const param = key ? decodeURIComponent(key) : undefined;
  const query = useEvent(param);
  const now = useNow();

  const view = useMemo(
    () => (query.data ? toEventView(query.data, now, NO_BOOKINGS) : null),
    [query.data, now],
  );

  if (query.data === undefined) {
    return (
      <Frame title="">
        {query.isError ? (
          <EventsErrorState error={query.error} onRetry={() => query.refetch()} />
        ) : (
          <DetailsSkeleton />
        )}
      </Frame>
    );
  }

  if (!view) {
    return (
      <Frame title="">
        <StateView
          emoji="🍽️"
          title="Oops, this event isn't available"
          message="It may have been removed, or the link is wrong. There are plenty of others to discover."
          actionLabel="Discover events"
          onAction={() => router.replace('/')}
          testID="event-not-found"
        />
      </Frame>
    );
  }

  return <EventDetails event={view} now={now} />;
}

function Frame({
  title,
  children,
  headerRight,
}: {
  title: string;
  children: React.ReactNode;
  headerRight?: () => React.ReactNode;
}) {
  const styles = useThemedStyles(createStyles);
  return (
    <View style={styles.root}>
      <Stack.Screen options={{ title, headerRight }} />
      {children}
    </View>
  );
}

function EventDetails({ event, now }: { event: EventView; now: Date }) {
  const theme = useTheme();
  const styles = useThemedStyles(createStyles);
  const insets = useSafeAreaInsets();
  const badge = eventBadge(event);
  const zone = cityTimeZone(event.location?.cityId);
  const showCityTime = !!event.startsAt && !!zone && differsFromDeviceTime(event.startsAt, zone);
  const { availability } = event;
  const place = [event.location?.zoneName, event.location?.cityName].filter(Boolean).join(', ');

  return (
    <Frame
      title={event.typeLabel}
      headerRight={() => (
        <RoundButton
          icon="share"
          accessibilityLabel="Share event"
          onPress={() => shareEvent(event, now)}
          testID="share-event"
        />
      )}
    >
      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 120 }]}>
        <View style={styles.hero}>
          <TypeBubble tone={event.tone} size="large" />
          <Text variant="title" accessibilityRole="header">
            {event.typeLabel} {place ? `in ${place}` : ''}
          </Text>
          {badge ? (
            <Text variant="caption" color="secondary" testID="details-badge">
              {badge.label}
            </Text>
          ) : null}
        </View>

        <Card style={styles.card}>
          <InfoRow icon="calendar" testID="details-when">
            <Text variant="bodyStrong">
              {event.startsAt
                ? `${dayLabel(event, now)} · ${timeLabel(event)}`
                : 'Date to be announced'}
            </Text>
            {showCityTime && event.startsAt ? (
              <Text variant="meta" color="secondary">
                {formatEventTime(event.startsAt, { timeZone: zone })} in {event.location?.cityName}{' '}
                (local time)
              </Text>
            ) : null}
          </InfoRow>

          <InfoRow icon="location">
            <Text variant="bodyStrong">{event.location?.zoneName ?? 'Area to be announced'}</Text>
            <Text variant="meta" color="secondary">
              {[event.location?.cityName, event.location?.countryName].filter(Boolean).join(', ') ||
                'Location to be announced'}
            </Text>
          </InfoRow>

          <InfoRow icon="people" testID="details-availability">
            <Text variant="bodyStrong">
              {event.status === 'cancelled'
                ? 'This event was cancelled'
                : availabilityLabel(availability)}
            </Text>
            {event.effectiveBooked !== null && event.capacity !== null ? (
              <Text variant="meta" color="secondary">
                {event.effectiveBooked} / {event.capacity} booked
              </Text>
            ) : null}
            {'fill' in availability && event.status !== 'cancelled' ? (
              <View style={styles.bar}>
                <FillBar
                  value={availability.fill}
                  color={theme.colors.tone[event.tone].fg}
                  height={8}
                />
              </View>
            ) : null}
          </InfoRow>
        </Card>
      </ScrollView>
    </Frame>
  );
}

function InfoRow({
  icon,
  children,
  testID,
}: {
  icon: IconName;
  children: React.ReactNode;
  testID?: string;
}) {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  return (
    <View style={styles.row} testID={testID} accessible>
      <Icon name={icon} size={20} color={colors.text.secondary} />
      <View style={styles.rowText}>{children}</View>
    </View>
  );
}

function DetailsSkeleton() {
  const styles = useThemedStyles(createStyles);
  return (
    <View
      style={styles.content}
      accessibilityLabel="Loading event"
      accessible
      testID="details-loading"
    >
      <View style={styles.hero}>
        <View style={styles.skeletonBubble} />
        <View style={[styles.skeletonLine, { width: '70%', height: 28 }]} />
      </View>
      <View style={[styles.skeletonCard]} />
    </View>
  );
}

const createStyles = ({ colors, radius, size, space }: Theme) =>
  StyleSheet.create({
    root: { flex: 1, backgroundColor: colors.bg.canvas },
    content: { padding: size.screenGutter, gap: space.xxl },
    hero: { alignItems: 'flex-start', gap: space.m, paddingTop: space.s },
    card: { gap: space.xl },
    row: { flexDirection: 'row', gap: space.m, alignItems: 'flex-start' },
    rowText: { flex: 1, gap: 2 },
    bar: { marginTop: space.s },
    skeletonBubble: {
      width: size.typeBubbleLarge,
      height: size.typeBubbleLarge,
      borderRadius: size.typeBubbleLarge / 2,
      backgroundColor: colors.bg.track,
    },
    skeletonLine: { borderRadius: 8, backgroundColor: colors.bg.track },
    skeletonCard: { height: 220, borderRadius: radius.card, backgroundColor: colors.bg.surface },
  });

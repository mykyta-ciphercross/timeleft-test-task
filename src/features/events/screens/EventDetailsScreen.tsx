import * as Haptics from 'expo-haptics';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useCallback, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useBookedKeys, useBookingsStore } from '@/features/bookings/store/bookingsStore';
import { cityTimeZone } from '@/features/location/cities';
import { differsFromDeviceTime, formatEventTime } from '@/shared/lib/formatDate';
import { useNow } from '@/shared/lib/useNow';
import {
  Button,
  Card,
  Confetti,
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
import type { EventView } from '../domain/types';
import { toEventView } from '../domain/view';
import {
  availabilityLabel,
  bookingBlockerMessage,
  dayLabel,
  eventBadge,
  timeLabel,
} from '../presentation';
import { shareEvent } from '../share';

/** Router params arrive decoded; a second decode must never crash on a stray "%". */
export function safeDecode(value: string): string {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

/**
 * Event details (§5.5) and the deep-link target (D5, §4.4). States:
 * loading (skeleton — never "not found" while the list loads), list failed (error state),
 * no such event (not available + Discover), or the event with its booking bar (D9, D16).
 */
export function EventDetailsScreen() {
  const { key } = useLocalSearchParams<{ key: string }>();
  const param = key ? safeDecode(key) : undefined;
  const query = useEvent(param);
  const now = useNow();
  const bookedKeys = useBookedKeys();

  const view = useMemo(
    () => (query.data ? toEventView(query.data, now, bookedKeys) : null),
    [query.data, now, bookedKeys],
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
  const book = useBookingsStore((s) => s.book);
  const [burst, setBurst] = useState(0);
  const badge = eventBadge(event);
  const zone = cityTimeZone(event.location?.cityId);
  const showCityTime = !!event.startsAt && !!zone && differsFromDeviceTime(event.startsAt, zone);
  const { availability } = event;
  const place = [event.location?.zoneName, event.location?.cityName].filter(Boolean).join(', ');

  // Stable header button: `now` ticks every minute and must not reset the header each time.
  const latest = useRef({ event, now });
  useLayoutEffect(() => {
    latest.current = { event, now };
  });
  const headerRight = useCallback(
    () => (
      <RoundButton
        icon="share"
        accessibilityLabel="Share event"
        // Share sheet failures (e.g. no target on some Android setups) are not worth an error UI.
        onPress={() => shareEvent(latest.current.event, latest.current.now).catch(() => {})}
        testID="share-event"
      />
    ),
    [],
  );

  const onBook = () => {
    book(event.key);
    setBurst((b) => b + 1);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
  };

  return (
    <Frame title={event.typeLabel} headerRight={headerRight}>
      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 140 }]}>
        <View style={styles.hero}>
          <TypeBubble tone={event.tone} size="large" />
          <Text variant="title" accessibilityRole="header">
            {event.typeLabel}
            {place ? ` in ${place}` : ''}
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
              <Text variant="meta" color="secondary" testID="details-city-time">
                {formatEventTime(event.startsAt, { timeZone: zone })} in {event.location?.cityName}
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
              <Text variant="meta" color="secondary" testID="details-booked">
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

      <BookingBar event={event} onBook={onBook} bottomInset={insets.bottom} />
      <Confetti burstKey={burst} extraColor={theme.colors.tone[event.tone].fg} />
    </Frame>
  );
}

/** Fixed bottom CTA (design-system §4.3): Book · Going ✓ + Manage · disabled with a reason. */
function BookingBar({
  event,
  onBook,
  bottomInset,
}: {
  event: EventView;
  onBook: () => void;
  bottomInset: number;
}) {
  const styles = useThemedStyles(createStyles);
  const blocker = event.bookingBlocker;

  return (
    <View style={[styles.bookingBar, { paddingBottom: Math.max(bottomInset, 16) }]}>
      {event.isMine ? (
        <View style={styles.bookingRow}>
          {/* A status, not a control: no dead button for screen readers. */}
          <View
            style={styles.goingPill}
            accessible
            accessibilityLabel={event.status === 'past' ? 'You went to this event' : "You're going"}
            testID="going"
          >
            <Text variant="bodyStrong">{event.status === 'past' ? 'You went ✓' : 'Going ✓'}</Text>
          </View>
          {event.status !== 'past' ? (
            <Button
              label="Manage"
              variant="text"
              onPress={() =>
                router.push({ pathname: '/manage-booking', params: { key: event.key } })
              }
              accessibilityHint="Opens booking options"
              testID="manage-booking"
            />
          ) : null}
        </View>
      ) : (
        <>
          <Button
            label="Book"
            onPress={onBook}
            disabled={blocker !== null}
            accessibilityHint={blocker ? bookingBlockerMessage[blocker] : 'Reserves a spot for you'}
            testID="book"
          />
          {blocker ? (
            <Text
              variant="meta"
              color="secondary"
              align="center"
              testID="book-blocker"
              accessibilityElementsHidden
              importantForAccessibility="no"
            >
              {bookingBlockerMessage[blocker]}
            </Text>
          ) : null}
        </>
      )}
    </View>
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

const createStyles = ({ colors, radius, size, space, elevation }: Theme) =>
  StyleSheet.create({
    root: { flex: 1, backgroundColor: colors.bg.canvas },
    content: { padding: size.screenGutter, gap: space.xxl },
    hero: { alignItems: 'flex-start', gap: space.m, paddingTop: space.s },
    card: { gap: space.xl },
    row: { flexDirection: 'row', gap: space.m, alignItems: 'flex-start' },
    rowText: { flex: 1, gap: 2 },
    bar: { marginTop: space.s },
    bookingBar: {
      position: 'absolute',
      left: 0,
      right: 0,
      bottom: 0,
      gap: space.s,
      paddingHorizontal: size.screenGutter,
      paddingTop: space.m,
      backgroundColor: colors.bg.canvas,
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: colors.border.hairline,
      ...elevation.floating,
    },
    bookingRow: { flexDirection: 'row', alignItems: 'center', gap: space.s },
    goingPill: {
      flex: 1,
      minHeight: size.primaryButton,
      borderRadius: radius.pill,
      borderWidth: 1.5,
      borderColor: colors.border.strong,
      backgroundColor: colors.bg.surface,
      alignItems: 'center',
      justifyContent: 'center',
    },
    skeletonBubble: {
      width: size.typeBubbleLarge,
      height: size.typeBubbleLarge,
      borderRadius: size.typeBubbleLarge / 2,
      backgroundColor: colors.bg.track,
    },
    skeletonLine: { borderRadius: 8, backgroundColor: colors.bg.track },
    skeletonCard: { height: 220, borderRadius: radius.card, backgroundColor: colors.bg.surface },
  });

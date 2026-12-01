import { memo } from 'react';
import { StyleSheet, View } from 'react-native';

import {
  fontFamily,
  FillBar,
  PressableScale,
  RoundButton,
  Text,
  TypeBubble,
  useTheme,
  useThemedStyles,
  type Theme,
} from '@/shared/ui';

import type { EventView } from '../domain/types';
import {
  availabilityLabel,
  dayLabel,
  eventAccessibilityLabel,
  eventBadge,
  locationLabel,
  timeLabel,
  type BadgeTone,
} from '../presentation';

export interface EventCardProps {
  event: EventView;
  now: Date;
  /** Add the city to the location line (when browsing all cities). */
  showCity: boolean;
  onPress: (event: EventView) => void;
}

/** Timeleft-style event card (design-system §4.2). Memoised: lists can hold 1,000+ of these. */
export const EventCard = memo(function EventCard({
  event,
  now,
  showCity,
  onPress,
}: EventCardProps) {
  const theme = useTheme();
  const styles = useThemedStyles(createStyles);
  const badge = eventBadge(event);
  const time = timeLabel(event);
  const dimmed = event.status === 'cancelled' || event.status === 'past';
  const showAvailability = event.status !== 'cancelled';
  const { availability } = event;

  return (
    <PressableScale
      onPress={() => onPress(event)}
      accessibilityRole="button"
      accessibilityLabel={eventAccessibilityLabel(event, now)}
      accessibilityHint="Opens event details"
      style={styles.card}
      testID={`event-card-${event.key}`}
    >
      {/* Past/cancelled: dim only decorative parts — text keeps full contrast (AA). */}
      <View style={dimmed && styles.dimmed}>
        <TypeBubble tone={event.tone} />
      </View>
      <View style={styles.body}>
        <Text variant="body">
          {event.typeLabel} · {locationLabel(event, showCity)}
        </Text>
        <Text variant="bodyStrong">{dayLabel(event, now)}</Text>
        <Text variant="meta" color="secondary">
          {time}
          {time && showAvailability ? ' · ' : ''}
          {showAvailability ? (
            <Text
              variant="meta"
              color={availability.kind === 'almostFull' ? 'almostFull' : 'secondary'}
              style={availability.kind === 'full' ? styles.full : undefined}
            >
              {availabilityLabel(availability)}
            </Text>
          ) : null}
        </Text>
        {showAvailability && 'fill' in availability ? (
          <View style={[styles.bar, dimmed && styles.dimmed]}>
            <FillBar value={availability.fill} color={theme.colors.tone[event.tone].fg} />
          </View>
        ) : null}
      </View>
      {badge ? (
        <Badge label={badge.label} tone={badge.tone} />
      ) : (
        // Decorative affordance: the whole card is the button and carries the spoken label.
        <RoundButton icon="arrowRight" variant="dark" accessibilityLabel="Open" />
      )}
    </PressableScale>
  );
});

function Badge({ label, tone }: { label: string; tone: BadgeTone }) {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const isMine = tone === 'mine';
  return (
    <View style={[styles.badge, isMine && styles.badgeMine]}>
      {tone === 'live' ? <View style={styles.liveDot} /> : null}
      <Text
        variant="caption"
        style={{
          color: isMine
            ? colors.action.onPrimary
            : tone === 'live'
              ? colors.text.primary
              : colors.text.primary, // secondary on track is 4.48:1, just under AA
        }}
      >
        {label}
      </Text>
    </View>
  );
}

const createStyles = ({ colors, radius, size, space }: Theme) =>
  StyleSheet.create({
    card: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: space.m,
      minHeight: size.eventCardMinHeight,
      padding: size.cardPadding,
      borderRadius: radius.card,
      backgroundColor: colors.bg.surface,
    },
    dimmed: { opacity: 0.45 },
    body: { flex: 1, gap: 2 },
    bar: { marginTop: space.s, maxWidth: 180 },
    full: { color: colors.text.primary, fontFamily: fontFamily.sansSemiBold },
    badge: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: space.xs,
      alignSelf: 'center',
      borderRadius: radius.pill,
      paddingHorizontal: space.s + 2,
      paddingVertical: space.xs,
      backgroundColor: colors.bg.track,
    },
    badgeMine: { backgroundColor: colors.action.primary },
    liveDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: colors.status.live },
  });

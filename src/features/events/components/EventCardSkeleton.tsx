import { StyleSheet, View } from 'react-native';

import { useThemedStyles, type Theme } from '@/shared/ui';

/** Placeholder with the same footprint as EventCard, shown on first load. */
export function EventCardSkeleton() {
  const styles = useThemedStyles(createStyles);
  return (
    <View
      style={styles.card}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <View style={styles.bubble} />
      <View style={styles.body}>
        <View style={[styles.line, { width: '55%' }]} />
        <View style={[styles.line, { width: '70%' }]} />
        <View style={[styles.line, { width: '40%' }]} />
      </View>
    </View>
  );
}

export function EventListSkeleton({ count = 6 }: { count?: number }) {
  const styles = useThemedStyles(createStyles);
  return (
    <View style={styles.list} accessibilityLabel="Loading events" accessible>
      {Array.from({ length: count }, (_, i) => (
        <EventCardSkeleton key={i} />
      ))}
    </View>
  );
}

const createStyles = ({ colors, radius, size, space }: Theme) =>
  StyleSheet.create({
    list: { gap: size.cardGap },
    card: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: space.m,
      minHeight: size.eventCardMinHeight,
      padding: size.cardPadding,
      borderRadius: radius.card,
      backgroundColor: colors.bg.surface,
    },
    bubble: {
      width: size.typeBubble,
      height: size.typeBubble,
      borderRadius: size.typeBubble / 2,
      backgroundColor: colors.bg.track,
    },
    body: { flex: 1, gap: space.s },
    line: { height: 12, borderRadius: 6, backgroundColor: colors.bg.track },
  });

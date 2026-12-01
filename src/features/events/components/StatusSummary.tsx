import { ScrollView, StyleSheet } from 'react-native';

import { Chip, useThemedStyles, type Theme } from '@/shared/ui';

import { ALL_STATUSES, isAllStatuses, STATUS_LABELS, type StatusFilter } from '../selectors/status';
import type { StatusCounts } from '../selectors/summary';

export interface StatusSummaryProps {
  counts: StatusCounts;
  selected: readonly StatusFilter[];
  onToggle: (status: StatusFilter) => void;
  onToggleAll: () => void;
}

/**
 * The brief's "lightweight summary of event statuses" — one line of chips that are also the
 * status filter (D3). See `visibleStatuses` for which chips show.
 */
export function StatusSummary({ counts, selected, onToggle, onToggleAll }: StatusSummaryProps) {
  const styles = useThemedStyles(createStyles);
  const all = isAllStatuses(selected);
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.row}
      accessibilityLabel="Event status summary"
      testID="status-summary"
    >
      <Chip
        label="All"
        count={counts.all}
        selected={all}
        onPress={onToggleAll}
        accessibilityLabel={`All events, ${counts.all}`}
      />
      {visibleStatuses(counts, selected, all).map((status) => (
        <Chip
          key={status}
          label={STATUS_LABELS[status]}
          count={counts[status]}
          selected={!all && selected.includes(status)}
          onPress={() => onToggle(status)}
          testID={`status-chip-${status}`}
        />
      ))}
    </ScrollView>
  );
}

/**
 * Zero-count chips are hidden (Upcoming always shows). If that would leave no visible chip
 * looking selected, the selected ones are shown anyway so the state never becomes invisible.
 */
export function visibleStatuses(
  counts: StatusCounts,
  selected: readonly StatusFilter[],
  all: boolean,
): StatusFilter[] {
  const visible = ALL_STATUSES.filter((s) => counts[s] > 0 || s === 'upcoming');
  if (all || visible.some((s) => selected.includes(s))) return visible;
  return ALL_STATUSES.filter((s) => visible.includes(s) || selected.includes(s));
}

const createStyles = ({ space }: Theme) =>
  StyleSheet.create({
    row: { gap: space.s, paddingVertical: 2 },
  });

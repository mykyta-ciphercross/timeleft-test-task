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
 * status filter (D3). Chips with a zero count are hidden (Upcoming always shows).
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
      {ALL_STATUSES.filter((s) => counts[s] > 0 || s === 'upcoming').map((status) => (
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

const createStyles = ({ space }: Theme) =>
  StyleSheet.create({
    row: { gap: space.s, paddingVertical: 2 },
  });

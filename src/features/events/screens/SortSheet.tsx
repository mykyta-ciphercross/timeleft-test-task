import { router } from 'expo-router';

import { OptionRow, SheetLayout } from '@/shared/ui';

import { SORT_LABELS, type SortOption } from '../selectors/rank';
import { useDiscoverStore } from '../store/discoverStore';

const OPTIONS: { value: SortOption; detail: string }[] = [
  { value: 'soonest', detail: 'Earliest date first' },
  { value: 'popular', detail: 'Fullest events first' },
  { value: 'spotsLeft', detail: 'Most free seats first' },
];

/** Sort bottom sheet (D13): tapping an option applies it and closes; swipe down cancels. */
export function SortSheet() {
  const sort = useDiscoverStore((s) => s.sort);
  const setSort = useDiscoverStore((s) => s.setSort);

  return (
    <SheetLayout title="Sort events">
      {OPTIONS.map(({ value, detail }) => (
        <OptionRow
          key={value}
          label={SORT_LABELS[value]}
          detail={detail}
          selected={sort === value}
          onPress={() => {
            setSort(value);
            if (router.canGoBack()) router.back();
          }}
          testID={`sort-${value}`}
        />
      ))}
    </SheetLayout>
  );
}

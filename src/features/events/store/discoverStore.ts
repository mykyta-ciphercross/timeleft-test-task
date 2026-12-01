import { create } from 'zustand';

import type { SortOption } from '../selectors/rank';
import {
  ALL_STATUSES,
  DEFAULT_STATUSES,
  isAllStatuses,
  toggleStatus,
  type StatusFilter,
} from '../selectors/status';

/**
 * Applied Discover state shared by the screen and its sheets (§4.3). Not persisted:
 * a fresh launch starts from the defaults. Search text stays local to the screen.
 */
interface DiscoverState {
  statuses: StatusFilter[];
  sort: SortOption;
  toggleStatus: (status: StatusFilter) => void;
  /** "All" chip: select everything, or back to the default when everything is selected. */
  toggleAllStatuses: () => void;
  showStatus: (status: StatusFilter) => void;
  setSort: (sort: SortOption) => void;
  reset: () => void;
}

const initial = { statuses: [...DEFAULT_STATUSES], sort: 'soonest' as SortOption };

export const useDiscoverStore = create<DiscoverState>()((set) => ({
  ...initial,
  toggleStatus: (status) => set((s) => ({ statuses: toggleStatus(s.statuses, status) })),
  toggleAllStatuses: () =>
    set((s) => ({
      statuses: isAllStatuses(s.statuses) ? [...DEFAULT_STATUSES] : [...ALL_STATUSES],
    })),
  showStatus: (status) =>
    set((s) => (s.statuses.includes(status) ? s : { statuses: toggleStatus(s.statuses, status) })),
  setSort: (sort) => set({ sort }),
  reset: () => set(initial),
}));

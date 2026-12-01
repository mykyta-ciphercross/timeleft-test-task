import { create } from 'zustand';

import { NO_FILTERS, type EventFilters } from '../selectors/filters';
import type { SortOption } from '../selectors/rank';
import {
  ALL_STATUSES,
  DEFAULT_STATUSES,
  isAllStatuses,
  toggleStatus,
  type StatusFilter,
} from '../selectors/status';

/**
 * Applied Discover state shared by the screen and its sheets (§4.3). Not persisted here:
 * a fresh launch starts from the defaults; the city is restored by the location feature (M8).
 */
interface DiscoverState {
  search: string;
  filters: EventFilters;
  statuses: StatusFilter[];
  sort: SortOption;
  setSearch: (search: string) => void;
  /** Apply from the filter sheet (draft → applied). */
  setFilters: (filters: EventFilters) => void;
  /** City from the headline picker / location. Clears areas of the previous city. */
  setCity: (cityId: number | null) => void;
  toggleStatus: (status: StatusFilter) => void;
  /** "All" chip: select everything, or back to the default when everything is selected. */
  toggleAllStatuses: () => void;
  showStatus: (status: StatusFilter) => void;
  setSort: (sort: SortOption) => void;
  reset: () => void;
}

const initial = {
  search: '',
  filters: NO_FILTERS,
  statuses: [...DEFAULT_STATUSES],
  sort: 'soonest' as SortOption,
};

export const useDiscoverStore = create<DiscoverState>()((set) => ({
  ...initial,
  setSearch: (search) => set({ search }),
  setFilters: (filters) => set({ filters }),
  setCity: (cityId) =>
    set((s) =>
      s.filters.cityId === cityId ? s : { filters: { ...s.filters, cityId, zoneIds: [] } },
    ),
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

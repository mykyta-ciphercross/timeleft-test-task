import { create } from 'zustand';
import { persist } from 'zustand/middleware';

import { persistStorage } from '@/shared/lib/storage';

import { NO_FILTERS, type EventFilters } from '../selectors/filters';
import type { SortOption } from '../selectors/rank';
import {
  ALL_STATUSES,
  DEFAULT_STATUSES,
  isAllStatuses,
  toggleStatus,
  type StatusFilter,
} from '../selectors/status';

/** Where the current city came from (D8): shown in Settings, and GPS may override 'gps'/'default'. */
export type CitySource = 'gps' | 'manual' | 'default';

/**
 * Applied Discover state shared by the screen and its sheets (§4.3).
 * Only the city (and where it came from) is saved — search, sheet filters, statuses and sort
 * start fresh on each launch.
 */
interface DiscoverState {
  search: string;
  filters: EventFilters;
  citySource: CitySource | null;
  statuses: StatusFilter[];
  sort: SortOption;
  setSearch: (search: string) => void;
  /** Apply from the filter sheet (draft → applied). A changed city counts as a manual choice. */
  setFilters: (filters: EventFilters) => void;
  /** City from the headline picker, onboarding or GPS. Clears areas of the previous city. */
  setCity: (cityId: number | null, source?: CitySource) => void;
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
  citySource: null as CitySource | null,
  statuses: [...DEFAULT_STATUSES],
  sort: 'soonest' as SortOption,
};

export const useDiscoverStore = create<DiscoverState>()(
  persist(
    (set) => ({
      ...initial,
      setSearch: (search) => set({ search }),
      setFilters: (filters) =>
        set((s) => ({
          filters,
          citySource: filters.cityId === s.filters.cityId ? s.citySource : 'manual',
        })),
      setCity: (cityId, source = 'manual') =>
        set((s) =>
          s.filters.cityId === cityId && s.citySource === source
            ? s
            : {
                filters:
                  s.filters.cityId === cityId ? s.filters : { ...s.filters, cityId, zoneIds: [] },
                citySource: source,
              },
        ),
      toggleStatus: (status) => set((s) => ({ statuses: toggleStatus(s.statuses, status) })),
      toggleAllStatuses: () =>
        set((s) => ({
          statuses: isAllStatuses(s.statuses) ? [...DEFAULT_STATUSES] : [...ALL_STATUSES],
        })),
      showStatus: (status) =>
        set((s) =>
          s.statuses.includes(status) ? s : { statuses: toggleStatus(s.statuses, status) },
        ),
      setSort: (sort) => set({ sort }),
      reset: () => set(initial),
    }),
    {
      name: 'discover/v1',
      storage: persistStorage,
      version: 1,
      partialize: (s) => ({
        filters: { ...NO_FILTERS, cityId: s.filters.cityId },
        citySource: s.citySource,
      }),
    },
  ),
);

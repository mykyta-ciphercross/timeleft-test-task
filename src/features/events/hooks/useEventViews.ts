import { useCallback, useMemo, useState } from 'react';

import { useNow } from '@/shared/lib/useNow';

import { useEvents } from '../api/queries';
import type { EventKey, EventView } from '../domain/types';
import { toEventView } from '../domain/view';

const NO_BOOKINGS: ReadonlySet<EventKey> = new Set();

/**
 * Cached events + time + bookings → views. Status and availability are derived here, never
 * stored, so they follow `now` and bookings without touching the cache (§4.1).
 */
export function useEventViews(bookedKeys: ReadonlySet<EventKey> = NO_BOOKINGS) {
  const query = useEvents();
  const now = useNow();
  const views = useMemo<EventView[] | undefined>(
    () => query.data?.map((event) => toEventView(event, now, bookedKeys)),
    [query.data, now, bookedKeys],
  );
  return { query, views, now };
}

/**
 * Pull-to-refresh spinner state that reflects only refreshes the user started —
 * background refetches (focus, reconnect, staleness) never flash the spinner (§5.2).
 */
export function useManualRefresh(refetch: () => Promise<unknown>) {
  const [refreshing, setRefreshing] = useState(false);
  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await refetch();
    } finally {
      setRefreshing(false);
    }
  }, [refetch]);
  return { refreshing, onRefresh };
}

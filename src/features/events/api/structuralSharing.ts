import type { DiningEvent } from '../domain/types';

/**
 * TanStack's default structural sharing only reuses plain objects and arrays. Our events hold
 * `Date`s, so every refetch (focus, reconnect, staleness) would produce brand-new objects and
 * re-render every card. This keeps the previous object for every event that didn't change,
 * and the previous array when nothing changed at all.
 */
export function shareEvents(previous: unknown, next: DiningEvent[]): DiningEvent[] {
  if (!Array.isArray(previous)) return next;
  const before = new Map((previous as DiningEvent[]).map((e) => [e.key, e]));

  let allSame = previous.length === next.length;
  const shared = next.map((event, index) => {
    const old = before.get(event.key);
    const reuse = old && eventsEqual(old, event) ? old : event;
    if (reuse !== previous[index]) allSame = false;
    return reuse;
  });
  return allSame ? (previous as DiningEvent[]) : shared;
}

export function eventsEqual(a: DiningEvent, b: DiningEvent): boolean {
  return (
    a.key === b.key &&
    a.type === b.type &&
    a.typeLabel === b.typeLabel &&
    a.tone === b.tone &&
    (a.startsAt?.getTime() ?? null) === (b.startsAt?.getTime() ?? null) &&
    a.booked === b.booked &&
    a.capacity === b.capacity &&
    a.serverStatus === b.serverStatus &&
    a.searchText === b.searchText &&
    a.isIncomplete === b.isIncomplete &&
    a.issues.join() === b.issues.join() &&
    JSON.stringify(a.location) === JSON.stringify(b.location)
  );
}

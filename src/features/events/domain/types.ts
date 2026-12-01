/**
 * Domain model for events. See Task_solution.md §4.2.
 *
 * `DiningEvent` is what we cache: the server data, cleaned once.
 * `EventView` adds what changes over time (status vs `now`, bookings) and is computed per render.
 */

/** `${id}~${zoneId}~${cityId}` — server ids are not unique (evt_219 is two events). D12. */
export type EventKey = string;

/** Visual family; mirrors the UI `TypeTone` tokens. */
export type EventTone = 'dinner' | 'drink' | 'run' | 'other';

export type EventStatus = 'upcoming' | 'live' | 'past' | 'cancelled' | 'unknown';

export type EventIssue =
  | 'type-missing'
  | 'type-unknown'
  | 'date-missing'
  | 'date-invalid'
  | 'location-missing'
  | 'city-missing'
  | 'zone-name-missing'
  | 'booked-missing'
  | 'capacity-invalid'
  | 'over-booked'
  | 'status-missing'
  | 'status-unknown';

export interface EventLocation {
  zoneId: number;
  zoneName: string | null;
  cityId: number | null;
  cityName: string | null;
  countryName: string | null;
}

export interface DiningEvent {
  key: EventKey;
  /** Server id — NOT unique, never use as a React key or lookup on its own. */
  id: string;
  /** Normalised type key: 'dinner' | 'drink' | 'run' | 'brunch' | … | 'event' (unknown). */
  type: string;
  typeLabel: string;
  tone: EventTone;
  startsAt: Date | null;
  location: EventLocation | null;
  booked: number | null;
  capacity: number | null;
  /** Lower-cased server status, kept for logging disagreements only (D2). */
  serverStatus: string | null;
  /** Folded "type zone city country" for search. */
  searchText: string;
  issues: EventIssue[];
  /** Can't be placed by date, location or availability → ranked last (§5.7). */
  isIncomplete: boolean;
}

export type Availability =
  | { kind: 'open' | 'almostFull'; spotsLeft: number; fill: number }
  | { kind: 'full'; spotsLeft: 0; fill: 1 }
  | { kind: 'unknown' };

export type BookingBlocker = 'booked' | 'full' | 'live' | 'past' | 'cancelled' | 'incomplete';

export interface EventView extends DiningEvent {
  status: EventStatus;
  isMine: boolean;
  /** Server `booked` plus our own booking. */
  effectiveBooked: number | null;
  availability: Availability;
  /** `null` = bookable. Otherwise why the Book button is disabled. */
  bookingBlocker: BookingBlocker | null;
}

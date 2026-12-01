/**
 * Runs the whole pipeline over the real API response saved in docs/api-snapshot/
 * and checks it against the independent counts in anomalies.json (produced by
 * scripts/snapshot-events.mjs). If the backend data changes, re-run the script.
 */
import type { DataIssueReport } from '../dataIssues';
import { processEventsResponse } from '../pipeline';
import type { DiningEvent } from '../types';

const raw: unknown[] = require('../../../../../docs/api-snapshot/raw.json');
const anomalies: Record<
  string,
  string[]
> = require('../../../../../docs/api-snapshot/anomalies.json');

// Fetch time recorded in docs/api-snapshot/SUMMARY.md; status anomalies are relative to it.
const FETCHED_AT = new Date('2026-12-01T15:03:05.008Z');

let events: DiningEvent[];
let report: DataIssueReport;

beforeAll(() => {
  events = processEventsResponse(raw, FETCHED_AT, (r) => {
    report = r;
  });
});

const idsWith = (issue: keyof DataIssueReport['issues']) =>
  new Set((report.issues[issue] ?? []).map((key) => key.split('~')[0]));

it('keeps all 1,200 events, none rejected', () => {
  expect(raw).toHaveLength(1200);
  expect(events).toHaveLength(1200);
  expect(report.rejected).toEqual([]);
});

it('gives every event a unique composite key, including both evt_219 events', () => {
  expect(new Set(events.map((e) => e.key)).size).toBe(1200);
  expect(report.duplicateKeys).toEqual([]);
  expect(events.filter((e) => e.id === 'evt_219').map((e) => e.key)).toEqual([
    'evt_219~3~1',
    'evt_219~28~11',
  ]);
});

it.each([
  ['status-missing', 'status_missing'],
  ['type-missing', 'type_missing'],
  ['type-unknown', 'type_unknown'],
  ['date-missing', 'date_missing'],
  ['location-missing', 'zone_missing'],
  ['city-missing', 'city_missing'],
  ['zone-name-missing', 'zone_name_empty'],
  ['booked-missing', 'booked_missing'],
  ['over-booked', 'overbooked'],
  ['capacity-invalid', 'zero_capacity'],
] as const)('flags exactly the %s events listed under %s', (issue, anomaly) => {
  expect(idsWith(issue)).toEqual(new Set(anomalies[anomaly]));
});

it('reports exactly the 18 stale/contradictory server statuses', () => {
  const ids = new Set(report.statusDisagreements.map((d) => d.key.split('~')[0]));
  expect(ids).toEqual(
    new Set([
      ...anomalies.status_upcoming_but_date_passed,
      ...anomalies.status_past_but_date_in_future,
    ]),
  );
});

it('normalises every type to a clean lower-case key', () => {
  const types = new Set(events.map((e) => e.type));
  expect(types).toEqual(new Set(['dinner', 'drink', 'run', 'brunch', 'event']));
});

it('makes every location searchable without accents', () => {
  const searchable = events.map((e) => e.searchText).join(' ');
  for (const word of ['zurich', 'sao paulo', 'krakow', 'malaga', 'malasana', 'presquile']) {
    expect(searchable).toContain(word);
  }
  expect(searchable).not.toMatch(/[^\x20-\x7e]/); // pure ASCII after folding
});

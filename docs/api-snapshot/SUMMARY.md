# API snapshot

- Source: https://cdn.timeleft.com/frontend-tech-test/mobile-events.json
- Fetched: 2026-12-01T15:03:05.008Z
- Server `last-modified`: Wed, 25 Nov 2026 17:49:41 GMT
- Total events: 1200

## By raw `status`

| status | count |
|---|---|
| `upcoming` | 632 |
| `past` | 557 |
| `cancelled` | 4 |
| `missing` | 7 |

## Anomalies (`anomalies.json` lists the ids)

Date-vs-status checks are relative to the fetch time above.

| anomaly | count |
|---|---|
| `status_missing` | 7 |
| `status_upcoming_but_date_passed` | 11 |
| `status_past_but_date_in_future` | 7 |
| `type_missing` | 2 |
| `type_needs_normalisation` | 4 |
| `type_unknown` | 2 |
| `date_missing` | 3 |
| `zone_missing` | 4 |
| `city_missing` | 2 |
| `zone_name_empty` | 2 |
| `booked_missing` | 3 |
| `overbooked` | 4 |
| `zero_capacity` | 3 |
| `duplicate_id` | 1 |

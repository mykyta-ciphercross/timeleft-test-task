#!/usr/bin/env node
// Downloads the events API response and splits it into reviewable files:
//   docs/api-snapshot/raw.json             – untouched response
//   docs/api-snapshot/by-status/<s>.json   – events grouped by raw `status`
//   docs/api-snapshot/anomalies.json       – ids grouped by data problem
//   docs/api-snapshot/SUMMARY.md           – counts at a glance
//
// Usage: node scripts/snapshot-events.mjs
// Analysis-only tooling; not part of the app bundle.

import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

const URL = 'https://cdn.timeleft.com/frontend-tech-test/mobile-events.json';
const OUT = join(import.meta.dirname, '..', 'docs', 'api-snapshot');
const KNOWN_TYPES = ['dinner', 'run', 'drink'];

const res = await fetch(URL);
if (!res.ok) throw new Error(`HTTP ${res.status}`);
const lastModified = res.headers.get('last-modified');
const events = await res.json();
const now = new Date();

await mkdir(join(OUT, 'by-status'), { recursive: true });
const write = (file, data) =>
  writeFile(
    join(OUT, file),
    typeof data === 'string' ? data : JSON.stringify(data, null, 2) + '\n',
  );

// --- split by status -------------------------------------------------------
const byStatus = {};
for (const e of events) {
  const key = typeof e.status === 'string' && e.status ? e.status : 'missing';
  (byStatus[key] ??= []).push(e);
}
for (const list of Object.values(byStatus))
  list.sort((a, b) => String(a.date).localeCompare(String(b.date)));

// --- anomalies --------------------------------------------------------------
const anomalies = {
  status_missing: [],
  status_upcoming_but_date_passed: [],
  status_past_but_date_in_future: [],
  type_missing: [],
  type_needs_normalisation: [],
  type_unknown: [],
  date_missing: [],
  zone_missing: [],
  city_missing: [],
  zone_name_empty: [],
  booked_missing: [],
  overbooked: [],
  zero_capacity: [],
  duplicate_id: [],
};
const seen = new Map();
for (const e of events) {
  const id = e.id;
  seen.set(id, (seen.get(id) ?? 0) + 1);
  const date = typeof e.date === 'string' ? new Date(e.date) : null;
  if (!e.status) anomalies.status_missing.push(id);
  if (e.status === 'upcoming' && date && date < now)
    anomalies.status_upcoming_but_date_passed.push(id);
  if (e.status === 'past' && date && date > now) anomalies.status_past_but_date_in_future.push(id);

  const type = typeof e.type === 'string' ? e.type.trim().toLowerCase() : '';
  if (!type) anomalies.type_missing.push(id);
  else if (type !== e.type) anomalies.type_needs_normalisation.push(id);
  if (type && !KNOWN_TYPES.includes(type)) anomalies.type_unknown.push(id);

  if (!date || Number.isNaN(date.getTime())) anomalies.date_missing.push(id);
  if (!e.zone) anomalies.zone_missing.push(id);
  else if (!e.zone.city) anomalies.city_missing.push(id);
  if (e.zone && !e.zone.name?.trim()) anomalies.zone_name_empty.push(id);

  if (typeof e.booked !== 'number') anomalies.booked_missing.push(id);
  if (typeof e.capacity === 'number' && e.capacity <= 0) anomalies.zero_capacity.push(id);
  if (
    typeof e.booked === 'number' &&
    typeof e.capacity === 'number' &&
    e.capacity > 0 &&
    e.booked > e.capacity
  )
    anomalies.overbooked.push(id);
}
for (const [id, n] of seen) if (n > 1) anomalies.duplicate_id.push(id);

// --- write ------------------------------------------------------------------
await write('raw.json', events);
for (const [status, list] of Object.entries(byStatus))
  await write(join('by-status', `${status}.json`), list);
await write('anomalies.json', anomalies);

const rows = (obj) =>
  Object.entries(obj)
    .map(([k, v]) => `| \`${k}\` | ${Array.isArray(v) ? v.length : v} |`)
    .join('\n');
await write(
  'SUMMARY.md',
  `# API snapshot

- Source: ${URL}
- Fetched: ${now.toISOString()}
- Server \`last-modified\`: ${lastModified}
- Total events: ${events.length}

## By raw \`status\`

| status | count |
|---|---|
${rows(byStatus)}

## Anomalies (\`anomalies.json\` lists the ids)

Date-vs-status checks are relative to the fetch time above.

| anomaly | count |
|---|---|
${rows(anomalies)}
`,
);

console.log(`Wrote ${events.length} events to ${OUT}`);

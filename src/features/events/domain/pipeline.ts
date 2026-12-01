import { buildDataIssueReport, defaultDataIssueSink, type DataIssueSink } from './dataIssues';
import { normaliseEvents } from './normalise';
import { parseEventsResponse } from './parse';
import type { DiningEvent } from './types';

/**
 * Response body → clean events. The query function (milestone 2) calls exactly this.
 * Throws `SchemaError` when nothing usable is left; otherwise reports problems and moves on.
 */
export function processEventsResponse(
  body: unknown,
  now: Date = new Date(),
  sink: DataIssueSink = defaultDataIssueSink,
): DiningEvent[] {
  const parsed = parseEventsResponse(body);
  const normalised = normaliseEvents(parsed.events);
  sink(buildDataIssueReport(parsed, normalised, now));
  return normalised.events;
}

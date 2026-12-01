import type { NormaliseResult } from './normalise';
import type { ParseResult, RejectedItem } from './parse';
import { isStatusDisagreement, resolveStatus } from './status';
import type { EventIssue, EventKey, EventStatus } from './types';

/**
 * Everything wrong with one API response, grouped for the backend team (D2 logging).
 * Built once per fetch; logged as ONE grouped warning in development.
 */
export interface DataIssueReport {
  received: number;
  kept: number;
  rejected: RejectedItem[];
  duplicateKeys: EventKey[];
  issues: Partial<Record<EventIssue, EventKey[]>>;
  statusDisagreements: { key: EventKey; server: string; computed: EventStatus }[];
}

export function buildDataIssueReport(
  parsed: ParseResult,
  normalised: NormaliseResult,
  now: Date,
): DataIssueReport {
  const issues: DataIssueReport['issues'] = {};
  const statusDisagreements: DataIssueReport['statusDisagreements'] = [];

  for (const event of normalised.events) {
    for (const issue of event.issues) (issues[issue] ??= []).push(event.key);

    const computed = resolveStatus(event, now);
    if (event.serverStatus && isStatusDisagreement(event.serverStatus, computed)) {
      statusDisagreements.push({ key: event.key, server: event.serverStatus, computed });
    }
  }

  return {
    received: parsed.events.length + parsed.rejected.length,
    kept: normalised.events.length,
    rejected: parsed.rejected,
    duplicateKeys: normalised.duplicateKeys,
    issues,
    statusDisagreements,
  };
}

export function hasDataIssues(report: DataIssueReport): boolean {
  return (
    report.rejected.length > 0 ||
    report.duplicateKeys.length > 0 ||
    report.statusDisagreements.length > 0 ||
    Object.keys(report.issues).length > 0
  );
}

/** Human-readable summary: one line per problem kind with a count and a few example keys. */
export function summariseDataIssues(report: DataIssueReport, examples = 3): string[] {
  const sample = (keys: readonly string[]) =>
    keys.slice(0, examples).join(', ') + (keys.length > examples ? ', …' : '');

  const lines = [`${report.kept}/${report.received} events kept`];
  if (report.rejected.length)
    lines.push(
      `rejected: ${report.rejected.length} (${report.rejected
        .slice(0, examples)
        .map((r) => `#${r.index} ${r.reason}`)
        .join(' | ')})`,
    );
  if (report.duplicateKeys.length)
    lines.push(`duplicate keys: ${report.duplicateKeys.length} (${sample(report.duplicateKeys)})`);
  if (report.statusDisagreements.length)
    lines.push(
      `status disagreements: ${report.statusDisagreements.length} (${report.statusDisagreements
        .slice(0, examples)
        .map((d) => `${d.key} server=${d.server} computed=${d.computed}`)
        .join(', ')})`,
    );
  for (const [issue, keys] of Object.entries(report.issues)) {
    lines.push(`${issue}: ${keys.length} (${sample(keys)})`);
  }
  return lines;
}

export type DataIssueSink = (report: DataIssueReport) => void;

/** Development: one grouped console warning. Production: the place to plug Sentry/analytics. */
export const defaultDataIssueSink: DataIssueSink = (report) => {
  if (!__DEV__ || !hasDataIssues(report)) return;
  console.warn(`[events] API data issues\n  ${summariseDataIssues(report).join('\n  ')}`);
};

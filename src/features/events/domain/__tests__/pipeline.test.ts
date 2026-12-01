import { makeRawEvent } from '@/test/fixtures/rawEvent';

import { hasDataIssues, summariseDataIssues, type DataIssueReport } from '../dataIssues';
import { SchemaError } from '../errors';
import { processEventsResponse } from '../pipeline';

const now = new Date('2026-12-01T10:00:00Z');

function run(body: unknown) {
  const reports: DataIssueReport[] = [];
  const events = processEventsResponse(body, now, (r) => reports.push(r));
  return { events, report: reports[0] };
}

describe('processEventsResponse', () => {
  it('reports nothing for clean data', () => {
    const { events, report } = run([makeRawEvent()]);
    expect(events).toHaveLength(1);
    expect(hasDataIssues(report)).toBe(false);
  });

  it('collects every kind of problem into one report', () => {
    const { events, report } = run([
      makeRawEvent({ id: 'a' }),
      makeRawEvent({ id: 'a' }), // duplicate key
      makeRawEvent({ id: 'b', capacity: 'lots' }), // rejected
      makeRawEvent({ id: 'c', status: 'past' }), // server says past, date is in the future
      makeRawEvent({ id: 'd', type: 'brunch', status: null }),
    ]);

    expect(events.map((e) => e.id)).toEqual(['a', 'c', 'd']);
    expect(report).toMatchObject({
      received: 5,
      kept: 3,
      duplicateKeys: ['a~1~1'],
      statusDisagreements: [{ key: 'c~1~1', server: 'past', computed: 'upcoming' }],
      issues: { 'type-unknown': ['d~1~1'], 'status-missing': ['d~1~1'] },
    });
    expect(report.rejected).toEqual([expect.objectContaining({ index: 2, id: 'b' })]);

    const summary = summariseDataIssues(report).join('\n');
    expect(summary).toContain('3/5 events kept');
    expect(summary).toContain('status disagreements: 1');
  });

  it('propagates SchemaError and reports nothing', () => {
    const sink = jest.fn();
    expect(() => processEventsResponse({ error: 'gone' }, now, sink)).toThrow(SchemaError);
    expect(sink).not.toHaveBeenCalled();
  });
});

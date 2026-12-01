/**
 * Sanity check, not a benchmark: the whole Discover pipeline on the real 1,200-event snapshot
 * (normalise once, then filter/search/count/rank per keystroke) must stay far below a frame
 * budget even in Jest on a laptop. Hermes on a mid-range phone is a few times slower.
 */
import { processEventsResponse } from '../domain/pipeline';
import { toEventView } from '../domain/view';
import { runDiscoverPipeline } from '../hooks/useDiscoverEvents';
import { NO_FILTERS } from '../selectors/filters';
import { ALL_STATUSES } from '../selectors/status';

const raw: unknown[] = require('../../../../docs/api-snapshot/raw.json');
const now = new Date('2026-12-01T15:00:00Z');

it('runs the Discover pipeline over 1,200 events quickly', () => {
  const events = processEventsResponse(raw, now, () => {});
  const views = events.map((e) => toEventView(e, now, new Set()));
  const queries = ['', 'p', 'pa', 'par', 'pari', 'paris', 'dinenr', 'run zurik', 'sao paulo'];

  const start = performance.now();
  for (const search of queries) {
    runDiscoverPipeline(
      views,
      { search, filters: NO_FILTERS, statuses: [...ALL_STATUSES], sort: 'popular' },
      now,
    );
  }
  const perQueryMs = (performance.now() - start) / queries.length;
  console.info(
    `[perf] discover pipeline: ${perQueryMs.toFixed(1)} ms per keystroke (1,200 events)`,
  );
  // Generous bound so a loaded CI machine doesn't flake; locally this is ~3 ms.
  expect(perQueryMs).toBeLessThan(200);
});

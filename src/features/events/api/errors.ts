import { SchemaError } from '../domain/errors';

export { SchemaError };

/** The device has no connection. Shown as "You're offline"; refetched when back online. */
export class OfflineError extends Error {
  readonly name = 'OfflineError';
}

/**
 * Online, but the API didn't answer properly: HTTP 404/410/5xx, DNS failure or timeout.
 * Shown as the "API was taken down" easter egg (Task_solution.md §5.8).
 */
export class ApiGoneError extends Error {
  readonly name = 'ApiGoneError';

  constructor(
    message: string,
    readonly status?: number,
  ) {
    super(message);
  }
}

export type EventsErrorKind = 'offline' | 'gone' | 'schema';

/** Maps any thrown value to the UI copy bucket. Unknown errors are treated as "gone". */
export function eventsErrorKind(error: unknown): EventsErrorKind {
  if (error instanceof OfflineError) return 'offline';
  if (error instanceof SchemaError) return 'schema';
  return 'gone';
}

/**
 * Retrying can only help with transient server/network trouble (ApiGoneError).
 * Offline waits for reconnect; schema errors and code bugs won't fix themselves.
 */
export function shouldRetryEvents(failureCount: number, error: unknown): boolean {
  return error instanceof ApiGoneError && failureCount < 2;
}

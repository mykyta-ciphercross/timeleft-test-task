/**
 * The response is unusable as a whole: not JSON, not an array, or not a single valid event.
 * Shown as the "API changed its JSON format" easter egg (Task_solution.md §5.8). Not retried.
 */
export class SchemaError extends Error {
  readonly name = 'SchemaError';

  constructor(
    message: string,
    readonly details?: unknown,
  ) {
    super(message);
  }
}

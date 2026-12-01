import { SchemaError } from './errors';
import { RawEventSchema, type RawEvent } from './schema';

export interface RejectedItem {
  index: number;
  /** Server id when it could be read, for logs. */
  id?: string;
  reason: string;
}

export interface ParseResult {
  events: RawEvent[];
  rejected: RejectedItem[];
}

const readId = (item: unknown) =>
  item && typeof item === 'object' && 'id' in item && typeof item.id === 'string'
    ? item.id
    : undefined;

/**
 * Validates the response body one item at a time.
 * Throws `SchemaError` only when nothing usable is left; otherwise drops bad items.
 */
export function parseEventsResponse(body: unknown): ParseResult {
  if (!Array.isArray(body)) {
    throw new SchemaError('Expected an array of events', { receivedType: typeof body });
  }

  const events: RawEvent[] = [];
  const rejected: RejectedItem[] = [];

  body.forEach((item, index) => {
    const result = RawEventSchema.safeParse(item);
    if (result.success) {
      events.push(result.data);
    } else {
      const reason = result.error.issues
        .map((issue) => `${issue.path.join('.') || '(item)'}: ${issue.message}`)
        .join('; ');
      rejected.push({ index, id: readId(item), reason });
    }
  });

  if (body.length > 0 && events.length === 0) {
    throw new SchemaError('No valid events in the response', { rejected: rejected.slice(0, 5) });
  }

  return { events, rejected };
}

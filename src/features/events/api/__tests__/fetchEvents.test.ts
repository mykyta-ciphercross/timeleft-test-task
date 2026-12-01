import * as Network from 'expo-network';

import { makeRawEvent } from '@/test/fixtures/rawEvent';

import {
  ApiGoneError,
  eventsErrorKind,
  OfflineError,
  SchemaError,
  shouldRetryEvents,
} from '../errors';
import { fetchEvents } from '../fetchEvents';

jest.mock('expo-network', () => ({
  getNetworkStateAsync: jest.fn(),
}));

const networkState = Network.getNetworkStateAsync as jest.Mock;
const fetchMock = jest.fn();
const base = { now: () => new Date('2026-12-01T10:00:00Z') };

const jsonResponse = (body: unknown, status = 200) =>
  ({ ok: status >= 200 && status < 300, status, json: async () => body }) as Response;

/** Never settles until its signal aborts — then rejects like RN's fetch. */
const hangUntilAborted = (signal?: AbortSignal | null) =>
  new Promise((_, reject) => signal?.addEventListener('abort', () => reject(new Error('Aborted'))));

beforeEach(() => {
  globalThis.fetch = fetchMock;
  fetchMock.mockReset();
  networkState.mockResolvedValue({ isConnected: true, isInternetReachable: true });
  jest.spyOn(console, 'warn').mockImplementation(() => {});
});

afterEach(() => {
  jest.useRealTimers();
  jest.restoreAllMocks();
});

describe('fetchEvents', () => {
  it('returns cleaned events', async () => {
    fetchMock.mockResolvedValue(jsonResponse([makeRawEvent({ type: ' DRINK ' })]));
    const events = await fetchEvents(base);
    expect(events).toHaveLength(1);
    expect(events[0].type).toBe('drink');
  });

  it.each([404, 410, 500, 503])('HTTP %i → ApiGoneError', async (status) => {
    fetchMock.mockResolvedValue(jsonResponse('nope', status));
    await expect(fetchEvents(base)).rejects.toMatchObject({ name: 'ApiGoneError', status });
  });

  it('network failure while offline → OfflineError', async () => {
    fetchMock.mockRejectedValue(new TypeError('Network request failed'));
    networkState.mockResolvedValue({ isConnected: true, isInternetReachable: false });
    await expect(fetchEvents(base)).rejects.toBeInstanceOf(OfflineError);
  });

  it('network failure while online (DNS, CDN down) → ApiGoneError', async () => {
    fetchMock.mockRejectedValue(new TypeError('Network request failed'));
    await expect(fetchEvents(base)).rejects.toBeInstanceOf(ApiGoneError);
  });

  it('timeout before headers → ApiGoneError', async () => {
    jest.useFakeTimers();
    fetchMock.mockImplementation((_url: string, init: RequestInit) =>
      hangUntilAborted(init.signal),
    );
    const promise = fetchEvents({ ...base, timeoutMs: 1000 });
    jest.advanceTimersByTime(1000);
    await expect(promise).rejects.toMatchObject({
      name: 'ApiGoneError',
      message: 'Request timed out',
    });
  });

  it('timeout while reading the body → ApiGoneError, not a format change', async () => {
    let bodyStarted!: () => void;
    const started = new Promise<void>((resolve) => (bodyStarted = resolve));
    jest.useFakeTimers();
    fetchMock.mockImplementation(async (_url: string, init: RequestInit) => ({
      ok: true,
      status: 200,
      json: () => {
        bodyStarted();
        return hangUntilAborted(init.signal);
      },
    }));
    const promise = fetchEvents({ ...base, timeoutMs: 1000 });
    await started;
    jest.advanceTimersByTime(1000);
    await expect(promise).rejects.toMatchObject({ name: 'ApiGoneError' });
  });

  it('connection dropped mid-body while offline → OfflineError, not SchemaError', async () => {
    fetchMock.mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => {
        throw new TypeError('Network request failed');
      },
    });
    networkState.mockResolvedValue({ isConnected: false });
    await expect(fetchEvents(base)).rejects.toBeInstanceOf(OfflineError);
  });

  it('caller abort rejects with the platform abort error (TanStack Query handles it)', async () => {
    const controller = new AbortController();
    fetchMock.mockImplementation((_url: string, init: RequestInit) =>
      hangUntilAborted(init.signal),
    );
    const promise = fetchEvents({ ...base, signal: controller.signal });
    controller.abort();
    await expect(promise).rejects.toThrow('Aborted');
    await expect(promise).rejects.not.toBeInstanceOf(ApiGoneError);
  });

  it('an already-aborted signal never starts the request', async () => {
    const controller = new AbortController();
    controller.abort();
    await expect(fetchEvents({ ...base, signal: controller.signal })).rejects.toBeDefined();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('clears its timer after success', async () => {
    jest.useFakeTimers();
    fetchMock.mockResolvedValue(jsonResponse([makeRawEvent()]));
    await fetchEvents(base);
    expect(jest.getTimerCount()).toBe(0);
  });

  it('invalid JSON → SchemaError', async () => {
    fetchMock.mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => {
        throw new SyntaxError('Unexpected token <');
      },
    });
    await expect(fetchEvents(base)).rejects.toBeInstanceOf(SchemaError);
  });

  it('JSON format changed (object instead of array) → SchemaError', async () => {
    fetchMock.mockResolvedValue(jsonResponse({ data: [] }));
    await expect(fetchEvents(base)).rejects.toBeInstanceOf(SchemaError);
  });
});

describe('error helpers', () => {
  it('maps errors to UI buckets', () => {
    expect(eventsErrorKind(new OfflineError())).toBe('offline');
    expect(eventsErrorKind(new SchemaError('x'))).toBe('schema');
    expect(eventsErrorKind(new ApiGoneError('x', 500))).toBe('gone');
    expect(eventsErrorKind(new Error('???'))).toBe('gone');
  });

  it('retries only transient API failures, at most twice', () => {
    expect(shouldRetryEvents(0, new ApiGoneError('x', 503))).toBe(true);
    expect(shouldRetryEvents(1, new ApiGoneError('x', 503))).toBe(true);
    expect(shouldRetryEvents(2, new ApiGoneError('x', 503))).toBe(false);
    expect(shouldRetryEvents(0, new SchemaError('x'))).toBe(false);
    expect(shouldRetryEvents(0, new OfflineError())).toBe(false);
    expect(shouldRetryEvents(0, new TypeError('bug in our code'))).toBe(false);
  });
});

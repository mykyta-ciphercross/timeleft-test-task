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
const sink = { now: () => new Date('2026-12-01T10:00:00Z') };

const jsonResponse = (body: unknown, status = 200) =>
  ({ ok: status >= 200 && status < 300, status, json: async () => body }) as Response;

beforeEach(() => {
  globalThis.fetch = fetchMock;
  fetchMock.mockReset();
  networkState.mockResolvedValue({ isConnected: true, isInternetReachable: true });
  jest.spyOn(console, 'warn').mockImplementation(() => {});
});

afterEach(() => jest.restoreAllMocks());

describe('fetchEvents', () => {
  it('returns cleaned events', async () => {
    fetchMock.mockResolvedValue(jsonResponse([makeRawEvent({ type: ' DRINK ' })]));
    const events = await fetchEvents(sink);
    expect(events).toHaveLength(1);
    expect(events[0].type).toBe('drink');
  });

  it.each([404, 410, 500, 503])('HTTP %i → ApiGoneError', async (status) => {
    fetchMock.mockResolvedValue(jsonResponse('nope', status));
    await expect(fetchEvents(sink)).rejects.toMatchObject({ name: 'ApiGoneError', status });
  });

  it('network failure while offline → OfflineError', async () => {
    fetchMock.mockRejectedValue(new TypeError('Network request failed'));
    networkState.mockResolvedValue({ isConnected: false });
    await expect(fetchEvents(sink)).rejects.toBeInstanceOf(OfflineError);
  });

  it('network failure while online (DNS, CDN down) → ApiGoneError', async () => {
    fetchMock.mockRejectedValue(new TypeError('Network request failed'));
    await expect(fetchEvents(sink)).rejects.toBeInstanceOf(ApiGoneError);
  });

  it('timeout → ApiGoneError', async () => {
    fetchMock.mockImplementation(
      (_url: string, init: RequestInit) =>
        new Promise((_, reject) =>
          init.signal?.addEventListener('abort', () => reject(new Error('aborted'))),
        ),
    );
    await expect(fetchEvents({ ...sink, timeoutMs: 5 })).rejects.toMatchObject({
      name: 'ApiGoneError',
      message: 'Request timed out',
    });
  });

  it('caller cancellation is passed through untouched (TanStack Query handles it)', async () => {
    const abortError = new Error('aborted by caller');
    const controller = new AbortController();
    fetchMock.mockImplementation(
      (_url: string, init: RequestInit) =>
        new Promise((_, reject) =>
          init.signal?.addEventListener('abort', () => reject(abortError)),
        ),
    );
    const promise = fetchEvents({ ...sink, signal: controller.signal });
    controller.abort();
    await expect(promise).rejects.toBe(abortError);
  });

  it('invalid JSON → SchemaError', async () => {
    fetchMock.mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => {
        throw new SyntaxError('Unexpected token <');
      },
    });
    await expect(fetchEvents(sink)).rejects.toBeInstanceOf(SchemaError);
  });

  it('JSON format changed (object instead of array) → SchemaError', async () => {
    fetchMock.mockResolvedValue(jsonResponse({ data: [] }));
    await expect(fetchEvents(sink)).rejects.toBeInstanceOf(SchemaError);
  });
});

describe('error helpers', () => {
  it('maps errors to UI buckets', () => {
    expect(eventsErrorKind(new OfflineError())).toBe('offline');
    expect(eventsErrorKind(new SchemaError('x'))).toBe('schema');
    expect(eventsErrorKind(new ApiGoneError('x', 500))).toBe('gone');
    expect(eventsErrorKind(new Error('???'))).toBe('gone');
  });

  it('retries only transient failures, at most twice', () => {
    expect(shouldRetryEvents(0, new ApiGoneError('x', 503))).toBe(true);
    expect(shouldRetryEvents(1, new ApiGoneError('x', 503))).toBe(true);
    expect(shouldRetryEvents(2, new ApiGoneError('x', 503))).toBe(false);
    expect(shouldRetryEvents(0, new SchemaError('x'))).toBe(false);
    expect(shouldRetryEvents(0, new OfflineError())).toBe(false);
  });
});

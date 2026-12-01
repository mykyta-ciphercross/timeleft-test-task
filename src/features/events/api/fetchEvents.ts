import { isDeviceOffline } from '@/shared/query/network';

import { processEventsResponse } from '../domain/pipeline';
import type { DiningEvent } from '../domain/types';
import { ApiGoneError, OfflineError, SchemaError } from './errors';

export const EVENTS_URL = 'https://cdn.timeleft.com/frontend-tech-test/mobile-events.json';
export const FETCH_TIMEOUT_MS = 10_000;

export interface FetchEventsOptions {
  /** Cancellation from TanStack Query (screen unmounted, query cancelled). */
  signal?: AbortSignal;
  url?: string;
  timeoutMs?: number;
  now?: () => Date;
}

/**
 * GET the events list and turn every failure into a typed error (§5.8):
 * OfflineError · ApiGoneError · SchemaError. Success = cleaned `DiningEvent[]`.
 *
 * The timeout and the caller's signal cover the WHOLE request, body included, and only a
 * genuine JSON syntax error counts as a format change — a connection that drops mid-body is
 * Offline/Gone, not "the API changed".
 */
export async function fetchEvents({
  signal,
  url = EVENTS_URL,
  timeoutMs = FETCH_TIMEOUT_MS,
  now = () => new Date(),
}: FetchEventsOptions = {}): Promise<DiningEvent[]> {
  if (signal?.aborted) throw signal.reason ?? new Error('Aborted');

  const controller = new AbortController();
  let timedOut = false;
  const timer = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, timeoutMs);
  const onCallerAbort = () => controller.abort();
  signal?.addEventListener('abort', onCallerAbort);

  const transportError = async (error: unknown): Promise<never> => {
    if (signal?.aborted) throw error; // cancelled by TanStack Query: pass through untouched
    if (timedOut) throw new ApiGoneError('Request timed out');
    if (await isDeviceOffline()) throw new OfflineError('No internet connection');
    throw new ApiGoneError('Network request failed');
  };

  try {
    let response: Response;
    try {
      response = await fetch(url, {
        signal: controller.signal,
        headers: { Accept: 'application/json' },
      });
    } catch (error) {
      return await transportError(error);
    }

    if (!response.ok) throw new ApiGoneError(`HTTP ${response.status}`, response.status);

    let body: unknown;
    try {
      body = await response.json();
    } catch (error) {
      if (error instanceof SyntaxError) throw new SchemaError('Response is not valid JSON');
      return await transportError(error);
    }

    return processEventsResponse(body, now());
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', onCallerAbort);
  }
}

import * as Network from 'expo-network';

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

async function isOffline(): Promise<boolean> {
  try {
    const state = await Network.getNetworkStateAsync();
    return state.isConnected === false || state.isInternetReachable === false;
  } catch {
    return false; // can't tell → assume online, the error becomes "gone"
  }
}

/**
 * GET the events list and turn every failure into a typed error (§5.8):
 * OfflineError · ApiGoneError · SchemaError. Success = cleaned `DiningEvent[]`.
 */
export async function fetchEvents({
  signal,
  url = EVENTS_URL,
  timeoutMs = FETCH_TIMEOUT_MS,
  now = () => new Date(),
}: FetchEventsOptions = {}): Promise<DiningEvent[]> {
  const controller = new AbortController();
  let timedOut = false;
  const timer = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, timeoutMs);
  const onCallerAbort = () => controller.abort();
  signal?.addEventListener('abort', onCallerAbort);

  let response: Response;
  try {
    response = await fetch(url, {
      signal: controller.signal,
      headers: { Accept: 'application/json' },
    });
  } catch (error) {
    // Cancelled by the caller: let TanStack Query see a normal abort.
    if (signal?.aborted) throw error;
    if (await isOffline()) throw new OfflineError('No internet connection');
    throw new ApiGoneError(timedOut ? 'Request timed out' : 'Network request failed');
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', onCallerAbort);
  }

  if (!response.ok) {
    throw new ApiGoneError(`HTTP ${response.status}`, response.status);
  }

  let body: unknown;
  try {
    body = await response.json();
  } catch {
    throw new SchemaError('Response is not valid JSON');
  }

  return processEventsResponse(body, now());
}

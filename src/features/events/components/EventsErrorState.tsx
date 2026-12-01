import { Banner, StateView } from '@/shared/ui';

import { eventsErrorKind, type EventsErrorKind } from '../api/errors';

/** Copy per failure kind (Task_solution.md §5.8), including the two easter eggs. */
export const ERROR_COPY: Record<
  EventsErrorKind,
  { emoji: string; title: string; message: string }
> = {
  offline: {
    emoji: '📡',
    title: "You're offline",
    message: "Connect to the internet to see events. We'll retry as soon as you're back.",
  },
  gone: {
    emoji: '🕵️',
    title: 'Seems like the API was taken down',
    message: 'Hope the candidate is good 😉',
  },
  schema: {
    emoji: '🧩',
    title: 'The API changed its JSON format',
    message: 'Hope the candidate is good 😉',
  },
};

export const BANNER_COPY: Record<EventsErrorKind, string> = {
  offline: "You're offline. Showing the last loaded events.",
  gone: "Couldn't refresh. Showing the last loaded events.",
  schema: "Couldn't read the latest events. Showing the last loaded ones.",
};

export function EventsErrorState({ error, onRetry }: { error: unknown; onRetry: () => void }) {
  const copy = ERROR_COPY[eventsErrorKind(error)];
  return <StateView {...copy} actionLabel="Try again" onAction={onRetry} testID="events-error" />;
}

export function EventsErrorBanner({ error, onRetry }: { error: unknown; onRetry: () => void }) {
  return (
    <Banner message={BANNER_COPY[eventsErrorKind(error)]} actionLabel="Retry" onAction={onRetry} />
  );
}

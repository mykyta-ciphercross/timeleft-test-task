import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render } from '@testing-library/react-native';
import type { ReactElement, ReactNode } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

/** Fresh client per test: no retries (errors surface immediately), no cache leaking between tests. */
export function createTestQueryClient() {
  return new QueryClient({
    // retryDelay 0: queries that set their own retry policy still retry, but instantly.
    defaultOptions: {
      queries: { retry: false, retryDelay: 0, gcTime: Infinity, networkMode: 'always' },
    },
  });
}

/** iPhone-like metrics so safe-area hooks work without a native module. */
const metrics = {
  frame: { x: 0, y: 0, width: 402, height: 874 },
  insets: { top: 62, left: 0, right: 0, bottom: 34 },
};

export function TestProviders({ children, client }: { children: ReactNode; client: QueryClient }) {
  return (
    <SafeAreaProvider initialMetrics={metrics}>
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    </SafeAreaProvider>
  );
}

export async function renderWithQuery(ui: ReactElement, client = createTestQueryClient()) {
  const result = await render(<TestProviders client={client}>{ui}</TestProviders>);
  return { ...result, client };
}

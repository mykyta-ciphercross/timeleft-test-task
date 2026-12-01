import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render } from '@testing-library/react-native';
import type { ReactElement } from 'react';

/** Fresh client per test: no retries (errors surface immediately), no cache leaking between tests. */
export function createTestQueryClient() {
  return new QueryClient({
    // retryDelay 0: queries that set their own retry policy still retry, but instantly.
    defaultOptions: {
      queries: { retry: false, retryDelay: 0, gcTime: Infinity, networkMode: 'always' },
    },
  });
}

export async function renderWithQuery(ui: ReactElement, client = createTestQueryClient()) {
  const result = await render(<QueryClientProvider client={client}>{ui}</QueryClientProvider>);
  return { ...result, client };
}

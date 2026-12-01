import { renderHook } from '@testing-library/react-native';
import { useReducedMotion, withTiming } from 'react-native-reanimated';

import { RESULTS_FADE_MS, useOnChange, useResultsTransition } from '../hooks/useResultsTransition';

jest.mock('react-native-reanimated', () => {
  const actual = jest.requireActual('react-native-reanimated');
  return {
    __esModule: true,
    ...actual,
    withTiming: jest.fn(actual.withTiming),
    useReducedMotion: jest.fn(() => false),
  };
});

const timing = withTiming as jest.Mock;

beforeEach(() => {
  timing.mockClear();
  (useReducedMotion as jest.Mock).mockReturnValue(false);
});

async function renderTransition(initial: string) {
  return renderHook(({ k }: { k: string }) => useResultsTransition(k), {
    initialProps: { k: initial },
  });
}

describe('useResultsTransition (list fade when results change)', () => {
  it('stays fully visible on mount and while the key is unchanged', async () => {
    const { result, rerender } = await renderTransition('a');
    await rerender({ k: 'a' });
    expect(result.current.get()).toBe(1);
    expect(timing).not.toHaveBeenCalled();
  });

  it('fades back in when the key changes (filters, sort, status, search)', async () => {
    const { rerender } = await renderTransition('a');
    await rerender({ k: 'b' });
    expect(timing).toHaveBeenCalledWith(1, expect.objectContaining({ duration: RESULTS_FADE_MS }));
  });

  it('does not animate with Reduce Motion', async () => {
    (useReducedMotion as jest.Mock).mockReturnValue(true);
    const { result, rerender } = await renderTransition('a');
    await rerender({ k: 'b' });
    expect(timing).not.toHaveBeenCalled();
    expect(result.current.get()).toBe(1);
  });
});

describe('useOnChange', () => {
  it('calls back on change only, not on mount', async () => {
    const cb = jest.fn();
    const { rerender } = await renderHook(({ k }: { k: string }) => useOnChange(k, cb), {
      initialProps: { k: 'a' },
    });
    expect(cb).not.toHaveBeenCalled();
    await rerender({ k: 'a' });
    expect(cb).not.toHaveBeenCalled();
    await rerender({ k: 'b' });
    expect(cb).toHaveBeenCalledTimes(1);
  });
});

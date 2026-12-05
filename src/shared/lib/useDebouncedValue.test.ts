import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, renderHook } from '@testing-library/react';
import { useDebouncedValue } from './useDebouncedValue';

describe('useDebouncedValue', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('delay 동안 값이 그대로면 갱신한다 (중간 값은 건너뜀)', () => {
    const { result, rerender } = renderHook(({ v }) => useDebouncedValue(v, 250), {
      initialProps: { v: 'a' },
    });
    expect(result.current).toBe('a');

    rerender({ v: 'ab' });
    act(() => vi.advanceTimersByTime(200));
    rerender({ v: 'abc' });
    act(() => vi.advanceTimersByTime(200));
    expect(result.current).toBe('a');

    act(() => vi.advanceTimersByTime(50));
    expect(result.current).toBe('abc');
  });

  it('paused 인 동안(IME 조합 중)에는 갱신하지 않고, 풀리면 delay 후 갱신한다', () => {
    const { result, rerender } = renderHook(
      ({ v, paused }) => useDebouncedValue(v, 250, { paused }),
      { initialProps: { v: '', paused: true } },
    );
    rerender({ v: 'ㄷ', paused: true });
    rerender({ v: '데', paused: true });
    act(() => vi.advanceTimersByTime(1000));
    expect(result.current).toBe('');

    rerender({ v: '데', paused: false });
    act(() => vi.advanceTimersByTime(249));
    expect(result.current).toBe('');
    act(() => vi.advanceTimersByTime(1));
    expect(result.current).toBe('데');
  });
});

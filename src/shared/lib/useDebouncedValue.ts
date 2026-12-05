import { useEffect, useState } from 'react';

/**
 * 값이 delay(ms) 동안 바뀌지 않으면 그 값을 돌려준다 (입력 즉시 검색의 디바운스).
 * @param paused true 인 동안에는 갱신을 미룬다 (예: 한글 IME 조합 중 끝 글자가 낱자모일 때)
 * @example
 * const debounced = useDebouncedValue(query, 250, {
 *   paused: shouldHoldComposingValue(query, isComposing),
 * });
 */
export function useDebouncedValue<T>(
  value: T,
  delay = 250,
  { paused = false }: { paused?: boolean } = {},
): T {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    if (paused) return;
    if (Object.is(value, debounced)) return;
    const timer = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay, paused, debounced]);

  return debounced;
}

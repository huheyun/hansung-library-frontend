import { useCallback, useState, type CompositionEvent } from 'react';
import { isChoseongQuery } from './searchMatch';

/** isComposing 판정에 필요한 최소 키보드 이벤트 모양 (React 합성 이벤트 / DOM 이벤트 모두 허용) */
interface KeyboardLikeEvent {
  isComposing?: boolean;
  keyCode?: number;
  nativeEvent?: { isComposing?: boolean; keyCode?: number };
}

/**
 * 한글 IME 조합 중에 발생한 키 이벤트인지 판정한다.
 * 조합 중 Enter 는 글자 확정용이므로 전송·선택으로 처리하면 안 된다.
 * (Safari 는 isComposing 대신 keyCode 229 를 주는 경우가 있어 둘 다 본다)
 * @example
 * onKeyDown={(e) => { if (isImeComposing(e)) return; if (e.key === 'Enter') submit(); }}
 */
export function isImeComposing(event: KeyboardLikeEvent): boolean {
  const native = event.nativeEvent ?? event;
  return Boolean(native.isComposing || event.isComposing) || native.keyCode === 229;
}

/**
 * 조합 중인 입력값을 아직 검색에 쓰면 안 되는지 (입력 즉시 검색의 IME 가드)
 *
 * 한글 IME 는 사용자가 입력을 멈춰도 마지막 음절을 '조합 중'으로 둔다(스페이스·Enter·포커스 이동 전까지).
 * 그래서 조합이 끝날 때까지 기다리면 '데미안'을 치고 멈춰도 검색이 일어나지 않는다.
 * 대신 조합 중에도 디바운스는 계속하고, 끝 글자가 낱자모(ㅁ, ㅏ 등)여서 음절이 덜 만들어진
 * 값('데ㅁ')만 보내지 않는다. 자음만으로 된 초성 검색어('ㄷㅁㅇ')는 그 자체가 완성된 검색어다.
 */
export function shouldHoldComposingValue(value: string, isComposing: boolean): boolean {
  if (!isComposing) return false;
  const q = value.trim();
  return /[ㄱ-ㅎㅏ-ㅣ]$/.test(q) && !isChoseongQuery(q);
}

/**
 * 입력창의 IME 조합 상태를 React 상태로 추적한다.
 * 조합 중 덜 만들어진 값으로 디바운스 검색을 하지 않는 데 쓴다.
 * @example
 * const { isComposing, compositionProps } = useComposition();
 * const debounced = useDebouncedValue(value, 250, {
 *   paused: shouldHoldComposingValue(value, isComposing),
 * });
 * <input {...compositionProps} />
 */
export function useComposition<T extends Element = HTMLInputElement>() {
  const [isComposing, setIsComposing] = useState(false);
  const onCompositionStart = useCallback((_e: CompositionEvent<T>) => setIsComposing(true), []);
  const onCompositionEnd = useCallback((_e: CompositionEvent<T>) => setIsComposing(false), []);
  return { isComposing, compositionProps: { onCompositionStart, onCompositionEnd } };
}

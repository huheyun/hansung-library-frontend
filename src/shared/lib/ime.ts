import { useCallback, useState, type CompositionEvent } from 'react';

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
 * 입력창의 IME 조합 상태를 React 상태로 추적한다.
 * 조합이 끝날 때까지 디바운스 검색을 멈추는 데 쓴다.
 * @example
 * const { isComposing, compositionProps } = useComposition();
 * const debounced = useDebouncedValue(value, 250, { paused: isComposing });
 * <input {...compositionProps} />
 */
export function useComposition<T extends Element = HTMLInputElement>() {
  const [isComposing, setIsComposing] = useState(false);
  const onCompositionStart = useCallback((_e: CompositionEvent<T>) => setIsComposing(true), []);
  const onCompositionEnd = useCallback((_e: CompositionEvent<T>) => setIsComposing(false), []);
  return { isComposing, compositionProps: { onCompositionStart, onCompositionEnd } };
}

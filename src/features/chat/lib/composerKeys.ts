import { isImeComposing } from '@/shared/lib/ime';

/** 입력창 keydown 판정에 필요한 최소 이벤트 모양 */
export interface ComposerKeyEvent {
  key: string;
  shiftKey?: boolean;
  altKey?: boolean;
  isComposing?: boolean;
  keyCode?: number;
  nativeEvent?: { isComposing?: boolean; keyCode?: number };
}

/**
 * Enter 로 전송할지 판정한다.
 * - Shift+Enter / Alt+Enter 는 줄바꿈
 * - 한글 IME 조합 중 Enter(글자 확정용)는 절대 전송하지 않는다.
 *   isComposing · keyCode 229 와 함께, compositionstart~end 로 추적한 상태(composing)도 본다.
 */
export function shouldSubmitOnKeyDown(event: ComposerKeyEvent, composing = false): boolean {
  if (event.key !== 'Enter') return false;
  if (event.shiftKey || event.altKey) return false;
  if (composing || isImeComposing(event)) return false;
  return true;
}

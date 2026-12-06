import { useCallback, useLayoutEffect, useReducer, useRef, type RefObject } from 'react';
import {
  INITIAL_STICK_STATE,
  isNearBottom,
  shouldAutoScroll,
  showNewMessagePill,
  stickReducer,
} from '../lib/stickToBottom';

const prefersReducedMotion = () =>
  typeof window !== 'undefined' &&
  typeof window.matchMedia === 'function' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function scrollToBottom(el: HTMLElement, smooth: boolean) {
  const top = el.scrollHeight;
  if (typeof el.scrollTo === 'function') {
    el.scrollTo({ top, behavior: smooth && !prefersReducedMotion() ? 'smooth' : 'auto' });
  } else {
    el.scrollTop = top;
  }
}

/**
 * 스크롤 영역이 새 내용을 따라 맨 아래로 내려가게 한다.
 * 사용자가 위로 올려 읽는 중이면 따라가지 않고 showPill 을 켠다.
 *
 * @param contentKey 내용이 바뀔 때마다 달라지는 값 (예: messages 배열)
 */
export function useStickToBottom(ref: RefObject<HTMLElement | null>, contentKey: unknown) {
  const [state, dispatch] = useReducer(stickReducer, INITIAL_STICK_STATE);
  const stateRef = useRef(state);
  useLayoutEffect(() => {
    stateRef.current = state;
  }, [state]);
  /** 부드러운 스크롤로 내려가는 동안 중간 위치의 scroll 이벤트를 무시한다 */
  const jumpingRef = useRef(false);

  /**
   * 마지막으로 처리한 contentKey. 첫 렌더(빈 대화·소개 화면)는 위에서부터 보여 주고,
   * StrictMode 의 이펙트 재실행처럼 내용이 그대로면 아무것도 하지 않는다.
   */
  const prevKeyRef = useRef(contentKey);
  /** 다음 내용 변화 한 번은 따라가지 않는다 (새 대화 시작) */
  const skipNextRef = useRef(false);
  /** 첫 렌더 뒤 내용이 한 번이라도 바뀌었는지 (그 전에는 높이 변화에도 위치를 건드리지 않는다) */
  const followingRef = useRef(false);

  // 내용이 바뀌면: 따라가는 중이면 아래로, 아니면 새 메시지 표시
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (prevKeyRef.current === contentKey) return;
    prevKeyRef.current = contentKey;
    if (skipNextRef.current) {
      skipNextRef.current = false;
      followingRef.current = false;
      return;
    }
    followingRef.current = true;
    if (shouldAutoScroll(stateRef.current) || jumpingRef.current) {
      scrollToBottom(el, false);
    } else {
      dispatch({ type: 'content' });
    }
  }, [ref, contentKey]);

  // 입력창이 여러 줄로 커지는 등 스크롤 영역 높이가 바뀌어도 맨 아래를 유지한다
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(() => {
      if (followingRef.current && stateRef.current.stuck && !isNearBottom(el, 0))
        scrollToBottom(el, false);
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, [ref]);

  const onScroll = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    const nearBottom = isNearBottom(el);
    if (jumpingRef.current) {
      if (nearBottom) jumpingRef.current = false;
      return;
    }
    dispatch({ type: 'scroll', nearBottom });
  }, [ref]);

  /** 사용자가 직접 스크롤을 잡으면 자동 이동을 멈춘다 */
  const onUserIntent = useCallback(() => {
    jumpingRef.current = false;
  }, []);

  /** 맨 아래로 이동하고 다시 따라가기 (질문 전송 · "새 메시지" 버튼) */
  const jumpToBottom = useCallback(
    (smooth = true) => {
      const el = ref.current;
      dispatch({ type: 'jump' });
      if (!el) return;
      jumpingRef.current = smooth && !isNearBottom(el);
      scrollToBottom(el, smooth);
    },
    [ref],
  );

  /** 대화를 새로 시작할 때: 맨 위로 올리고, 다음 내용 변화(소개 화면 렌더)는 따라가지 않는다 */
  const resetToTop = useCallback(() => {
    skipNextRef.current = true;
    followingRef.current = false;
    jumpingRef.current = false;
    dispatch({ type: 'jump' });
    if (ref.current) ref.current.scrollTop = 0;
  }, [ref]);

  return {
    resetToTop,
    showPill: showNewMessagePill(state),
    jumpToBottom,
    scrollProps: {
      onScroll,
      onWheel: onUserIntent,
      onTouchStart: onUserIntent,
      onKeyDown: onUserIntent,
    },
  };
}

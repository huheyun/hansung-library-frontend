import { useEffect, useRef, type RefObject } from 'react';

const FOCUSABLE =
  'a[href], area[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), iframe, [tabindex]:not([tabindex="-1"]), [contenteditable="true"]';

/** 컨테이너 안에서 키보드로 이동할 수 있는 요소 */
export function getFocusable(container: HTMLElement): HTMLElement[] {
  // 숨김 처리된 요소만 거른다 (레이아웃 정보가 없는 jsdom 테스트에서도 동작하도록 크기는 보지 않는다)
  return [...container.querySelectorAll<HTMLElement>(FOCUSABLE)].filter(
    (el) => !el.closest('[hidden], [inert], [aria-hidden="true"]'),
  );
}

/** 열린 모달 스택 (중첩 시 맨 위 모달만 Esc·Tab 을 처리) */
const stack: object[] = [];
let lockCount = 0;
let savedOverflow = '';
let savedPaddingRight = '';

function lockScroll() {
  if (lockCount++ > 0) return;
  const body = document.body;
  const scrollbar = window.innerWidth - document.documentElement.clientWidth;
  savedOverflow = body.style.overflow;
  savedPaddingRight = body.style.paddingRight;
  body.style.overflow = 'hidden';
  // 스크롤바가 사라지며 화면이 밀리지 않도록 폭만큼 채운다
  if (scrollbar > 0) body.style.paddingRight = `${scrollbar}px`;
}

function unlockScroll() {
  if (--lockCount > 0) return;
  lockCount = 0;
  document.body.style.overflow = savedOverflow;
  document.body.style.paddingRight = savedPaddingRight;
}

interface UseModalOptions {
  open: boolean;
  containerRef: RefObject<HTMLElement | null>;
  onClose: () => void;
  /** 열릴 때 포커스할 요소 (없으면 첫 번째 포커스 가능 요소, 그것도 없으면 컨테이너) */
  initialFocusRef?: RefObject<HTMLElement | null>;
  /** false 면 Esc 로 닫지 않는다 */
  closeOnEsc?: boolean;
}

/**
 * 모달 공통 동작: 포커스 가두기(Tab 순환) · Esc 닫기 · 닫을 때 원래 위치로 포커스 복원 · 배경 스크롤 잠금
 */
export function useModal({
  open,
  containerRef,
  onClose,
  initialFocusRef,
  closeOnEsc = true,
}: UseModalOptions): void {
  const onCloseRef = useRef(onClose);
  const escRef = useRef(closeOnEsc);
  useEffect(() => {
    onCloseRef.current = onClose;
    escRef.current = closeOnEsc;
  });

  useEffect(() => {
    if (!open) return;
    const container = containerRef.current;
    if (!container) return;
    const token = {};
    stack.push(token);
    const previouslyFocused = document.activeElement as HTMLElement | null;
    lockScroll();

    // 초기 포커스
    const target =
      initialFocusRef?.current ??
      getFocusable(container).find((el) => !el.dataset.modalClose) ??
      getFocusable(container)[0] ??
      container;
    target.focus({ preventScroll: true });

    const onKeyDown = (e: KeyboardEvent) => {
      if (stack[stack.length - 1] !== token) return;
      if (e.key === 'Escape' && escRef.current && !e.isComposing) {
        e.stopPropagation();
        onCloseRef.current();
        return;
      }
      if (e.key !== 'Tab') return;
      const items = getFocusable(container);
      if (items.length === 0) {
        e.preventDefault();
        container.focus();
        return;
      }
      const first = items[0];
      const last = items[items.length - 1];
      const active = document.activeElement;
      if (e.shiftKey && (active === first || !container.contains(active))) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && (active === last || !container.contains(active))) {
        e.preventDefault();
        first.focus();
      }
    };

    // 포커스가 모달 밖으로 나가면(마우스로 배경 클릭 등) 다시 안으로
    const onFocusIn = (e: FocusEvent) => {
      if (stack[stack.length - 1] !== token) return;
      if (e.target instanceof Node && !container.contains(e.target)) {
        (getFocusable(container)[0] ?? container).focus();
      }
    };

    document.addEventListener('keydown', onKeyDown, true);
    document.addEventListener('focusin', onFocusIn);
    return () => {
      document.removeEventListener('keydown', onKeyDown, true);
      document.removeEventListener('focusin', onFocusIn);
      const i = stack.indexOf(token);
      if (i >= 0) stack.splice(i, 1);
      unlockScroll();
      // 원래 포커스 복원 (요소가 사라졌으면 생략)
      if (previouslyFocused && document.contains(previouslyFocused)) {
        previouslyFocused.focus({ preventScroll: true });
      }
    };
  }, [open, containerRef, initialFocusRef]);
}

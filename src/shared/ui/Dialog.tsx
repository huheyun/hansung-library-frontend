import { useId, useRef, type ReactNode, type RefObject } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import { cn } from '@/shared/lib/cn';
import { useModal } from './useModal';

const WIDTHS = { sm: 'max-w-sm', md: 'max-w-lg', lg: 'max-w-2xl' } as const;

export interface DialogProps {
  open: boolean;
  /** 닫기 요청 (Esc · 배경 클릭 · 닫기 버튼) */
  onOpenChange: (open: boolean) => void;
  /** 제목 (aria-labelledby 로 연결) */
  title: ReactNode;
  /** 설명 (aria-describedby 로 연결) */
  description?: ReactNode;
  children?: ReactNode;
  /** 하단 버튼 영역 (오른쪽 정렬) */
  footer?: ReactNode;
  size?: keyof typeof WIDTHS;
  /** 열릴 때 포커스할 요소 */
  initialFocusRef?: RefObject<HTMLElement | null>;
  /** 배경 클릭으로 닫기 (기본 true) */
  closeOnOverlayClick?: boolean;
  /** Esc 로 닫기 (기본 true) */
  closeOnEsc?: boolean;
  /** 오른쪽 위 닫기 버튼 숨김 */
  hideCloseButton?: boolean;
  /** alertdialog: 확인이 필요한 경고 */
  role?: 'dialog' | 'alertdialog';
  className?: string;
}

/**
 * 가운데 모달 대화상자
 * 포커스 가두기 · Esc · 포커스 복원 · 스크롤 잠금은 useModal 이 처리한다.
 */
export function Dialog({
  open,
  onOpenChange,
  title,
  description,
  children,
  footer,
  size = 'md',
  initialFocusRef,
  closeOnOverlayClick = true,
  closeOnEsc = true,
  hideCloseButton = false,
  role = 'dialog',
  className,
}: DialogProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const descId = useId();
  const close = () => onOpenChange(false);
  useModal({ open, containerRef: panelRef, onClose: close, initialFocusRef, closeOnEsc });

  if (!open) return null;

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6">
      <div
        aria-hidden="true"
        className="absolute inset-0 animate-fade-in bg-overlay"
        onClick={closeOnOverlayClick ? close : undefined}
      />
      <div
        ref={panelRef}
        role={role}
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={description ? descId : undefined}
        tabIndex={-1}
        className={cn(
          'relative flex max-h-[calc(100dvh-2rem)] w-full animate-scale-in flex-col rounded-2xl bg-white shadow-xl outline-none',
          WIDTHS[size],
          className,
        )}
      >
        <div className="flex items-start gap-3 px-6 pt-6 pb-2">
          <div className="min-w-0 flex-1">
            <h2 id={titleId} className="text-lg font-semibold text-gray-900">
              {title}
            </h2>
            {description && (
              <p id={descId} className="mt-1 text-sm text-gray-500">
                {description}
              </p>
            )}
          </div>
          {!hideCloseButton && (
            <button
              type="button"
              aria-label="닫기"
              data-modal-close="true"
              onClick={close}
              className="-mt-1 -mr-2 inline-flex size-9 shrink-0 items-center justify-center rounded-lg text-gray-500 transition-colors hover:bg-gray-100 hover:text-gray-900"
            >
              <X aria-hidden="true" className="size-5" />
            </button>
          )}
        </div>
        {children && <div className="min-h-0 flex-1 overflow-y-auto px-6 py-3">{children}</div>}
        {footer && <div className="flex flex-wrap justify-end gap-2 px-6 pt-3 pb-6">{footer}</div>}
      </div>
    </div>,
    document.body,
  );
}

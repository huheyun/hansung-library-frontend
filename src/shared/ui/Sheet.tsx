import { useId, useRef, type ReactNode, type RefObject } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import { cn } from '@/shared/lib/cn';
import { useModal } from './useModal';

export type SheetSide = 'auto' | 'right' | 'bottom';

export interface SheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: ReactNode;
  description?: ReactNode;
  children?: ReactNode;
  /** 하단 고정 버튼 영역 */
  footer?: ReactNode;
  /**
   * 위치. auto(기본): 넓은 화면은 오른쪽 사이드 시트,
   * 좁은 화면(<768px)이나 세로 태블릿(<1024px, portrait)은 바텀 시트
   */
  side?: SheetSide;
  /** 사이드 시트 폭 */
  width?: 'sm' | 'md' | 'lg';
  initialFocusRef?: RefObject<HTMLElement | null>;
  closeOnOverlayClick?: boolean;
  className?: string;
}

const WIDTHS = {
  sm: 'w-[min(24rem,100vw)]',
  md: 'w-[min(30rem,100vw)]',
  lg: 'w-[min(40rem,100vw)]',
};

/** 상세 정보 시트 (도서 상세 등). 동작은 Dialog 와 같다 */
export function Sheet({
  open,
  onOpenChange,
  title,
  description,
  children,
  footer,
  side = 'auto',
  width = 'md',
  initialFocusRef,
  closeOnOverlayClick = true,
  className,
}: SheetProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const descId = useId();
  const close = () => onOpenChange(false);
  useModal({ open, containerRef: panelRef, onClose: close, initialFocusRef });

  if (!open) return null;

  const right =
    'inset-y-0 right-0 h-full animate-slide-left rounded-l-2xl border-l border-gray-100 ' +
    WIDTHS[width];
  const bottom =
    'inset-x-0 bottom-0 top-auto h-auto max-h-[88dvh] w-full animate-slide-up rounded-t-2xl rounded-l-none border-l-0';

  return createPortal(
    <div className="fixed inset-0 z-50">
      <div
        aria-hidden="true"
        className="absolute inset-0 animate-fade-in bg-overlay"
        onClick={closeOnOverlayClick ? close : undefined}
      />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={description ? descId : undefined}
        tabIndex={-1}
        data-side={side}
        className={cn(
          'absolute flex flex-col bg-white shadow-xl outline-none',
          side === 'right' && right,
          side === 'bottom' && bottom,
          side === 'auto' && [
            right,
            'sheet-bottom:inset-x-0 sheet-bottom:top-auto sheet-bottom:bottom-0 sheet-bottom:h-auto sheet-bottom:max-h-[88dvh] sheet-bottom:w-full',
            'sheet-bottom:animate-slide-up sheet-bottom:rounded-t-2xl sheet-bottom:rounded-l-none sheet-bottom:border-l-0',
          ],
          className,
        )}
      >
        {/* 바텀 시트 손잡이 (장식) */}
        <div
          aria-hidden="true"
          className={cn(
            'mx-auto mt-2.5 h-1 w-10 shrink-0 rounded-full bg-gray-200',
            side === 'right' && 'hidden',
            side === 'auto' && 'hidden sheet-bottom:block',
          )}
        />
        <div className="flex items-start gap-3 border-b border-gray-100 px-6 pt-5 pb-4">
          <div className="min-w-0 flex-1">
            <h2 id={titleId} className="text-lg font-semibold text-gray-900">
              {title}
            </h2>
            {description && (
              <p id={descId} className="mt-0.5 text-sm text-gray-500">
                {description}
              </p>
            )}
          </div>
          <button
            type="button"
            aria-label="닫기"
            data-modal-close="true"
            onClick={close}
            className="-mt-1 -mr-2 inline-flex size-9 shrink-0 items-center justify-center rounded-lg text-gray-500 transition-colors hover:bg-gray-100 hover:text-gray-900"
          >
            <X aria-hidden="true" className="size-5" />
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto px-6 py-5">{children}</div>
        {footer && (
          <div className="flex flex-wrap justify-end gap-2 border-t border-gray-100 px-6 py-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
            {footer}
          </div>
        )}
      </div>
    </div>,
    document.body,
  );
}

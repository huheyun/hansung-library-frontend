import {
  cloneElement,
  isValidElement,
  useEffect,
  useId,
  useRef,
  useState,
  type FocusEvent,
  type ReactElement,
  type ReactNode,
} from 'react';
import { cn } from '@/shared/lib/cn';

export interface TooltipProps {
  /** 툴팁 내용 (짧은 텍스트) */
  content: ReactNode;
  /** 트리거 요소 하나 (버튼·링크 등 포커스 가능한 요소) */
  children: ReactElement<{ 'aria-describedby'?: string }>;
  side?: 'top' | 'bottom';
  /** 가로 정렬. 화면 가장자리 요소는 start/end 로 잘림을 피한다 */
  align?: 'center' | 'start' | 'end';
  /** 마우스를 올린 뒤 표시까지 지연(ms). 키보드 포커스는 즉시 표시 */
  delay?: number;
  /**
   * true(기본)면 트리거에 aria-describedby 로 연결한다.
   * 툴팁 내용이 이미 aria-label 과 같다면 false 로 중복 낭독을 막는다.
   */
  describe?: boolean;
  className?: string;
}

/**
 * 간단한 툴팁: 마우스 오버·키보드 포커스에 표시, Esc 로 닫힘.
 * 포털을 쓰지 않으므로 overflow:hidden 컨테이너 안에서는 잘릴 수 있다.
 */
export function Tooltip({
  content,
  children,
  side = 'top',
  align = 'center',
  delay = 350,
  describe = true,
  className,
}: TooltipProps) {
  const [open, setOpen] = useState(false);
  const id = useId();
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clear = () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
  };
  const show = (ms: number) => {
    clear();
    if (ms <= 0) setOpen(true);
    else timer.current = setTimeout(() => setOpen(true), ms);
  };
  const hide = () => {
    clear();
    setOpen(false);
  };
  useEffect(() => clear, []);

  const handleFocus = (e: FocusEvent<HTMLElement>) => {
    // 마우스 클릭으로 생긴 포커스에는 띄우지 않는다
    if (e.target instanceof Element && e.target.matches(':focus-visible')) show(0);
  };

  const trigger =
    describe && isValidElement(children)
      ? cloneElement(children, { 'aria-describedby': id })
      : children;

  return (
    <span
      className="relative inline-flex"
      onPointerEnter={(e) => e.pointerType === 'mouse' && show(delay)}
      onPointerLeave={hide}
      onPointerDown={hide}
      onFocus={handleFocus}
      onBlur={hide}
      onKeyDown={(e) => {
        if (e.key === 'Escape' && open) {
          e.stopPropagation();
          hide();
        }
      }}
    >
      {trigger}
      <span
        role="tooltip"
        id={id}
        aria-hidden={describe ? undefined : true}
        className={cn(
          'pointer-events-none absolute z-50 w-max max-w-64 rounded-md bg-gray-900 px-2 py-1 text-xs font-medium text-white shadow-md',
          'transition-opacity duration-100',
          side === 'top' ? 'bottom-full mb-1.5' : 'top-full mt-1.5',
          align === 'center' && 'left-1/2 -translate-x-1/2',
          align === 'start' && 'left-0',
          align === 'end' && 'right-0',
          open ? 'visible opacity-100' : 'invisible opacity-0',
          className,
        )}
      >
        {content}
      </span>
    </span>
  );
}

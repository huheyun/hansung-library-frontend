import { useRef, type KeyboardEvent, type ReactNode } from 'react';
import { cn } from '@/shared/lib/cn';
import { badgeDotClass, type BadgeTone } from './styles';

export interface SegmentedOption<T extends string> {
  value: T;
  label: ReactNode;
  /** 오른쪽에 붙는 개수 (필터 결과 수 등) */
  count?: number;
  icon?: ReactNode;
  /** 앞에 상태 색 점 */
  tone?: BadgeTone;
  disabled?: boolean;
  /** label 이 텍스트가 아닐 때의 접근 가능한 이름 */
  ariaLabel?: string;
}

export interface SegmentedControlProps<T extends string> {
  options: readonly SegmentedOption<T>[];
  value: T;
  onChange: (value: T) => void;
  /** 그룹의 접근 가능한 이름 (필수) */
  'aria-label': string;
  size?: 'sm' | 'md';
  /** 부모 폭을 꽉 채우고 칸을 균등 분배 */
  fullWidth?: boolean;
  className?: string;
}

/**
 * 세그먼트 컨트롤 (단일 선택 필터)
 * - role="radiogroup": Tab 으로 그룹에 들어오고 ←/→(↑/↓)·Home/End 로 이동하며 바로 선택된다.
 * - 칸이 넘치면 가로 스크롤된다(페이지 가로 스크롤은 생기지 않음).
 */
export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  size = 'md',
  fullWidth = false,
  className,
  ...props
}: SegmentedControlProps<T>) {
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const enabled = options.map((o, i) => (o.disabled ? -1 : i)).filter((i) => i >= 0);
  const selectedIndex = options.findIndex((o) => o.value === value);
  const focusIndex = selectedIndex >= 0 ? selectedIndex : (enabled[0] ?? 0);

  const move = (from: number, delta: number | 'first' | 'last') => {
    if (enabled.length === 0) return;
    let next: number;
    if (delta === 'first') next = enabled[0];
    else if (delta === 'last') next = enabled[enabled.length - 1];
    else {
      const pos = enabled.indexOf(from);
      next = enabled[(pos + delta + enabled.length) % enabled.length];
    }
    refs.current[next]?.focus();
    onChange(options[next].value);
  };

  const onKeyDown = (e: KeyboardEvent<HTMLButtonElement>, index: number) => {
    const keys: Record<string, number | 'first' | 'last'> = {
      ArrowRight: 1,
      ArrowDown: 1,
      ArrowLeft: -1,
      ArrowUp: -1,
      Home: 'first',
      End: 'last',
    };
    const delta = keys[e.key];
    if (delta === undefined) return;
    e.preventDefault();
    move(index, delta);
  };

  return (
    <div
      role="radiogroup"
      aria-label={props['aria-label']}
      className={cn(
        'max-w-full overflow-x-auto rounded-lg bg-gray-100 p-1 [scrollbar-width:none]',
        fullWidth ? 'flex w-full' : 'inline-flex',
        className,
      )}
    >
      {options.map((option, index) => {
        const selected = option.value === value;
        return (
          <button
            key={option.value}
            ref={(el) => {
              refs.current[index] = el;
            }}
            type="button"
            role="radio"
            aria-checked={selected}
            aria-label={option.ariaLabel}
            disabled={option.disabled}
            tabIndex={index === focusIndex ? 0 : -1}
            onClick={() => onChange(option.value)}
            onKeyDown={(e) => onKeyDown(e, index)}
            className={cn(
              'inline-flex shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-md font-medium transition-[background-color,color,box-shadow] duration-150',
              'focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-primary-500',
              'disabled:pointer-events-none disabled:opacity-45 [&_svg]:size-4',
              // 태블릿(lg 미만)에서는 손가락으로 누르기 쉽게 높이를 키운다
              size === 'sm' ? 'h-10 px-3 text-xs lg:h-7 lg:px-2.5' : 'h-10 px-3 text-sm lg:h-8',
              fullWidth && 'flex-1',
              selected
                ? 'bg-white text-gray-900 shadow-sm'
                : 'text-gray-600 hover:bg-white/60 hover:text-gray-900',
            )}
          >
            {option.tone && (
              <span
                aria-hidden="true"
                className={cn('size-2 rounded-full', badgeDotClass(option.tone))}
              />
            )}
            {option.icon && (
              <span aria-hidden="true" className="contents">
                {option.icon}
              </span>
            )}
            {option.label}
            {option.count !== undefined && (
              <span
                className={cn(
                  'min-w-5 rounded-full px-1.5 text-center text-2xs font-semibold tabular-nums leading-[1.125rem]',
                  selected ? 'bg-primary-50 text-primary-800' : 'bg-gray-200/70 text-gray-600',
                )}
              >
                {option.count.toLocaleString('ko-KR')}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

/**
 * 공용 컴포넌트 스타일 (컴포넌트 밖에서도 쓰는 클래스 생성기·상수)
 * Fast Refresh 를 위해 컴포넌트 파일과 분리한다.
 */
import { cn } from '@/shared/lib/cn';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';
export type ButtonSize = 'sm' | 'md' | 'lg';

const BASE =
  'relative inline-flex shrink-0 select-none items-center justify-center gap-2 whitespace-nowrap rounded-lg font-semibold tracking-snug ' +
  'transition-[background-color,border-color,color,box-shadow] duration-150 ' +
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-500 ' +
  'disabled:pointer-events-none disabled:opacity-45 aria-disabled:pointer-events-none aria-disabled:opacity-45';

const VARIANTS: Record<ButtonVariant, string> = {
  primary: 'bg-primary-800 text-white shadow-xs hover:bg-primary-900 active:bg-primary-950',
  secondary:
    'border border-gray-200 bg-white text-gray-800 shadow-xs hover:border-gray-300 hover:bg-gray-50 active:bg-gray-100',
  ghost: 'text-gray-700 hover:bg-gray-100 hover:text-gray-900 active:bg-gray-200',
  danger: 'bg-danger-solid text-white shadow-xs hover:bg-danger-hover',
};

const SIZES: Record<ButtonSize, string> = {
  sm: 'h-8 px-3 text-sm [&_svg]:size-4',
  md: 'h-10 px-4 text-sm [&_svg]:size-[1.125rem]',
  lg: 'h-12 px-5 text-base [&_svg]:size-5',
};

/**
 * 버튼 스타일 클래스. <Link> 등 버튼이 아닌 요소를 버튼처럼 보이게 할 때 쓴다.
 * @example <Link to="/admin" className={buttonVariants({ variant: 'secondary' })}>관리자</Link>
 */
export function buttonVariants({
  variant = 'primary',
  size = 'md',
  fullWidth = false,
  className,
}: {
  variant?: ButtonVariant;
  size?: ButtonSize;
  fullWidth?: boolean;
  className?: string;
} = {}): string {
  return cn(BASE, VARIANTS[variant], SIZES[size], fullWidth && 'w-full', className);
}

export type BadgeTone =
  'neutral' | 'primary' | 'available' | 'missing' | 'misplaced' | 'wrong-location' | 'info';

export const BADGE_TONES: Record<BadgeTone, { box: string; dot: string }> = {
  neutral: { box: 'bg-gray-100 text-gray-700 border-gray-200', dot: 'bg-gray-400' },
  primary: { box: 'bg-primary-50 text-primary-800 border-primary-100', dot: 'bg-primary-600' },
  info: { box: 'bg-info-bg text-info-fg border-primary-100', dot: 'bg-info-solid' },
  available: {
    box: 'bg-available-bg text-available-fg border-available-border',
    dot: 'bg-available-solid',
  },
  missing: { box: 'bg-missing-bg text-missing-fg border-missing-border', dot: 'bg-missing-solid' },
  misplaced: {
    box: 'bg-misplaced-bg text-misplaced-fg border-misplaced-border',
    dot: 'bg-misplaced-solid',
  },
  'wrong-location': {
    box: 'bg-wrong-location-bg text-wrong-location-fg border-wrong-location-border',
    dot: 'bg-wrong-location-solid',
  },
};

/** 상태 점 색 클래스 (범례·차트 등에서 재사용) */
export const badgeDotClass = (tone: BadgeTone) => BADGE_TONES[tone].dot;

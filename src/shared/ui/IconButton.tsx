import type { ComponentPropsWithRef, ReactNode } from 'react';
import { cn } from '@/shared/lib/cn';
import { Spinner } from './Spinner';
import { Tooltip } from './Tooltip';

type IconButtonVariant = 'ghost' | 'secondary' | 'primary' | 'danger';

const VARIANTS: Record<IconButtonVariant, string> = {
  ghost: 'text-gray-600 hover:bg-gray-100 hover:text-gray-900 active:bg-gray-200',
  secondary:
    'border border-gray-200 bg-white text-gray-700 shadow-xs hover:bg-gray-50 hover:text-gray-900',
  primary: 'bg-primary-800 text-white hover:bg-primary-900',
  danger: 'text-danger-fg hover:bg-danger-bg',
};

const SIZES = {
  sm: 'size-8 [&_svg]:size-4',
  md: 'size-10 [&_svg]:size-5',
  lg: 'size-12 [&_svg]:size-6',
} as const;

export interface IconButtonProps extends Omit<ComponentPropsWithRef<'button'>, 'aria-label'> {
  /** 접근 가능한 이름 (필수). 아이콘만 있는 버튼이므로 스크린 리더는 이 값을 읽는다 */
  'aria-label': string;
  /** 아이콘 (lucide 아이콘 등, aria-hidden 은 자동 처리됨) */
  icon: ReactNode;
  variant?: IconButtonVariant;
  size?: keyof typeof SIZES;
  loading?: boolean;
  /** true 면 aria-label 을 툴팁으로도 보여 준다 */
  showTooltip?: boolean;
}

/** 아이콘만 있는 버튼. aria-label 이 없으면 타입 오류가 난다 */
export function IconButton({
  icon,
  variant = 'ghost',
  size = 'md',
  loading = false,
  showTooltip = false,
  className,
  disabled,
  type = 'button',
  ...props
}: IconButtonProps) {
  const button = (
    <button
      type={type}
      className={cn(
        'inline-flex shrink-0 items-center justify-center rounded-lg transition-colors duration-150',
        'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-500',
        'disabled:pointer-events-none disabled:opacity-45',
        VARIANTS[variant],
        SIZES[size],
        className,
      )}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...props}
    >
      {loading ? (
        <Spinner size="sm" />
      ) : (
        <span aria-hidden="true" className="contents">
          {icon}
        </span>
      )}
    </button>
  );
  return showTooltip ? (
    <Tooltip content={props['aria-label']} describe={false}>
      {button}
    </Tooltip>
  ) : (
    button
  );
}

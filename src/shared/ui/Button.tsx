import type { ComponentPropsWithRef, ReactNode } from 'react';
import { cn } from '@/shared/lib/cn';
import { Spinner } from './Spinner';
import { buttonVariants, type ButtonSize, type ButtonVariant } from './styles';

export interface ButtonProps extends ComponentPropsWithRef<'button'> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  /** 로딩 중: 스피너를 보이고 클릭을 막는다 (aria-busy) */
  loading?: boolean;
  /** 로딩 중 스크린 리더 안내 (기본: 처리 중) */
  loadingLabel?: string;
  /** 앞 아이콘 (lucide 아이콘 등) */
  leftIcon?: ReactNode;
  /** 뒤 아이콘 */
  rightIcon?: ReactNode;
  fullWidth?: boolean;
}

/**
 * 기본 버튼
 * - variant: primary(남색, 화면당 1개 권장) / secondary(흰 바탕 테두리) / ghost(투명) / danger
 * - size: sm 32px / md 40px / lg 48px
 */
export function Button({
  variant = 'primary',
  size = 'md',
  loading = false,
  loadingLabel = '처리 중',
  leftIcon,
  rightIcon,
  fullWidth,
  className,
  children,
  disabled,
  type = 'button',
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={buttonVariants({
        variant,
        size,
        fullWidth,
        // 로딩은 비활성처럼 흐리게 하지 않는다 (진행 중임을 보여 준다)
        className: cn(loading && 'cursor-progress disabled:opacity-100', className),
      })}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...props}
    >
      {loading ? <Spinner size={size === 'lg' ? 'md' : 'sm'} /> : leftIcon}
      {children}
      {!loading && rightIcon}
      {loading && <span className="sr-only">{loadingLabel}</span>}
    </button>
  );
}

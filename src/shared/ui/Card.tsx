import type { ComponentPropsWithRef, ReactNode } from 'react';
import { cn } from '@/shared/lib/cn';

const PADDING = { none: '', sm: 'p-4', md: 'p-5 lg:p-6', lg: 'p-6 lg:p-8' } as const;
const VARIANTS = {
  /** 기본: 흰 바탕 + 옅은 테두리 */
  outlined: 'border border-gray-200 bg-white',
  /** 살짝 떠 있는 카드 */
  elevated: 'border border-gray-100 bg-white shadow-sm',
  /** 회색 바탕 (카드 안의 카드, 보조 영역) */
  muted: 'bg-gray-50',
} as const;

export interface CardProps extends ComponentPropsWithRef<'div'> {
  variant?: keyof typeof VARIANTS;
  padding?: keyof typeof PADDING;
  /** 클릭 가능한 카드처럼 hover 효과 (실제 클릭 요소는 안쪽 링크/버튼으로 둔다) */
  interactive?: boolean;
}

/** 내용 묶음 상자 */
export function Card({
  variant = 'outlined',
  padding = 'md',
  interactive = false,
  className,
  ...props
}: CardProps) {
  return (
    <div
      className={cn(
        'rounded-xl',
        VARIANTS[variant],
        PADDING[padding],
        interactive &&
          'transition-[border-color,box-shadow] duration-150 hover:border-gray-300 hover:shadow-md focus-within:border-gray-300',
        className,
      )}
      {...props}
    />
  );
}

export interface CardHeaderProps extends Omit<ComponentPropsWithRef<'div'>, 'title'> {
  title: ReactNode;
  description?: ReactNode;
  /** 오른쪽 동작 영역 (버튼 등) */
  action?: ReactNode;
  /** 제목 요소 (기본 h3) */
  as?: 'h2' | 'h3' | 'h4';
  icon?: ReactNode;
}

/** 카드 머리: 제목 · 설명 · 오른쪽 동작 */
export function CardHeader({
  title,
  description,
  action,
  icon,
  as: Heading = 'h3',
  className,
  ...props
}: CardHeaderProps) {
  return (
    <div className={cn('mb-4 flex items-start justify-between gap-3', className)} {...props}>
      <div className="flex min-w-0 items-start gap-3">
        {icon && (
          <span
            aria-hidden="true"
            className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary-50 text-primary-700 [&_svg]:size-[1.125rem]"
          >
            {icon}
          </span>
        )}
        <div className="min-w-0">
          <Heading className="text-base font-semibold text-gray-900">{title}</Heading>
          {description && <p className="mt-0.5 text-sm text-gray-500">{description}</p>}
        </div>
      </div>
      {action && <div className="flex shrink-0 items-center gap-2">{action}</div>}
    </div>
  );
}

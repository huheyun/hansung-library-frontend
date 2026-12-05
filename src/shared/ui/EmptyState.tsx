import type { ReactNode } from 'react';
import { cn } from '@/shared/lib/cn';

export interface EmptyStateProps {
  /** lucide 아이콘 등 */
  icon?: ReactNode;
  title: ReactNode;
  description?: ReactNode;
  /** 버튼 등 다음 행동 */
  action?: ReactNode;
  /** error 면 role="alert" 와 붉은 아이콘 */
  tone?: 'neutral' | 'error';
  size?: 'sm' | 'md';
  /** 제목 요소 (기본 h3) */
  headingLevel?: 'h2' | 'h3' | 'h4';
  className?: string;
}

/** 빈 결과 · 오류 · 처음 상태 안내 */
export function EmptyState({
  icon,
  title,
  description,
  action,
  tone = 'neutral',
  size = 'md',
  headingLevel: Heading = 'h3',
  className,
}: EmptyStateProps) {
  return (
    <div
      role={tone === 'error' ? 'alert' : undefined}
      className={cn(
        'flex flex-col items-center text-center',
        size === 'md' ? 'gap-3 px-6 py-14' : 'gap-2 px-4 py-8',
        className,
      )}
    >
      {icon && (
        <span
          aria-hidden="true"
          className={cn(
            'mb-1 flex items-center justify-center rounded-full',
            size === 'md' ? 'size-12 [&_svg]:size-6' : 'size-10 [&_svg]:size-5',
            tone === 'error' ? 'bg-danger-bg text-danger-fg' : 'bg-gray-100 text-gray-500',
          )}
        >
          {icon}
        </span>
      )}
      <Heading
        className={cn('font-semibold text-gray-900', size === 'md' ? 'text-base' : 'text-sm')}
      >
        {title}
      </Heading>
      {description && (
        <p className={cn('max-w-sm text-gray-500', size === 'md' ? 'text-sm' : 'text-xs')}>
          {description}
        </p>
      )}
      {action && <div className="mt-2 flex flex-wrap justify-center gap-2">{action}</div>}
    </div>
  );
}

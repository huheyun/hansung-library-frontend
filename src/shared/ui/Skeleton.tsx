import type { ComponentPropsWithoutRef } from 'react';
import { cn } from '@/shared/lib/cn';

export interface SkeletonProps extends ComponentPropsWithoutRef<'div'> {
  /** text: 글줄 높이, rect: 상자, circle: 원 */
  shape?: 'text' | 'rect' | 'circle';
}

/**
 * 로딩 자리 표시. 장식 요소이므로 aria-hidden 이며,
 * 로딩 상태 안내는 감싸는 영역의 aria-busy 나 VisuallyHidden 텍스트로 한다.
 */
export function Skeleton({ shape = 'rect', className, ...props }: SkeletonProps) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        'animate-pulse bg-gray-100 motion-reduce:animate-none',
        shape === 'text' && 'h-3.5 rounded-sm',
        shape === 'rect' && 'rounded-lg',
        shape === 'circle' && 'rounded-full',
        className,
      )}
      {...props}
    />
  );
}

/** 여러 줄 글 자리 표시 (마지막 줄은 짧게) */
export function SkeletonText({ lines = 3, className }: { lines?: number; className?: string }) {
  return (
    <div aria-hidden="true" className={cn('flex flex-col gap-2', className)}>
      {Array.from({ length: lines }, (_, i) => (
        <Skeleton
          key={i}
          shape="text"
          className={i === lines - 1 && lines > 1 ? 'w-3/5' : 'w-full'}
        />
      ))}
    </div>
  );
}

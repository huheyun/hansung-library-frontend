import type { ComponentPropsWithoutRef } from 'react';
import { cn } from '@/shared/lib/cn';

/** 키보드 키 표시 (예: <Kbd>Enter</Kbd>) */
export function Kbd({ className, ...props }: ComponentPropsWithoutRef<'kbd'>) {
  return (
    <kbd
      className={cn(
        'inline-flex h-5 min-w-5 items-center justify-center rounded-xs border border-gray-200 border-b-gray-300 bg-gray-50 px-1.5 font-sans text-2xs font-medium text-gray-600',
        className,
      )}
      {...props}
    />
  );
}

import type { ComponentPropsWithoutRef } from 'react';

/** 화면에는 숨기고 스크린 리더에만 읽히는 텍스트 */
export function VisuallyHidden({ className, ...props }: ComponentPropsWithoutRef<'span'>) {
  return <span className={className ? `sr-only ${className}` : 'sr-only'} {...props} />;
}

import type { ComponentPropsWithRef, ReactNode } from 'react';
import { cn } from '@/shared/lib/cn';
import { Field } from './Field';

export type InputSize = 'sm' | 'md' | 'lg';

const BOX_SIZES: Record<InputSize, string> = {
  sm: 'h-8 text-sm',
  md: 'h-10 text-sm',
  lg: 'h-12 text-base',
};

/** 입력 상자 공통 클래스 (테두리·포커스·오류·비활성) — 직접 만든 입력 요소에도 쓸 수 있다 */
export const inputBoxClass =
  'flex w-full items-center gap-2 rounded-lg border border-gray-200 bg-white px-3 text-gray-900 shadow-xs ' +
  'transition-[border-color,box-shadow] duration-150 hover:border-gray-300 ' +
  'focus-within:border-primary-500 focus-within:ring-3 focus-within:ring-primary-100 ' +
  'has-[[aria-invalid=true]]:border-danger-solid has-[[aria-invalid=true]]:ring-danger-bg ' +
  'has-[:disabled]:cursor-not-allowed has-[:disabled]:bg-gray-50 has-[:disabled]:opacity-70';

export interface InputProps extends Omit<ComponentPropsWithRef<'input'>, 'size'> {
  label?: ReactNode;
  /** 레이블을 시각적으로 숨김 (스크린 리더에는 읽힘) */
  hideLabel?: boolean;
  hint?: ReactNode;
  error?: ReactNode;
  /** 왼쪽 아이콘 (장식용) */
  leftIcon?: ReactNode;
  /** 오른쪽 영역 (버튼·단위 등) */
  rightSlot?: ReactNode;
  size?: InputSize;
  /** 바깥 Field 래퍼 클래스 */
  containerClassName?: string;
}

/**
 * 텍스트 입력. label 을 주면 레이블·설명·오류가 자동으로 연결된다.
 * 레이블 없이 쓸 때는 aria-label 을 반드시 넘긴다.
 */
export function Input({
  label,
  hideLabel,
  hint,
  error,
  leftIcon,
  rightSlot,
  size = 'md',
  className,
  containerClassName,
  id,
  required,
  'aria-describedby': describedBy,
  ...props
}: InputProps) {
  return (
    <Field
      label={label}
      hideLabel={hideLabel}
      hint={hint}
      error={error}
      required={required}
      id={id}
      describedBy={describedBy}
      className={containerClassName}
    >
      {(field) => (
        <div className={cn(inputBoxClass, BOX_SIZES[size])}>
          {leftIcon && (
            <span
              aria-hidden="true"
              className="flex shrink-0 text-gray-400 [&_svg]:size-[1.125rem]"
            >
              {leftIcon}
            </span>
          )}
          <input
            {...field}
            required={required}
            className={cn(
              'h-full min-w-0 flex-1 bg-transparent outline-none placeholder:text-gray-500 disabled:cursor-not-allowed',
              className,
            )}
            {...props}
          />
          {rightSlot}
        </div>
      )}
    </Field>
  );
}

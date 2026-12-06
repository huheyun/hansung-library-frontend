import {
  useLayoutEffect,
  useMemo,
  useRef,
  type ComponentPropsWithRef,
  type ReactNode,
} from 'react';
import { cn } from '@/shared/lib/cn';
import { mergeRefs } from '@/shared/lib/mergeRefs';
import { Field } from './Field';
import { inputBoxClass } from './Input';

export interface TextareaProps extends ComponentPropsWithRef<'textarea'> {
  label?: ReactNode;
  hideLabel?: boolean;
  hint?: ReactNode;
  error?: ReactNode;
  /** 내용에 맞춰 높이를 늘린다 (maxRows 까지, 그 뒤로는 스크롤) */
  autoResize?: boolean;
  maxRows?: number;
  containerClassName?: string;
}

/** 여러 줄 입력. autoResize 로 채팅 입력창처럼 자동 높이를 쓸 수 있다 */
export function Textarea({
  label,
  hideLabel,
  hint,
  error,
  autoResize = false,
  maxRows = 6,
  rows = autoResize ? 1 : 3,
  className,
  containerClassName,
  id,
  required,
  ref,
  value,
  'aria-describedby': describedBy,
  ...props
}: TextareaProps) {
  const innerRef = useRef<HTMLTextAreaElement>(null);
  const setRef = useMemo(() => mergeRefs(innerRef, ref), [ref]);

  useLayoutEffect(() => {
    const el = innerRef.current;
    if (!autoResize || !el) return;
    el.style.height = 'auto';
    const style = getComputedStyle(el);
    const line = parseFloat(style.lineHeight) || 22;
    const extra = parseFloat(style.paddingTop) + parseFloat(style.paddingBottom);
    const max = line * maxRows + extra;
    el.style.height = `${Math.min(el.scrollHeight, max)}px`;
    el.style.overflowY = el.scrollHeight > max ? 'auto' : 'hidden';
  }, [autoResize, maxRows, value]);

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
        <div className={cn(inputBoxClass, 'items-stretch px-0')}>
          <textarea
            {...field}
            ref={setRef}
            rows={rows}
            value={value}
            required={required}
            className={cn(
              'min-h-10 w-full resize-none bg-transparent px-3 py-2 text-sm leading-[1.375rem] outline-none placeholder:text-gray-500',
              className,
            )}
            {...props}
          />
        </div>
      )}
    </Field>
  );
}

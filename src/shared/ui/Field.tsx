import { useId, type ReactNode } from 'react';
import { cn } from '@/shared/lib/cn';

export interface FieldRenderProps {
  id: string;
  /** 입력 요소에 그대로 넘길 aria 속성 */
  'aria-describedby'?: string;
  'aria-invalid'?: true;
}

export interface FieldProps {
  /** 레이블 (필수 권장. hideLabel 이면 스크린 리더에만 읽힘) */
  label?: ReactNode;
  hideLabel?: boolean;
  /** 보조 설명 */
  hint?: ReactNode;
  /** 오류 메시지. 있으면 aria-invalid + role=alert */
  error?: ReactNode;
  /** 필수 표시 (*) */
  required?: boolean;
  id?: string;
  /** 입력 요소 외부에서 이미 쓰는 aria-describedby */
  describedBy?: string;
  className?: string;
  children: (props: FieldRenderProps) => ReactNode;
}

/**
 * 폼 필드 골격: 레이블 · 입력 · 설명 · 오류를 접근성 속성으로 연결한다.
 * Input / Textarea 가 내부에서 쓰며, select 등 직접 만든 입력에도 쓸 수 있다.
 */
export function Field({
  label,
  hideLabel,
  hint,
  error,
  required,
  id: idProp,
  describedBy,
  className,
  children,
}: FieldProps) {
  const autoId = useId();
  const id = idProp ?? autoId;
  const hintId = hint ? `${id}-hint` : undefined;
  const errorId = error ? `${id}-error` : undefined;
  const ariaDescribedBy = [describedBy, hintId, errorId].filter(Boolean).join(' ') || undefined;

  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      {label && (
        <label
          htmlFor={id}
          className={cn('text-sm font-medium text-gray-700', hideLabel && 'sr-only')}
        >
          {label}
          {required && (
            <span className="ml-0.5 text-danger-fg" aria-hidden="true">
              *
            </span>
          )}
        </label>
      )}
      {children({
        id,
        'aria-describedby': ariaDescribedBy,
        'aria-invalid': error ? true : undefined,
      })}
      {hint && !error && (
        <p id={hintId} className="text-xs text-gray-500">
          {hint}
        </p>
      )}
      {error && (
        <p id={errorId} role="alert" className="text-xs font-medium text-danger-fg">
          {error}
        </p>
      )}
    </div>
  );
}

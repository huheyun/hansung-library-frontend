import { useMemo, useRef, type ReactNode } from 'react';
import { Search, X } from 'lucide-react';
import { cn } from '@/shared/lib/cn';
import { mergeRefs } from '@/shared/lib/mergeRefs';
import { Input, type InputProps } from './Input';
import { Spinner } from './Spinner';

export interface SearchInputProps extends Omit<InputProps, 'type' | 'leftIcon' | 'rightSlot'> {
  /** 지우기 버튼을 누르면 호출 (값 비우기는 호출하는 쪽에서). 지정하면 값이 있을 때 버튼이 보인다 */
  onClear?: () => void;
  clearLabel?: string;
  /** 요청 중 표시 (검색 아이콘 자리에 스피너) */
  loading?: boolean;
  /** 오른쪽 끝 추가 요소 (단축키 Kbd, 검색 버튼 등) */
  trailing?: ReactNode;
}

/**
 * 검색 입력 껍데기 (D3 검색·관리자 필터 공용)
 * - 모든 input 속성이 그대로 전달되므로 combobox ARIA(role, aria-expanded, aria-controls,
 *   aria-activedescendant)와 onKeyDown, onCompositionStart/End 를 붙여 자동완성을 만들 수 있다.
 * - 지우기 버튼은 값을 비운 뒤 입력창으로 포커스를 돌려준다.
 */
export function SearchInput({
  onClear,
  clearLabel = '검색어 지우기',
  loading = false,
  trailing,
  size = 'lg',
  value,
  ref,
  className,
  ...props
}: SearchInputProps) {
  const innerRef = useRef<HTMLInputElement>(null);
  const setRef = useMemo(() => mergeRefs(innerRef, ref), [ref]);
  const hasValue = value !== undefined && value !== null && String(value).length > 0;

  return (
    <Input
      ref={setRef}
      type="search"
      size={size}
      value={value}
      autoComplete="off"
      autoCorrect="off"
      spellCheck={false}
      enterKeyHint="search"
      className={cn('[&::-webkit-search-cancel-button]:appearance-none', className)}
      leftIcon={loading ? <Spinner size="sm" className="text-primary-600" /> : <Search />}
      rightSlot={
        (onClear && hasValue) || trailing ? (
          <span className="flex shrink-0 items-center gap-1">
            {onClear && hasValue && (
              <button
                type="button"
                aria-label={clearLabel}
                onClick={() => {
                  onClear();
                  innerRef.current?.focus();
                }}
                className="-mr-1 inline-flex size-7 items-center justify-center rounded-full text-gray-500 transition-colors hover:bg-gray-100 hover:text-gray-800"
              >
                <X aria-hidden="true" className="size-4" />
              </button>
            )}
            {trailing}
          </span>
        ) : undefined
      }
      {...props}
    />
  );
}

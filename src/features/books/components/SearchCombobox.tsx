import {
  useId,
  useState,
  type ChangeEvent,
  type CompositionEvent,
  type FormEvent,
  type KeyboardEvent,
  type Ref,
} from 'react';
import { BookOpen, CornerDownLeft } from 'lucide-react';
import type { SearchSuggestion } from '@/shared/api';
import { isImeComposing } from '@/shared/lib/ime';
import { cn } from '@/shared/lib/cn';
import { Button, SearchInput } from '@/shared/ui';
import { Highlight } from './Highlight';

export interface SearchComboboxProps {
  value: string;
  onValueChange: (value: string) => void;
  /** Enter · 검색 버튼: 디바운스를 기다리지 않고 바로 검색 */
  onSubmit: (value: string) => void;
  /** 자동완성 후보 선택 */
  onSelectSuggestion: (suggestion: SearchSuggestion) => void;
  suggestions: SearchSuggestion[];
  /** 후보가 어떤 검색어에 대한 것인지 (하이라이트 기준) */
  suggestionQuery: string;
  /** 결과 갱신 중 (검색 아이콘 자리에 스피너) */
  loading?: boolean;
  compositionProps: {
    onCompositionStart: (e: CompositionEvent<HTMLInputElement>) => void;
    onCompositionEnd: (e: CompositionEvent<HTMLInputElement>) => void;
  };
  inputRef?: Ref<HTMLInputElement>;
  className?: string;
}

/**
 * 검색 입력 + 자동완성 (WAI-ARIA combobox, 목록형 자동완성)
 * - ↓/↑: 후보 이동(목록이 닫혀 있으면 열기), Enter: 고른 후보 선택 또는 바로 검색, Esc: 닫기 → 한 번 더 누르면 지우기
 * - 포커스는 늘 입력창에 있고, 고른 후보는 aria-activedescendant 로 알린다.
 * - 한글 조합 중 Enter 는 글자 확정용이므로 무시한다.
 */
export function SearchCombobox({
  value,
  onValueChange,
  onSubmit,
  onSelectSuggestion,
  suggestions,
  suggestionQuery,
  loading = false,
  compositionProps,
  inputRef,
  className,
}: SearchComboboxProps) {
  const listId = useId();
  const hintId = useId();
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);

  // 후보 목록이 바뀌면 선택을 초기화한다 (렌더 중 파생 상태 갱신)
  const [prevSuggestions, setPrevSuggestions] = useState(suggestions);
  if (prevSuggestions !== suggestions) {
    setPrevSuggestions(suggestions);
    setActiveIndex(-1);
  }

  const expanded = open && value.trim().length > 0 && suggestions.length > 0;
  const optionId = (i: number) => `${listId}-option-${i}`;

  const close = () => {
    setOpen(false);
    setActiveIndex(-1);
  };

  const select = (s: SearchSuggestion) => {
    close();
    onSelectSuggestion(s);
  };

  const submit = () => {
    close();
    onSubmit(value);
  };

  const handleChange = (e: ChangeEvent<HTMLInputElement>) => {
    onValueChange(e.target.value);
    setOpen(true);
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (isImeComposing(e)) return;
    const n = suggestions.length;
    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        if (!expanded) {
          setOpen(true);
          if (n > 0) setActiveIndex(0);
        } else {
          setActiveIndex((i) => (i + 1) % n);
        }
        break;
      case 'ArrowUp':
        if (!expanded) return;
        e.preventDefault();
        setActiveIndex((i) => (i <= 0 ? n - 1 : i - 1));
        break;
      case 'Enter':
        // 폼 기본 제출 대신 직접 처리한다 (조합 중 Enter 이중 제출 방지)
        e.preventDefault();
        if (expanded && activeIndex >= 0 && suggestions[activeIndex]) {
          select(suggestions[activeIndex]);
        } else {
          submit();
        }
        break;
      case 'Escape':
        if (expanded) {
          e.preventDefault();
          close();
        } else if (value) {
          e.preventDefault();
          onValueChange('');
        }
        break;
      default:
        break;
    }
  };

  const handleFormSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    submit();
  };

  return (
    <div className={cn('relative', className)}>
      <form role="search" aria-label="도서 검색" onSubmit={handleFormSubmit}>
        <SearchInput
          ref={inputRef}
          label="도서 검색어"
          hideLabel
          placeholder="책 제목, 저자, 출판사 또는 초성(ㄷㅁㅇ)"
          value={value}
          onChange={handleChange}
          onKeyDown={handleKeyDown}
          onFocus={() => setOpen(true)}
          onBlur={close}
          onClear={() => {
            onValueChange('');
            close();
          }}
          loading={loading}
          role="combobox"
          aria-autocomplete="list"
          aria-expanded={expanded}
          aria-controls={listId}
          aria-activedescendant={expanded && activeIndex >= 0 ? optionId(activeIndex) : undefined}
          aria-describedby={hintId}
          containerClassName="[&>div]:h-14 [&>div]:rounded-xl [&>div]:pr-2 [&>div]:pl-4 [&>div]:shadow-sm"
          className="text-[1.0625rem]"
          trailing={
            <Button type="submit" size="sm" className="h-10 px-4">
              검색
            </Button>
          }
          {...compositionProps}
        />
      </form>
      <p id={hintId} className="sr-only">
        입력하면 바로 검색됩니다. 위아래 화살표로 추천 검색어를 고를 수 있습니다.
      </p>

      <ul
        id={listId}
        role="listbox"
        aria-label="추천 검색어"
        hidden={!expanded}
        className="absolute inset-x-0 top-full z-30 mt-2 max-h-[min(24rem,60vh)] overflow-y-auto rounded-xl border border-gray-200 bg-white py-1.5 shadow-lg"
      >
        {expanded &&
          suggestions.map((s, i) => {
            const active = i === activeIndex;
            return (
              <li
                key={s.id}
                id={optionId(i)}
                role="option"
                aria-selected={active}
                onMouseDown={(e) => e.preventDefault()}
                onMouseEnter={() => setActiveIndex(i)}
                onClick={() => select(s)}
                className={cn(
                  'mx-1.5 flex cursor-pointer items-center gap-3 rounded-lg px-3 py-2.5',
                  active ? 'bg-gray-100' : 'hover:bg-gray-50',
                )}
              >
                <BookOpen aria-hidden="true" className="size-4 shrink-0 text-gray-400" />
                <span className="min-w-0 flex-1 truncate text-sm text-gray-900">
                  <Highlight text={s.title} query={suggestionQuery} className="font-medium" />
                  <span className="ml-2 text-gray-500">
                    <Highlight text={s.author} query={suggestionQuery} />
                  </span>
                </span>
                {active && (
                  <CornerDownLeft aria-hidden="true" className="size-4 shrink-0 text-gray-400" />
                )}
              </li>
            );
          })}
      </ul>
      <p role="status" className="sr-only">
        {expanded ? `추천 검색어 ${suggestions.length}개` : ''}
      </p>
    </div>
  );
}

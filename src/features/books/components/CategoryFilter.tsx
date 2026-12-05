import { LayoutGrid } from 'lucide-react';
import { BOOK_CATEGORIES, type BookCategory } from '@/shared/lib/categories';
import { cn } from '@/shared/lib/cn';
import { CATEGORY_META } from '../lib/categoryIcons';

interface CategoryFilterProps {
  value: string | undefined;
  onChange: (category: string | undefined) => void;
  className?: string;
}

/**
 * 검색 결과 분류 필터
 * 1024px 미만은 가로로 스크롤되는 칩, 이상은 왼쪽 세로 목록으로 보인다.
 */
export function CategoryFilter({ value, onChange, className }: CategoryFilterProps) {
  const options: { value: BookCategory | undefined; label: string }[] = [
    { value: undefined, label: '전체 분야' },
    ...BOOK_CATEGORIES.map((c) => ({ value: c, label: c })),
  ];

  return (
    <div className={className}>
      <h2 className="mb-2 hidden px-3 text-xs font-semibold text-gray-500 lg:block">분야</h2>
      <ul
        aria-label="분야 필터"
        className="-mx-1 flex gap-2 overflow-x-auto px-1 py-1 [scrollbar-width:none] lg:mx-0 lg:flex-col lg:gap-0.5 lg:overflow-visible lg:px-0 [&::-webkit-scrollbar]:hidden"
      >
        {options.map((o) => {
          const selected = (value ?? undefined) === o.value;
          const Icon = o.value ? CATEGORY_META[o.value].icon : LayoutGrid;
          return (
            <li key={o.label} className="shrink-0">
              <button
                type="button"
                aria-pressed={selected}
                onClick={() => onChange(o.value)}
                className={cn(
                  'inline-flex h-9 items-center gap-2 rounded-full border px-3.5 text-sm font-medium whitespace-nowrap transition-colors',
                  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-500',
                  'lg:h-10 lg:w-full lg:rounded-lg lg:border-transparent lg:px-3',
                  selected
                    ? 'border-primary-800 bg-primary-800 text-white lg:bg-primary-50 lg:text-primary-800'
                    : 'border-gray-200 bg-white text-gray-700 hover:bg-gray-50 lg:bg-transparent lg:hover:bg-gray-100',
                )}
              >
                <Icon aria-hidden="true" className="size-4 shrink-0 max-lg:hidden" />
                {o.label}
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

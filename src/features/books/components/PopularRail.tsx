import { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, RotateCw } from 'lucide-react';
import type { Book } from '@/shared/api';
import { BookCover, Button, IconButton, Skeleton } from '@/shared/ui';

interface PopularRailProps {
  books: Book[] | undefined;
  isPending: boolean;
  isError: boolean;
  onRetry: () => void;
  onSelect: (book: Book) => void;
  /** 제목 요소 id (섹션의 aria-labelledby) */
  titleId: string;
  limit: number;
}

const prefersReducedMotion = () =>
  typeof window !== 'undefined' &&
  typeof window.matchMedia === 'function' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const ITEM = 'w-32 shrink-0 snap-start md:w-36 xl:w-[9.25rem]';

/**
 * 인기 도서 가로 레일 (scroll-snap)
 * - 목록 자체에 포커스가 가므로 ←/→ 키로 스크롤할 수 있고, 각 책은 버튼(상세 시트 열기)이다.
 * - 넓은 화면(1024px+)에서는 이전/다음 버튼을 보여 준다.
 */
export function PopularRail({
  books,
  isPending,
  isError,
  onRetry,
  onSelect,
  titleId,
  limit,
}: PopularRailProps) {
  const listRef = useRef<HTMLUListElement>(null);
  const [edges, setEdges] = useState({ start: true, end: false });

  const measure = useCallback(() => {
    const el = listRef.current;
    if (!el) return;
    const start = el.scrollLeft <= 4;
    const end = el.scrollLeft + el.clientWidth >= el.scrollWidth - 4;
    setEdges((prev) => (prev.start === start && prev.end === end ? prev : { start, end }));
  }, []);

  useEffect(() => {
    measure();
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, [measure, books]);

  const scroll = (dir: -1 | 1) => {
    const el = listRef.current;
    if (!el) return;
    el.scrollBy({
      left: dir * el.clientWidth * 0.8,
      behavior: prefersReducedMotion() ? 'auto' : 'smooth',
    });
  };

  let body;
  if (isPending) {
    body = (
      <div aria-hidden="true" className="flex gap-5 overflow-hidden">
        {Array.from({ length: 8 }, (_, i) => (
          <div key={i} className={ITEM}>
            <Skeleton className="aspect-[2/3] w-full rounded-md" />
            <Skeleton shape="text" className="mt-3 w-4/5" />
            <Skeleton shape="text" className="mt-2 w-1/2" />
          </div>
        ))}
      </div>
    );
  } else if (isError) {
    body = (
      <div
        role="alert"
        className="flex flex-col items-start gap-3 rounded-xl border border-gray-200 px-5 py-6 sm:flex-row sm:items-center sm:justify-between"
      >
        <p className="text-sm text-gray-600">인기 도서를 불러오지 못했습니다.</p>
        <Button variant="secondary" size="sm" leftIcon={<RotateCw />} onClick={onRetry}>
          다시 시도
        </Button>
      </div>
    );
  } else if (!books || books.length === 0) {
    body = <p className="text-sm text-gray-500">표시할 인기 도서가 없습니다.</p>;
  } else {
    body = (
      <ul
        id={`${titleId}-list`}
        ref={listRef}
        onScroll={measure}
        tabIndex={0}
        aria-label="인기 도서 목록"
        className="-mx-2 flex snap-x snap-mandatory scroll-px-2 gap-5 overflow-x-auto px-2 pt-1 pb-3 [scrollbar-width:none] focus-visible:rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-500 [&::-webkit-scrollbar]:hidden"
      >
        {books.map((book, index) => (
          <li key={book.barcode} className={ITEM}>
            <button
              type="button"
              onClick={() => onSelect(book)}
              aria-label={`${index + 1}위 ${book.title}, ${book.author}`}
              className="group w-full rounded-lg text-left focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary-500"
            >
              <BookCover
                title={book.title}
                author={book.author}
                kdc={book.kdc}
                imageUrl={book.image_url}
                size="fill"
                decorative
                className="transition-transform duration-200 group-hover:-translate-y-1 group-hover:shadow-md motion-reduce:transition-none motion-reduce:group-hover:translate-y-0"
              />
              <span className="mt-3 flex gap-2.5">
                <span
                  aria-hidden="true"
                  className="w-5 shrink-0 text-lg leading-5 font-bold text-primary-800 tabular-nums"
                >
                  {index + 1}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="line-clamp-2 text-sm leading-5 font-semibold break-keep text-gray-900 group-hover:text-primary-800">
                    {book.title}
                  </span>
                  <span className="mt-1 block truncate text-xs text-gray-500">{book.author}</span>
                </span>
              </span>
            </button>
          </li>
        ))}
      </ul>
    );
  }

  const showNav = !isPending && !isError && books && books.length > 0;

  return (
    <div>
      <div className="mb-5 flex items-end justify-between gap-4">
        <div>
          <h2 id={titleId} className="text-xl font-bold tracking-tight text-gray-900">
            인기 도서 TOP {limit}
          </h2>
          <p className="mt-1 text-sm text-gray-500">학술정보관에서 가장 많이 빌려 간 책이에요</p>
        </div>
        {showNav && (
          <div className="hidden gap-2 lg:flex">
            <IconButton
              variant="secondary"
              size="sm"
              icon={<ChevronLeft />}
              aria-label="이전 인기 도서 보기"
              aria-controls={`${titleId}-list`}
              disabled={edges.start}
              onClick={() => scroll(-1)}
            />
            <IconButton
              variant="secondary"
              size="sm"
              icon={<ChevronRight />}
              aria-label="다음 인기 도서 보기"
              aria-controls={`${titleId}-list`}
              disabled={edges.end}
              onClick={() => scroll(1)}
            />
          </div>
        )}
      </div>
      {body}
    </div>
  );
}

import { ChevronRight, LayoutGrid, List, MapPin, RotateCw, SearchX } from 'lucide-react';
import type { Book } from '@/shared/api';
import { getBookStatus } from '@/shared/lib/bookStatus';
import { cn } from '@/shared/lib/cn';
import {
  BookCover,
  BookStatusBadge,
  Button,
  EmptyState,
  SegmentedControl,
  Skeleton,
  Spinner,
} from '@/shared/ui';
import { Highlight } from './Highlight';

export type ResultView = 'list' | 'grid';

interface SearchResultsProps {
  query: string;
  category: string | undefined;
  books: Book[];
  total: number;
  /** 첫 결과를 아직 못 받음 (스켈레톤) */
  isPending: boolean;
  /** 이전 결과를 보여 주며 새 결과를 받는 중 */
  isUpdating: boolean;
  isError: boolean;
  hasNextPage: boolean;
  isFetchingNextPage: boolean;
  isNextPageError: boolean;
  onLoadMore: () => void;
  onRetry: () => void;
  onSelect: (book: Book) => void;
  view: ResultView;
  onViewChange: (view: ResultView) => void;
  /** 빈 결과일 때 추천할 검색어 */
  suggestedKeywords: string[];
  onPickKeyword: (keyword: string) => void;
  onClearCategory: () => void;
}

const VIEW_OPTIONS = [
  {
    value: 'list' as const,
    label: <List aria-hidden="true" className="size-4" />,
    ariaLabel: '목록으로 보기',
  },
  {
    value: 'grid' as const,
    label: <LayoutGrid aria-hidden="true" className="size-4" />,
    ariaLabel: '격자로 보기',
  },
];

function LocationText({ location }: { location: string }) {
  return (
    <span className="inline-flex items-center gap-1 text-sm font-semibold text-gray-800 tabular-nums">
      <MapPin aria-hidden="true" className="size-3.5 text-gray-400" />
      <span className="sr-only">위치 </span>
      {location}
    </span>
  );
}

function metaLine(book: Book) {
  return [book.publisher, book.year ? `${book.year}` : undefined].filter(Boolean).join(' · ');
}

function ListRow({ book, query, onSelect }: { book: Book; query: string; onSelect: () => void }) {
  const status = book.status ?? getBookStatus(book);
  const meta = metaLine(book);
  return (
    <button
      type="button"
      onClick={onSelect}
      className="group flex w-full items-center gap-4 rounded-xl px-3 py-3.5 text-left transition-colors hover:bg-gray-50 focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-primary-500 md:gap-5 md:px-4"
    >
      <BookCover
        title={book.title}
        author={book.author}
        kdc={book.kdc}
        imageUrl={book.image_url}
        size="sm"
        decorative
      />
      <span className="flex min-w-0 flex-1 flex-col gap-1">
        <span className="truncate text-base font-semibold text-gray-900 group-hover:text-primary-800">
          <Highlight text={book.title} query={query} />
        </span>
        <span className="truncate text-sm text-gray-600">
          <Highlight text={book.author} query={query} />
          {meta && <span className="text-gray-500"> · {meta}</span>}
        </span>
        <span className="mt-1 flex items-center gap-3 md:hidden">
          <LocationText location={book.location} />
          <BookStatusBadge status={status} size="sm" />
        </span>
      </span>
      <span className="hidden shrink-0 flex-col items-end gap-1.5 md:flex">
        <LocationText location={book.location} />
        <BookStatusBadge status={status} size="sm" />
      </span>
      <ChevronRight
        aria-hidden="true"
        className="size-5 shrink-0 text-gray-300 transition-colors group-hover:text-gray-500"
      />
    </button>
  );
}

export function BookGridCard({
  book,
  query,
  onSelect,
}: {
  book: Book;
  query: string;
  onSelect: () => void;
}) {
  const status = book.status ?? getBookStatus(book);
  return (
    <button
      type="button"
      onClick={onSelect}
      className="group flex w-full flex-col rounded-xl p-2 text-left transition-colors hover:bg-gray-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-500"
    >
      <BookCover
        title={book.title}
        author={book.author}
        kdc={book.kdc}
        imageUrl={book.image_url}
        size="fill"
        decorative
      />
      <span className="mt-3 line-clamp-2 text-sm leading-snug font-semibold break-keep text-gray-900 group-hover:text-primary-800">
        <Highlight text={book.title} query={query} />
      </span>
      <span className="mt-1 truncate text-xs text-gray-500">
        <Highlight text={book.author} query={query} />
      </span>
      <span className="mt-2.5 flex flex-wrap items-center gap-x-2 gap-y-1.5">
        <BookStatusBadge status={status} size="sm" />
        <span className="text-xs font-semibold text-gray-700 tabular-nums">
          <span className="sr-only">위치 </span>
          {book.location}
        </span>
      </span>
    </button>
  );
}

function ResultsSkeleton({ view }: { view: ResultView }) {
  if (view === 'grid') {
    return (
      <div aria-hidden="true" className="grid grid-cols-3 gap-4 md:grid-cols-4 xl:grid-cols-5">
        {Array.from({ length: 10 }, (_, i) => (
          <div key={i} className="p-2">
            <Skeleton className="aspect-[2/3] w-full rounded-sm" />
            <Skeleton shape="text" className="mt-3 w-4/5" />
            <Skeleton shape="text" className="mt-2 w-1/2" />
          </div>
        ))}
      </div>
    );
  }
  return (
    <div aria-hidden="true" className="flex flex-col">
      {Array.from({ length: 6 }, (_, i) => (
        <div key={i} className="flex items-center gap-5 px-4 py-3.5">
          <Skeleton className="aspect-[2/3] w-14 rounded-xs" />
          <div className="flex flex-1 flex-col gap-2.5">
            <Skeleton shape="text" className="h-4 w-2/5" />
            <Skeleton shape="text" className="w-1/3" />
          </div>
          <div className="hidden flex-col items-end gap-2 md:flex">
            <Skeleton shape="text" className="w-16" />
            <Skeleton className="h-5 w-16 rounded-full" />
          </div>
        </div>
      ))}
    </div>
  );
}

/**
 * 검색 결과: 제목 · 건수 · 보기 전환 · 목록/격자 · 더 보기
 * 스켈레톤(첫 로딩) / 이전 결과 유지 + 갱신 표시 / 빈 상태(추천 검색어) / 오류(다시 시도)
 */
export function SearchResults({
  query,
  category,
  books,
  total,
  isPending,
  isUpdating,
  isError,
  hasNextPage,
  isFetchingNextPage,
  isNextPageError,
  onLoadMore,
  onRetry,
  onSelect,
  view,
  onViewChange,
  suggestedKeywords,
  onPickKeyword,
  onClearCategory,
}: SearchResultsProps) {
  const q = query.trim();
  const heading = q ? (
    <>
      <span className="text-primary-800">‘{q}’</span> 검색 결과
    </>
  ) : (
    `${category ?? '전체'} 분야 도서`
  );
  const showCount = !isPending && !(isError && books.length === 0);

  let body;
  if (isPending) {
    body = <ResultsSkeleton view={view} />;
  } else if (isError && books.length === 0) {
    body = (
      <EmptyState
        tone="error"
        icon={<SearchX />}
        title="검색 결과를 불러오지 못했습니다."
        description="네트워크 상태를 확인한 뒤 다시 시도해 주세요."
        action={
          <Button variant="secondary" leftIcon={<RotateCw />} onClick={onRetry}>
            다시 시도
          </Button>
        }
      />
    );
  } else if (books.length === 0 && isUpdating) {
    // 이전 결과가 0건인 채로 새 검색어를 불러오는 중: 새 검색어의 '결과 없음'으로 보이지 않게 스켈레톤을 둔다
    body = <ResultsSkeleton view={view} />;
  } else if (books.length === 0) {
    body = (
      <EmptyState
        icon={<SearchX />}
        title={q ? `‘${q}’에 대한 검색 결과가 없습니다.` : '이 분야에는 도서가 없습니다.'}
        description={
          <>
            맞춤법을 확인하거나 초성으로 검색해 보세요. 예: <strong>ㄷㅁㅇ</strong> → 데미안
          </>
        }
        action={
          <div className="flex max-w-md flex-col items-center gap-3">
            {category && (
              <Button variant="secondary" size="sm" onClick={onClearCategory}>
                전체 분야에서 찾기
              </Button>
            )}
            {suggestedKeywords.length > 0 && (
              <div className="flex flex-wrap justify-center gap-2">
                <span className="w-full text-xs text-gray-500">이런 책은 어떠세요?</span>
                {suggestedKeywords.map((k) => (
                  <button
                    key={k}
                    type="button"
                    onClick={() => onPickKeyword(k)}
                    className="h-8 rounded-full border border-gray-200 bg-white px-3 text-sm text-gray-700 hover:bg-gray-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-500"
                  >
                    {k}
                  </button>
                ))}
              </div>
            )}
          </div>
        }
      />
    );
  } else {
    body = (
      <>
        {view === 'list' ? (
          <ul aria-label="검색 결과 목록" className="-mx-3 flex flex-col md:-mx-4">
            {books.map((book) => (
              <li key={book.barcode} className="border-b border-gray-100 last:border-b-0">
                <ListRow book={book} query={q} onSelect={() => onSelect(book)} />
              </li>
            ))}
          </ul>
        ) : (
          <ul
            aria-label="검색 결과 목록"
            className="-mx-2 grid grid-cols-3 gap-x-3 gap-y-5 md:grid-cols-4 xl:grid-cols-5"
          >
            {books.map((book) => (
              <li key={book.barcode}>
                <BookGridCard book={book} query={q} onSelect={() => onSelect(book)} />
              </li>
            ))}
          </ul>
        )}

        <div className="mt-8 flex flex-col items-center gap-3">
          {isNextPageError && (
            <p role="alert" className="text-sm text-danger-fg">
              결과를 더 불러오지 못했습니다.
            </p>
          )}
          {hasNextPage && (
            <Button
              variant="secondary"
              onClick={onLoadMore}
              loading={isFetchingNextPage}
              loadingLabel="결과를 더 불러오는 중"
              className="min-w-48"
            >
              더 보기
              <span className="font-normal text-gray-500 tabular-nums">
                {books.length} / {total}
              </span>
            </Button>
          )}
          {!hasNextPage && total > 10 && (
            <p className="text-sm text-gray-500">검색 결과를 모두 보았습니다.</p>
          )}
        </div>
      </>
    );
  }

  return (
    <div aria-busy={isPending || isUpdating}>
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b border-gray-100 pb-4">
        <div className="flex min-w-0 items-baseline gap-2.5">
          <h2 className="truncate text-xl font-bold tracking-tight text-gray-900">{heading}</h2>
          {showCount && (
            <span className="shrink-0 text-sm font-medium text-gray-500 tabular-nums">
              {total.toLocaleString('ko-KR')}건
            </span>
          )}
          {isUpdating && (
            <span className="inline-flex shrink-0 items-center gap-1.5 text-xs text-gray-500">
              <Spinner size="sm" />
              업데이트 중
            </span>
          )}
        </div>
        <SegmentedControl
          aria-label="결과 보기 방식"
          size="sm"
          options={VIEW_OPTIONS}
          value={view}
          onChange={onViewChange}
        />
      </div>
      <p role="status" className="sr-only">
        {showCount && !isUpdating ? `검색 결과 ${total}건` : ''}
      </p>

      <div
        className={cn(
          'pt-3 transition-opacity duration-150 motion-reduce:transition-none',
          isUpdating && 'opacity-55',
        )}
      >
        {body}
      </div>
    </div>
  );
}

import { useState } from 'react';
import { Link } from 'react-router-dom';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { ArrowRight, RotateCw, Search, SearchX } from 'lucide-react';
import { searchBooks, type Book } from '@/shared/api';
import { getBookStatus } from '@/shared/lib/bookStatus';
import { shouldHoldComposingValue, useComposition } from '@/shared/lib/ime';
import { useDebouncedValue } from '@/shared/lib/useDebouncedValue';
import {
  BookCover,
  BookStatusBadge,
  Button,
  Card,
  CardHeader,
  EmptyState,
  SearchInput,
} from '@/shared/ui';
import { BookDetailSheet } from '@/features/books/components/BookDetailSheet';
import { Highlight } from '../components/Highlight';

const RESULT_LIMIT = 6;

/**
 * 관리자 대시보드 도서 검색
 * - 입력 즉시 검색(250ms 디바운스, 한글 조합 중 끝 글자가 낱자모면 요청하지 않음), 이전 요청 취소, 이전 결과 유지
 * - 결과를 누르면 상세 시트, 더 많은 결과는 도서 목록으로 이어 준다
 */
export function AdminSearch({ className }: { className?: string }) {
  const [value, setValue] = useState('');
  const { isComposing, compositionProps } = useComposition();
  const query = useDebouncedValue(value.trim(), 250, {
    paused: shouldHoldComposingValue(value, isComposing),
  });
  const [selected, setSelected] = useState<Book | null>(null);

  const search = useQuery({
    // ['books', ...] 아래에 두어 스캔으로 도서 상태가 바뀌면 함께 갱신된다
    queryKey: ['books', 'admin-search', query],
    queryFn: ({ signal }) => searchBooks(query, { signal, limit: RESULT_LIMIT }),
    enabled: query.length > 0,
    placeholderData: keepPreviousData,
  });

  const hasQuery = query.length > 0;
  const items = search.data?.items ?? [];
  const total = search.data?.total ?? 0;
  const loading = hasQuery && search.isFetching;
  const isUpdating = search.isPlaceholderData && search.isFetching;

  // 보이는 결과의 검색어 (이전 결과를 유지하는 동안 하이라이트·링크를 그 검색어에 맞춘다)
  const [shownQuery, setShownQuery] = useState(query);
  if (search.data && !search.isPlaceholderData && shownQuery !== query) setShownQuery(query);
  const resultQuery = search.isPlaceholderData ? shownQuery : query;

  return (
    <Card className={className}>
      <CardHeader
        as="h2"
        icon={<Search />}
        title="도서 검색"
        description="제목·저자·초성(예: ㄷㅁㅇ)으로 전체 소장 도서를 찾습니다."
      />
      <SearchInput
        label="도서 검색어"
        hideLabel
        size="md"
        placeholder="책 제목 또는 저자"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onClear={() => setValue('')}
        loading={loading}
        {...compositionProps}
      />

      <div className="mt-4" aria-live="polite" aria-busy={loading || undefined}>
        {!hasQuery ? (
          <p className="text-sm text-gray-500">검색어를 입력하면 바로 결과가 나타납니다.</p>
        ) : search.isError && items.length === 0 ? (
          <EmptyState
            size="sm"
            tone="error"
            title="검색 결과를 불러오지 못했습니다."
            action={
              <Button
                variant="secondary"
                size="sm"
                leftIcon={<RotateCw />}
                onClick={() => void search.refetch()}
              >
                다시 시도
              </Button>
            }
          />
        ) : search.isPending || (isUpdating && items.length === 0) ? (
          <p className="text-sm text-gray-500">검색 중...</p>
        ) : items.length === 0 ? (
          <EmptyState
            size="sm"
            icon={<SearchX />}
            title={`'${query}'와 일치하는 책이 없습니다.`}
            description="다른 검색어나 초성으로 찾아보세요."
          />
        ) : (
          <>
            <p className="mb-2 text-xs text-gray-500">
              검색 결과 <span className="font-semibold text-gray-700">{total}</span>건
            </p>
            <ul className="-mx-2 flex flex-col">
              {items.map((book) => (
                <li key={book.barcode}>
                  <button
                    type="button"
                    onClick={() => setSelected(book)}
                    className="flex w-full items-center gap-3 rounded-lg px-2 py-2 text-left transition-colors hover:bg-gray-50"
                  >
                    <BookCover
                      title={book.title}
                      kdc={book.kdc}
                      imageUrl={book.image_url}
                      size="xs"
                      decorative
                    />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium text-gray-900">
                        <Highlight text={book.title} query={resultQuery} />
                      </span>
                      <span className="block truncate text-xs text-gray-500">
                        <Highlight text={book.author} query={resultQuery} /> · {book.location}
                      </span>
                    </span>
                    <BookStatusBadge status={getBookStatus(book)} size="sm" variant="dot" />
                  </button>
                </li>
              ))}
            </ul>
            {total > items.length && (
              <Link
                to={`/admin/books?q=${encodeURIComponent(resultQuery)}`}
                className="mt-3 inline-flex items-center gap-1 rounded-sm text-sm font-medium text-primary-700 hover:underline"
              >
                도서 목록에서 {total}건 모두 보기
                <ArrowRight aria-hidden="true" className="size-4" />
              </Link>
            )}
          </>
        )}
      </div>

      <BookDetailSheet mode="admin" book={selected} onClose={() => setSelected(null)} />
    </Card>
  );
}

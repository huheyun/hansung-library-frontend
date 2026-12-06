import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ArrowDown, ArrowUp, ArrowUpDown, Bot, Library, RotateCw, SearchX } from 'lucide-react';
import type { Book, BookStatus } from '@/shared/api';
import { BOOK_STATUS_META, getBookStatus } from '@/shared/lib/bookStatus';
import { cn } from '@/shared/lib/cn';
import { shouldHoldComposingValue, useComposition } from '@/shared/lib/ime';
import { matchBook, normalizeForSearch } from '@/shared/lib/searchMatch';
import { useDebouncedValue } from '@/shared/lib/useDebouncedValue';
import { isRobotZoneLocation } from '@/shared/lib/zones';
import {
  Badge,
  BookCover,
  BookStatusBadge,
  Button,
  Card,
  EmptyState,
  PageHeader,
  SearchInput,
  SegmentedControl,
  Skeleton,
  type SegmentedOption,
} from '@/shared/ui';
import { useToast } from '@/shared/ui/toast';
import { useRobotStatusQuery, SCANNING_POLL_MS } from '@/features/scan/api/queries';
import { useScanBookSync } from '@/features/scan/hooks/useScanBookSync';
import { BookDetailSheet } from '@/features/books/components/BookDetailSheet';
import { STATUS_ORDER, countByStatus } from '@/features/shelf/lib/shelfStatus';
import { useBooksQuery } from '../api/queries';
import { Highlight } from '../components/Highlight';

type StatusFilter = 'all' | BookStatus;
type ZoneFilter = 'all' | 'robot' | 'general';
type SortKey = 'title' | 'author' | 'location' | 'call_number' | 'barcode' | 'status';
type SortDirection = 'asc' | 'desc';

const PAGE_SIZE = 50;
const EMPTY_BOOKS: Book[] = [];
const collator = new Intl.Collator('ko', { numeric: true, sensitivity: 'base' });

const compareBooks = (a: Book, b: Book, key: SortKey): number => {
  if (key === 'status') {
    return STATUS_ORDER.indexOf(getBookStatus(a)) - STATUS_ORDER.indexOf(getBookStatus(b));
  }
  // 값이 없는 칸(청구기호 없음 등)은 방향과 관계없이 뒤로 보낸다는 규칙은 단순화를 위해 두지 않는다
  return collator.compare(a[key] || '', b[key] || '');
};

/** 텍스트 필터: 제목·저자·출판사(초성 포함) 또는 바코드·위치·청구기호 */
const matchesText = (book: Book, query: string) => {
  if (!query) return true;
  if (matchBook(book, query)) return true;
  const q = normalizeForSearch(query);
  return [book.barcode, book.location, book.call_number].some((v) =>
    normalizeForSearch(v || '').includes(q),
  );
};

/**
 * 머리 칸: 페이지를 내려도 위에 붙는다.
 * 1024px 미만은 관리자 상단 바(56px) + 탭(44px) + 테두리(1px) 아래에 붙는다.
 */
const HEAD_CELL =
  'sticky top-[6.3125rem] z-10 border-b border-gray-200 bg-gray-50/95 px-3 py-2.5 text-left text-xs font-semibold whitespace-nowrap text-gray-600 backdrop-blur-sm lg:top-0';
const BODY_CELL = 'border-b border-gray-100 px-3 py-3 align-middle xl:py-2';

/** 좁은 화면에서 숨기는 열 */
const COL_AUTHOR = 'hidden xl:table-cell';
const COL_CALL = 'hidden xl:table-cell';
const COL_BARCODE = 'hidden md:table-cell';

interface SortHeaderProps {
  sortKey: SortKey;
  sort: { key: SortKey; dir: SortDirection };
  onSort: (key: SortKey) => void;
  children: ReactNode;
  className?: string;
}

/** 정렬 가능한 열 머리글 (aria-sort + 버튼) */
function SortHeader({ sortKey, sort, onSort, children, className }: SortHeaderProps) {
  const active = sort.key === sortKey;
  const Icon = !active ? ArrowUpDown : sort.dir === 'asc' ? ArrowUp : ArrowDown;
  return (
    <th
      scope="col"
      aria-sort={active ? (sort.dir === 'asc' ? 'ascending' : 'descending') : 'none'}
      className={cn(HEAD_CELL, className)}
    >
      <button
        type="button"
        onClick={() => onSort(sortKey)}
        className={cn(
          // lg 미만(태블릿)에서는 보이는 모양은 그대로 두고 누를 수 있는 영역만 위아래로 넓힌다
          "relative -mx-1.5 inline-flex items-center gap-1 rounded-md px-1.5 py-1 transition-colors before:absolute before:-inset-y-2.5 before:inset-x-0 before:content-[''] lg:before:hidden",
          'hover:bg-gray-100 hover:text-gray-900',
          active && 'text-gray-900',
        )}
      >
        {children}
        <Icon aria-hidden="true" className={cn('size-3.5', !active && 'text-gray-400')} />
      </button>
    </th>
  );
}

/**
 * 도서 목록 (관리자)
 * - 고정 헤더, 정렬(aria-sort), 디바운스 텍스트 필터(?q= 동기화), 상태·구역 필터, 상태 배지
 * - 로봇 스캔 구역 도서는 배지로 구분한다
 * - 스캔 중이면 도서 목록을 주기적으로 다시 불러와 실시간으로 반영한다
 */
const Books = () => {
  const toast = useToast();
  const { data: robot } = useRobotStatusQuery();
  useScanBookSync(robot);
  const {
    data: books = EMPTY_BOOKS,
    isPending: isLoading,
    isError,
    isFetching,
    refetch,
  } = useBooksQuery({
    refetchInterval: robot?.status === 'scanning' ? SCANNING_POLL_MS * 2 : false,
  });

  const [searchParams, setSearchParams] = useSearchParams();
  const [text, setText] = useState(() => searchParams.get('q') ?? '');
  const { isComposing, compositionProps } = useComposition();
  const query = useDebouncedValue(text.trim(), 200, {
    paused: shouldHoldComposingValue(text, isComposing),
  });
  const [status, setStatus] = useState<StatusFilter>('all');
  const [zone, setZone] = useState<ZoneFilter>('all');
  const [sort, setSort] = useState<{ key: SortKey; dir: SortDirection }>({
    key: 'location',
    dir: 'asc',
  });
  const [selected, setSelected] = useState<Book | null>(null);

  useEffect(() => {
    if (isError) toast.error('도서 목록을 불러오는데 실패했습니다.');
  }, [isError, toast]);

  // 검색어를 URL(?q=)에 반영 (공유·뒤로 가기)
  useEffect(() => {
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        if (query) next.set('q', query);
        else next.delete('q');
        return next;
      },
      { replace: true },
    );
  }, [query, setSearchParams]);

  // 텍스트 → 구역 → 상태 순으로 거른다. 각 필터의 개수는 앞 단계 결과 기준
  const textMatched = useMemo(() => books.filter((b) => matchesText(b, query)), [books, query]);
  const zoneCounts = useMemo(() => {
    const robotCount = textMatched.filter((b) => isRobotZoneLocation(b.location)).length;
    return { all: textMatched.length, robot: robotCount, general: textMatched.length - robotCount };
  }, [textMatched]);
  const zoneMatched = useMemo(
    () =>
      zone === 'all'
        ? textMatched
        : textMatched.filter((b) => isRobotZoneLocation(b.location) === (zone === 'robot')),
    [textMatched, zone],
  );
  const statusCounts = useMemo(() => countByStatus(zoneMatched), [zoneMatched]);
  const rows = useMemo(() => {
    const filtered =
      status === 'all' ? zoneMatched : zoneMatched.filter((b) => getBookStatus(b) === status);
    const sign = sort.dir === 'asc' ? 1 : -1;
    return [...filtered].sort(
      (a, b) => sign * compareBooks(a, b, sort.key) || collator.compare(a.barcode, b.barcode),
    );
  }, [zoneMatched, status, sort]);

  // 필터·정렬이 바뀌면 다시 첫 50건부터
  const pageKey = `${query}|${zone}|${status}|${sort.key}|${sort.dir}`;
  const [paging, setPaging] = useState({ key: pageKey, limit: PAGE_SIZE });
  const limit = paging.key === pageKey ? paging.limit : PAGE_SIZE;
  const visibleRows = rows.slice(0, limit);

  const selectedBook = selected
    ? (books.find((b) => b.barcode === selected.barcode) ?? selected)
    : null;

  const handleSort = (key: SortKey) =>
    setSort((prev) =>
      prev.key === key ? { key, dir: prev.dir === 'asc' ? 'desc' : 'asc' } : { key, dir: 'asc' },
    );

  const statusOptions: SegmentedOption<StatusFilter>[] = [
    { value: 'all', label: '전체', count: zoneMatched.length },
    ...STATUS_ORDER.map((s) => ({
      value: s,
      label: BOOK_STATUS_META[s].label,
      count: statusCounts[s],
      tone: BOOK_STATUS_META[s].tone,
    })),
  ];
  const zoneOptions: SegmentedOption<ZoneFilter>[] = [
    { value: 'all', label: '모든 구역', count: zoneCounts.all },
    { value: 'robot', label: '로봇 구역', count: zoneCounts.robot, icon: <Bot /> },
    { value: 'general', label: '일반 서가', count: zoneCounts.general },
  ];

  const hasFilter = Boolean(query) || status !== 'all' || zone !== 'all';
  const resetFilters = () => {
    setText('');
    setStatus('all');
    setZone('all');
  };

  return (
    <div>
      <PageHeader
        title="도서 목록"
        description={
          isLoading
            ? '전체 소장 도서와 서가 상태를 확인합니다.'
            : `전체 소장 ${books.length.toLocaleString('ko-KR')}권 · 로봇 스캔 구역 ${books.filter((b) => isRobotZoneLocation(b.location)).length}권`
        }
      />

      {/* 필터 */}
      <div className="mb-4 flex flex-col gap-3">
        <div className="flex flex-col gap-3 md:flex-row md:items-center">
          <SearchInput
            label="도서 필터"
            hideLabel
            size="md"
            containerClassName="md:max-w-sm md:flex-1"
            placeholder="제목, 저자, 바코드, 위치로 거르기"
            value={text}
            onChange={(e) => setText(e.target.value)}
            onClear={() => setText('')}
            {...compositionProps}
          />
          <SegmentedControl
            aria-label="구역 필터"
            size="sm"
            options={zoneOptions}
            value={zone}
            onChange={setZone}
            className="self-start md:ml-auto md:self-auto"
          />
        </div>
        <SegmentedControl
          aria-label="도서 상태 필터"
          options={statusOptions}
          value={status}
          onChange={setStatus}
          className="self-start"
        />
      </div>

      {isLoading ? (
        <Card padding="none" aria-busy="true">
          <span className="sr-only">도서 목록을 불러오는 중...</span>
          <div className="flex flex-col gap-3 p-4">
            {Array.from({ length: 8 }, (_, i) => (
              <Skeleton key={i} className="h-12" />
            ))}
          </div>
        </Card>
      ) : isError && books.length === 0 ? (
        <Card>
          <EmptyState
            tone="error"
            icon={<Library />}
            title="도서 목록을 불러오지 못했습니다."
            action={
              <Button
                variant="secondary"
                leftIcon={<RotateCw />}
                loading={isFetching}
                onClick={() => void refetch()}
              >
                다시 시도
              </Button>
            }
          />
        </Card>
      ) : (
        <Card padding="none">
          <table className="w-full border-separate border-spacing-0 text-sm">
            <caption className="sr-only">도서 목록. 열 머리글 버튼으로 정렬할 수 있습니다.</caption>
            <thead>
              <tr>
                <SortHeader
                  sort={sort}
                  onSort={handleSort}
                  sortKey="title"
                  className="rounded-tl-xl pl-4 lg:pl-5"
                >
                  도서
                </SortHeader>
                <SortHeader sort={sort} onSort={handleSort} sortKey="author" className={COL_AUTHOR}>
                  저자
                </SortHeader>
                <SortHeader sort={sort} onSort={handleSort} sortKey="location">
                  위치
                </SortHeader>
                <SortHeader
                  sort={sort}
                  onSort={handleSort}
                  sortKey="call_number"
                  className={COL_CALL}
                >
                  청구기호
                </SortHeader>
                <SortHeader
                  sort={sort}
                  onSort={handleSort}
                  sortKey="barcode"
                  className={COL_BARCODE}
                >
                  바코드
                </SortHeader>
                <SortHeader
                  sort={sort}
                  onSort={handleSort}
                  sortKey="status"
                  className="rounded-tr-xl pr-4 lg:pr-5"
                >
                  상태
                </SortHeader>
              </tr>
            </thead>
            <tbody>
              {visibleRows.map((book) => {
                const robotZone = isRobotZoneLocation(book.location);
                return (
                  // 제목 버튼의 누르는 영역(after)을 행 전체로 늘린다. 탭 정지는 제목 버튼 하나
                  <tr key={book.barcode} className="group relative cursor-pointer hover:bg-gray-50">
                    <td className={cn(BODY_CELL, 'pl-4 lg:pl-5')}>
                      <div className="flex items-center gap-3">
                        <BookCover
                          title={book.title}
                          kdc={book.kdc}
                          imageUrl={book.image_url}
                          size="xs"
                          decorative
                        />
                        <div className="min-w-0">
                          <button
                            type="button"
                            onClick={() => setSelected(book)}
                            className="line-clamp-2 rounded-xs text-left font-medium text-gray-900 group-hover:text-primary-700 group-hover:underline after:absolute after:inset-0 after:content-['']"
                          >
                            <Highlight text={book.title} query={query} />
                          </button>
                          <p className="truncate text-xs text-gray-500 xl:hidden">
                            <Highlight text={book.author} query={query} />
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className={cn(BODY_CELL, COL_AUTHOR, 'text-gray-600')}>
                      <span className="line-clamp-2">
                        <Highlight text={book.author} query={query} />
                      </span>
                    </td>
                    <td className={BODY_CELL}>
                      <div className="flex flex-col items-start gap-1 xl:flex-row xl:items-center xl:gap-2">
                        <span className="font-medium whitespace-nowrap text-gray-800 tabular-nums">
                          {book.location}
                        </span>
                        {robotZone && (
                          <Badge tone="primary" size="sm" icon={<Bot />}>
                            로봇 구역
                          </Badge>
                        )}
                      </div>
                    </td>
                    <td className={cn(BODY_CELL, COL_CALL, 'text-gray-600')}>
                      {book.call_number || (
                        <>
                          <span aria-hidden="true" className="text-gray-500">
                            —
                          </span>
                          <span className="sr-only">청구기호 없음</span>
                        </>
                      )}
                    </td>
                    <td className={cn(BODY_CELL, COL_BARCODE, 'font-mono text-xs text-gray-600')}>
                      {book.barcode}
                    </td>
                    <td className={cn(BODY_CELL, 'pr-4 lg:pr-5')}>
                      <BookStatusBadge status={getBookStatus(book)} size="sm" />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>

          {rows.length === 0 && (
            <EmptyState
              icon={<SearchX />}
              title="조건에 맞는 도서가 없습니다."
              description="검색어를 바꾸거나 필터를 해제해 보세요."
              action={
                hasFilter && (
                  <Button variant="secondary" onClick={resetFilters}>
                    필터 초기화
                  </Button>
                )
              }
            />
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 lg:px-5">
            <p className="text-sm text-gray-500" aria-live="polite">
              {rows.length.toLocaleString('ko-KR')}권 중{' '}
              <span className="font-medium text-gray-700">
                {visibleRows.length.toLocaleString('ko-KR')}권
              </span>{' '}
              표시
              {hasFilter && ` (전체 ${books.length.toLocaleString('ko-KR')}권)`}
            </p>
            {rows.length > visibleRows.length && (
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setPaging({ key: pageKey, limit: limit + PAGE_SIZE })}
              >
                {Math.min(PAGE_SIZE, rows.length - visibleRows.length)}권 더 보기
              </Button>
            )}
          </div>
        </Card>
      )}

      <BookDetailSheet mode="admin" book={selectedBook} onClose={() => setSelected(null)} />
    </div>
  );
};

export default Books;

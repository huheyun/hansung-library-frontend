import { useEffect, useMemo, useState } from 'react';
import { Bot, LayoutGrid, RotateCw, SearchX } from 'lucide-react';
import type { Book, BookStatus } from '@/shared/api';
import { BOOK_STATUS_META } from '@/shared/lib/bookStatus';
import { cn } from '@/shared/lib/cn';
import {
  Button,
  Card,
  EmptyState,
  PageHeader,
  SegmentedControl,
  Skeleton,
  badgeDotClass,
  type SegmentedOption,
} from '@/shared/ui';
import { useToast } from '@/shared/ui/toast';
import { useBooksQuery } from '@/features/books/api/queries';
import { useRobotStatusQuery, SCANNING_POLL_MS } from '@/features/scan/api/queries';
import { useScanBookSync } from '@/features/scan/hooks/useScanBookSync';
import ScanProgressBar from '@/features/scan/components/ScanProgressBar';
import { BookDetailSheet } from '@/features/books/components/BookDetailSheet';
import { ShelfCard } from '../components/ShelfCard';
import { useRecentStatusChanges } from '../hooks/useRecentStatusChanges';
import { STATUS_ORDER, countByStatus, groupByLocation, robotZoneBooks } from '../lib/shelfStatus';

type Filter = 'all' | BookStatus;

const EMPTY_BOOKS: Book[] = [];

/**
 * 서가 상태 페이지
 * - 로봇 스캔 구역(1F-a-*)의 칸별 도서를 책등 타일로 보여 준다 (꽂힌 기대 순서대로)
 * - 상태별 필터(개수 포함) + 범례
 * - 스캔 중이면 지금 스캔하는 칸을 강조하고, 상태가 막 바뀐 책을 잠깐 표시한다
 * - 책을 누르면 상세 시트
 */
const BookShelf = () => {
  const toast = useToast();
  const { data: robot } = useRobotStatusQuery();
  useScanBookSync(robot);
  const isScanning = robot?.status === 'scanning';

  const {
    data: allBooks = EMPTY_BOOKS,
    isPending: isLoading,
    isError,
    refetch,
    isFetching,
  } = useBooksQuery({ refetchInterval: isScanning ? SCANNING_POLL_MS * 2 : false });
  // 일반 서가는 로봇 스캔 대상이 아니므로 로봇 구역만 보여 준다
  const books = useMemo(() => robotZoneBooks(allBooks), [allBooks]);
  const shelves = useMemo(() => groupByLocation(books), [books]);
  const counts = useMemo(() => countByStatus(books), [books]);
  const changed = useRecentStatusChanges(books);

  const [filter, setFilter] = useState<Filter>('all');
  const [selected, setSelected] = useState<Book | null>(null);
  // 시트를 연 채로 스캔 결과가 바뀌면 최신 상태를 보여 준다
  const selectedBook = selected
    ? (books.find((book) => book.barcode === selected.barcode) ?? selected)
    : null;

  useEffect(() => {
    if (isError) toast.error('도서 목록을 불러오는데 실패했습니다.');
  }, [isError, toast]);

  const statusFilter = filter === 'all' ? null : filter;
  const visibleShelves = statusFilter
    ? shelves.filter((shelf) => shelf.counts[statusFilter] > 0)
    : shelves;

  const options: SegmentedOption<Filter>[] = [
    { value: 'all', label: '전체', count: books.length },
    ...STATUS_ORDER.map((status) => ({
      value: status,
      label: BOOK_STATUS_META[status].label,
      count: counts[status],
      tone: BOOK_STATUS_META[status].tone,
    })),
  ];

  const currentLocation = isScanning ? (robot?.progress?.currentLocation ?? null) : null;

  return (
    <div>
      <PageHeader
        title="서가 상태"
        description="로봇 스캔 구역(1F-a)의 칸별 도서 상태입니다. 책을 누르면 자세한 정보를 볼 수 있어요."
      />

      {/* 스캔 진행 (본문 흐름 안에 둔다. 예전처럼 내용 위에 떠서 가리지 않는다) */}
      {isScanning && robot?.progress && (
        <Card
          padding="sm"
          className="mb-6 flex flex-col gap-3 border-primary-100 bg-primary-50/40 sm:flex-row sm:items-center sm:gap-6"
        >
          <p className="flex shrink-0 items-center gap-2 text-sm font-semibold text-primary-800">
            <Bot aria-hidden="true" className="size-5" />
            로봇 스캔 중
          </p>
          <ScanProgressBar progress={robot.progress} className="flex-1" />
        </Card>
      )}

      {/* 필터 + 범례 */}
      <div className="mb-6 flex flex-col gap-4">
        <SegmentedControl
          aria-label="도서 상태 필터"
          options={options}
          value={filter}
          onChange={setFilter}
          className="self-start"
        />
        <dl aria-label="범례" className="flex flex-wrap gap-x-6 gap-y-2 text-xs text-gray-500">
          {STATUS_ORDER.map((status) => (
            <div key={status} className="flex items-center gap-1.5">
              <dt className="flex items-center gap-1.5 font-medium text-gray-700">
                <span
                  aria-hidden="true"
                  className={cn(
                    'size-2.5 rounded-xs',
                    badgeDotClass(BOOK_STATUS_META[status].tone),
                    status === 'not-available' && 'opacity-70',
                  )}
                />
                {BOOK_STATUS_META[status].label}
              </dt>
              <dd>{BOOK_STATUS_META[status].description}</dd>
            </div>
          ))}
        </dl>
      </div>

      <p className="sr-only" aria-live="polite">
        {statusFilter
          ? `${BOOK_STATUS_META[statusFilter].label} ${counts[statusFilter]}권을 표시합니다.`
          : ''}
      </p>

      {isLoading ? (
        <div className="grid gap-4 xl:grid-cols-2" aria-busy="true">
          <span className="sr-only">서가 상태를 불러오는 중...</span>
          {Array.from({ length: 4 }, (_, i) => (
            <Skeleton key={i} className="h-60 rounded-xl" />
          ))}
        </div>
      ) : isError && books.length === 0 ? (
        <Card>
          <EmptyState
            tone="error"
            icon={<LayoutGrid />}
            title="서가 상태를 불러오지 못했습니다."
            description="네트워크 상태를 확인한 뒤 다시 시도해 주세요."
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
      ) : visibleShelves.length === 0 ? (
        <Card>
          <EmptyState
            icon={<SearchX />}
            title={
              statusFilter
                ? `'${BOOK_STATUS_META[statusFilter].label}' 상태인 책이 없습니다.`
                : '로봇 구역에 도서가 없습니다.'
            }
            action={
              statusFilter && (
                <Button variant="secondary" onClick={() => setFilter('all')}>
                  전체 보기
                </Button>
              )
            }
          />
        </Card>
      ) : (
        <div className="grid gap-4 xl:grid-cols-2">
          {visibleShelves.map((shelf) => (
            <ShelfCard
              key={shelf.location}
              shelf={shelf}
              filter={statusFilter}
              scanning={currentLocation === shelf.location}
              changed={changed}
              onSelect={setSelected}
            />
          ))}
        </div>
      )}

      <BookDetailSheet mode="admin" book={selectedBook} onClose={() => setSelected(null)} />
    </div>
  );
};

export default BookShelf;

import { useEffect, useMemo, useState } from 'react';
import { PageHeader } from '@/shared/ui/PageHeader';
import { useToast } from '@/shared/ui/toast';
import type { Book, BookStatus, ShelfLocation } from '@/shared/api';
import { getBookStatus } from '@/shared/lib/bookStatus';
import { isRobotZoneLocation } from '@/shared/lib/zones';
import { useBooksQuery } from '@/features/books/api/queries';
import { DEFAULT_BOOK_COVER, handleCoverError } from '@/features/books/lib/cover';
import { useRobotStatusQuery, SCANNING_POLL_MS } from '@/features/scan/api/queries';
import { useScanBookSync } from '@/features/scan/hooks/useScanBookSync';
import ScanProgressBar from '@/features/scan/components/ScanProgressBar';
import './BookShelf.css';

/** 책장 그리드에 표시할 도서 항목 */
interface ShelfItem {
  title: string;
  barcode: string;
  image_url: string;
  status_label: string;
  color_class: BookStatus;
}

type GroupedShelves = [ShelfLocation, ShelfItem[]][];

interface StatusCounts {
  available: number;
  notAvailable: number;
  misplaced: number;
  wrongLocation: number;
}

/** 책장 화면의 상태 라벨 */
const STATUS_LABELS: Record<BookStatus, string> = {
  available: '책 있음',
  'not-available': '책이 없음',
  misplaced: '순서 잘못됨',
  'wrong-location': '잘못 배치됨',
};

/**
 * 도서를 위치별로 그룹화하는 함수
 * 위치 목록은 데이터에서 뽑아내며, 처음 등장한 순서를 유지한다.
 * 같은 칸 안에서는 기대 순서(position) 순으로 정렬한다.
 */
const groupBooksByLocation = (books: Book[]): GroupedShelves => {
  const grouped = new Map<ShelfLocation, Book[]>();

  books.forEach((book) => {
    const list = grouped.get(book.location);
    if (list) list.push(book);
    else grouped.set(book.location, [book]);
  });

  return [...grouped].map(([location, shelfBooks]) => [
    location,
    [...shelfBooks]
      .sort((a, b) => a.position - b.position)
      .map((book) => {
        const status = getBookStatus(book);
        return {
          title: book.title,
          barcode: book.barcode,
          image_url: book.image_url || DEFAULT_BOOK_COVER,
          status_label: STATUS_LABELS[status],
          color_class: status,
        };
      }),
  ]);
};

/**
 * 상태별 도서 개수를 계산하는 함수
 */
const calculateStatusCounts = (books: Book[]): StatusCounts => {
  const counts: StatusCounts = {
    available: 0,
    notAvailable: 0,
    misplaced: 0,
    wrongLocation: 0,
  };

  books.forEach((book) => {
    switch (getBookStatus(book)) {
      case 'available':
        counts.available++;
        break;
      case 'wrong-location':
        counts.wrongLocation++;
        break;
      case 'misplaced':
        counts.misplaced++;
        break;
      default:
        counts.notAvailable++;
    }
  });

  return counts;
};

const EMPTY_BOOKS: Book[] = [];

/**
 * 책장 상태 페이지 컴포넌트
 * 도서를 책장 위치별로 그리드 형태로 표시
 * 상태별 필터링 및 실시간 업데이트 기능 포함 (로봇 스캔 중이면 칸마다 갱신)
 */
const BookShelf = () => {
  const toast = useToast();
  // 로봇 상태 (스캔 진행 상황 표시 + 칸을 마칠 때마다 도서 목록 갱신)
  const { data: robot } = useRobotStatusQuery();
  useScanBookSync(robot);
  const isScanning = robot?.status === 'scanning';

  // 도서 목록
  const {
    data: allBooks = EMPTY_BOOKS,
    isPending: isLoading,
    isError,
    refetch,
  } = useBooksQuery({ refetchInterval: isScanning ? SCANNING_POLL_MS * 2 : false });
  // 서가 상태 화면은 로봇이 스캔하는 구역(1F-a-*)만 보여 준다 (일반 서가는 스캔 대상이 아님)
  const books = useMemo(
    () => allBooks.filter((book) => isRobotZoneLocation(book.location)),
    [allBooks],
  );

  // 필터 상태 관리
  const [currentFilter, setCurrentFilter] = useState<BookStatus | null>(null);

  // 위치별 그룹 / 상태별 개수 (도서 목록에서 파생)
  const groupedShelves = useMemo(() => groupBooksByLocation(books), [books]);
  const statusCounts = useMemo(() => calculateStatusCounts(books), [books]);

  // 도서 목록 로드 실패 알림
  useEffect(() => {
    if (isError) toast.error('도서 목록을 불러오는데 실패했습니다.');
  }, [isError, toast]);

  /**
   * 상태별 필터링 함수
   * @param {string} status - 필터할 상태
   */
  const filterStatus = (status: BookStatus) => {
    setCurrentFilter(currentFilter === status ? null : status);
  };

  /**
   * 모든 도서 표시 함수
   */
  const showAll = () => {
    setCurrentFilter(null);
  };

  /**
   * 필터링된 책장 아이템을 반환하는 함수
   * @param {Array} shelves - 책장 아이템 배열
   * @returns {Array} 필터링된 책장 아이템 배열
   */
  const getFilteredShelves = (shelves: ShelfItem[]) => {
    if (!currentFilter) return shelves;

    return shelves.filter((shelf) => shelf.color_class === currentFilter);
  };

  return (
    <div className="book-shelf-page">
      {/* 헤더 컴포넌트 */}
      <PageHeader title="서가 상태" description="로봇 스캔 구역(1F-a)의 칸별 도서 상태입니다." />

      <div className="book-shelf-main">
        {/* 상태별 개수 요약 */}
        <div className="status-summary">
          <p>
            책 있음: <span id="available-count">{statusCounts.available}</span>
          </p>
          <p>
            책 없음: <span id="not-available-count">{statusCounts.notAvailable}</span>
          </p>
          <p>
            순서 잘못됨: <span id="misplaced-count">{statusCounts.misplaced}</span>
          </p>
          <p>
            잘못 배치됨: <span id="wrong-location-count">{statusCounts.wrongLocation}</span>
          </p>
          {/* 스캔 진행 상황 (스캔 중일 때만) */}
          {isScanning && robot?.progress && (
            <div className="shelf-scan-progress">
              <p>🤖 로봇 스캔 중</p>
              <ScanProgressBar progress={robot.progress} />
            </div>
          )}
        </div>

        {/* 상태별 필터 버튼 */}
        <div className="filter-buttons">
          <button
            className={`filter-available ${currentFilter === 'available' ? 'active' : ''}`}
            onClick={() => filterStatus('available')}
          >
            책 있음
          </button>
          <button
            className={`filter-not-available ${currentFilter === 'not-available' ? 'active' : ''}`}
            onClick={() => filterStatus('not-available')}
          >
            책 없음
          </button>
          <button
            className={`filter-misplaced ${currentFilter === 'misplaced' ? 'active' : ''}`}
            onClick={() => filterStatus('misplaced')}
          >
            순서 잘못됨
          </button>
          <button
            className={`filter-wrong-location ${currentFilter === 'wrong-location' ? 'active' : ''}`}
            onClick={() => filterStatus('wrong-location')}
          >
            잘못 배치됨
          </button>
          <button className="filter-all" onClick={showAll}>
            전체 보기
          </button>
        </div>

        {/* 책장 그리드 */}
        <section className="shelf-grid-section">
          {isLoading ? (
            <div className="loading-container">
              <div className="loading-spinner"></div>
              <p>책장 상태를 불러오는 중...</p>
            </div>
          ) : isError && books.length === 0 ? (
            <div className="loading-container">
              <p>책장 상태를 불러오지 못했습니다.</p>
              <button className="filter-all" onClick={() => void refetch()}>
                다시 시도
              </button>
            </div>
          ) : (
            <div className="shelf-grid">
              {groupedShelves.map(([location, shelves]) => {
                const filteredShelves = getFilteredShelves(shelves);

                // 필터가 적용되어 있고 해당 위치에 필터링된 결과가 없으면 표시하지 않음
                if (currentFilter && filteredShelves.length === 0) {
                  return null;
                }

                const isCurrent = isScanning && robot?.progress?.currentLocation === location;

                return (
                  <div key={location} className="shelf-group" aria-busy={isCurrent || undefined}>
                    <div className="shelf-title">
                      {location}
                      {isCurrent && ' · 스캔 중'}
                    </div>
                    <div className="shelf-items">
                      {filteredShelves.map((shelf, index) => (
                        <div
                          key={`${shelf.barcode}-${index}`}
                          className={`shelf-item ${shelf.color_class}`}
                        >
                          <div className="title" title={shelf.title}>
                            {shelf.title}
                          </div>
                          <div className="barcode">{shelf.barcode}</div>
                          <img src={shelf.image_url} alt="책 이미지" onError={handleCoverError} />
                          <div className="status-label">{shelf.status_label}</div>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
};

export default BookShelf;

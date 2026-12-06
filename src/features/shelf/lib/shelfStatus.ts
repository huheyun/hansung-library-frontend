import type { Book, BookStatus, ShelfLocation } from '@/shared/api';
import { getBookStatus } from '@/shared/lib/bookStatus';
import { isRobotZoneLocation } from '@/shared/lib/zones';

/** 화면에 상태를 나열하는 순서 (정상 → 문제 심각도 순) */
export const STATUS_ORDER: readonly BookStatus[] = [
  'available',
  'not-available',
  'misplaced',
  'wrong-location',
];

export type StatusCounts = Record<BookStatus, number>;

/** 상태별 권수 */
export function countByStatus(books: readonly Book[]): StatusCounts {
  const counts: StatusCounts = {
    available: 0,
    'not-available': 0,
    misplaced: 0,
    'wrong-location': 0,
  };
  for (const book of books) counts[getBookStatus(book)]++;
  return counts;
}

export interface ShelfGroup {
  location: ShelfLocation;
  /** 기대 순서(position)대로 정렬한 도서 */
  books: Book[];
  counts: StatusCounts;
}

/**
 * 칸(location)별로 묶는다. 칸 순서는 데이터에 처음 등장한 순서,
 * 칸 안에서는 기대 순서(position) 순.
 */
export function groupByLocation(books: readonly Book[]): ShelfGroup[] {
  const grouped = new Map<ShelfLocation, Book[]>();
  for (const book of books) {
    const list = grouped.get(book.location);
    if (list) list.push(book);
    else grouped.set(book.location, [book]);
  }
  return [...grouped].map(([location, list]) => {
    const sorted = [...list].sort((a, b) => a.position - b.position);
    return { location, books: sorted, counts: countByStatus(sorted) };
  });
}

/** 로봇 스캔 구역(1F-a-*) 도서만 */
export function robotZoneBooks(books: readonly Book[]): Book[] {
  return books.filter((book) => isRobotZoneLocation(book.location));
}

/** 0~100 정수 백분율 (전체가 0이면 0) */
export function percent(part: number, total: number): number {
  return total > 0 ? Math.round((part / total) * 100) : 0;
}

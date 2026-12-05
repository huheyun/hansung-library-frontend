import type { Book, BookStatus } from '@/shared/api/types';

/**
 * 도서 플래그(available / wrong-location / misplaced)로 상태를 판정한다.
 * 우선순위: 책 있음 > 위치 잘못됨 > 순서 바뀜 > 책 없음 (기존 화면 로직과 동일)
 */
export function getBookStatus(
  book: Pick<Book, 'available' | 'misplaced' | 'wrong-location'>,
): BookStatus {
  if (book.available) return 'available';
  if (book['wrong-location']) return 'wrong-location';
  if (book.misplaced) return 'misplaced';
  return 'not-available';
}

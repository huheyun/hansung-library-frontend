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

/**
 * status 필드가 있으면 그것을, 없으면 플래그(available 등)로 판정한다.
 * 둘 다 없으면(플래그 없는 챗봇 추천 등) undefined — 상태를 알 수 없음
 */
export function resolveBookStatus(
  book: { status?: BookStatus } & Partial<Pick<Book, 'available' | 'misplaced' | 'wrong-location'>>,
): BookStatus | undefined {
  if (book.status) return book.status;
  if (book.available === undefined) return undefined;
  return getBookStatus({
    available: book.available,
    misplaced: book.misplaced ?? false,
    'wrong-location': book['wrong-location'] ?? false,
  });
}

/** 도서 상태 표시 정보 (라벨·설명). 색은 theme.css 의 상태 토큰(available/missing/misplaced/wrong-location)을 쓴다 */
export const BOOK_STATUS_META: Record<
  BookStatus,
  {
    label: string;
    description: string;
    tone: 'available' | 'missing' | 'misplaced' | 'wrong-location';
  }
> = {
  available: { label: '책 있음', description: '제자리에 꽂혀 있어요', tone: 'available' },
  'not-available': { label: '책 없음', description: '서가에서 찾을 수 없어요', tone: 'missing' },
  misplaced: {
    label: '순서 바뀜',
    description: '같은 칸에 있지만 순서가 달라요',
    tone: 'misplaced',
  },
  'wrong-location': {
    label: '위치 잘못됨',
    description: '다른 칸에 꽂혀 있어요',
    tone: 'wrong-location',
  },
};

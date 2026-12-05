import { useQuery } from '@tanstack/react-query';
import { getPopularBooks, searchBooks } from '@/shared/api';

/**
 * 사용자 홈 쿼리 키
 * 모두 ['books', ...] 아래에 두어 도서 상태가 바뀌면(스캔 등) ['books'] 무효화로 함께 갱신된다.
 */
export const userBookKeys = {
  all: ['books'] as const,
  search: (query: string) => ['books', 'search', query] as const,
  popular: (limit: number) => ['books', 'popular', limit] as const,
};

/**
 * 도서 검색 쿼리
 * @param query 제출된 검색어. null 이면 아직 검색하지 않은 상태로 보고 요청하지 않는다.
 */
export function useBookSearch(query: string | null) {
  return useQuery({
    queryKey: userBookKeys.search(query ?? ''),
    queryFn: ({ signal }) => searchBooks(query ?? '', { signal }),
    enabled: query !== null,
  });
}

/** 인기 도서 TOP N 쿼리 */
export function usePopularBooks(limit = 10) {
  return useQuery({
    queryKey: userBookKeys.popular(limit),
    queryFn: ({ signal }) => getPopularBooks(limit, { signal }),
    staleTime: 5 * 60_000,
  });
}

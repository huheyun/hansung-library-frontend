import { useQuery } from '@tanstack/react-query';
import { getPopularBooks } from '@/shared/api';

/**
 * 사용자 홈 쿼리 키
 * 모두 ['books', ...] 아래에 두어 도서 상태가 바뀌면(스캔 등) ['books'] 무효화로 함께 갱신된다.
 */
export const userBookKeys = {
  all: ['books'] as const,
  popular: (limit: number) => ['books', 'popular', limit] as const,
};

/** 인기 도서 TOP N 쿼리 */
export function usePopularBooks(limit = 10) {
  return useQuery({
    queryKey: userBookKeys.popular(limit),
    queryFn: ({ signal }) => getPopularBooks(limit, { signal }),
    staleTime: 5 * 60_000,
  });
}

import { useQuery } from '@tanstack/react-query';
import { getBooks } from '@/shared/api';

/** 도서 목록 쿼리 키 (스캔 완료 시 이 키를 무효화한다) */
export const booksQueryKey = ['books'] as const;

interface UseBooksQueryOptions {
  /** 주기적 갱신 간격(ms). 스캔 중 실시간 반영에 사용 */
  refetchInterval?: number | false;
}

/** 전체 도서 목록 (GET /api/books) */
export function useBooksQuery({ refetchInterval = false }: UseBooksQueryOptions = {}) {
  return useQuery({
    queryKey: booksQueryKey,
    queryFn: getBooks,
    refetchInterval,
  });
}

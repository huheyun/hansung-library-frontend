import { keepPreviousData, useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { getSearchSuggestions, searchBooks } from '@/shared/api';
import { SEARCH_PAGE_SIZE, isSearchableQuery, type SearchFilters } from '../lib/searchQuery';

/**
 * 검색 쿼리 키
 * ['books', ...] 아래에 두어 스캔 등으로 도서 상태가 바뀌면 ['books'] 무효화로 함께 갱신된다.
 */
export const searchKeys = {
  all: ['books', 'search'] as const,
  results: (q: string, filters: SearchFilters) =>
    ['books', 'search', q, { category: filters.category ?? null }] as const,
  suggest: (q: string) => ['books', 'suggest', q] as const,
};

/**
 * 검색을 실행할 조건: URL 에 검색어가 있거나, 검색어 없이 분류만 골랐을 때(분류 둘러보기).
 * 최소 글자 수(isSearchableQuery)는 입력 즉시 검색이 URL 에 쓰기 전에 거른다. Enter 로 직접 검색한 1글자 영문 등은 그대로 검색한다.
 */
export function shouldSearch(q: string, filters: SearchFilters): boolean {
  return q.trim().length > 0 || Boolean(filters.category);
}

/**
 * 검색 결과 (페이지 단위 '더 보기')
 * - queryFn 의 signal 을 axios 에 넘긴다: 검색어가 바뀌어 이전 쿼리를 아무도 보지 않으면 요청이 취소된다.
 * - placeholderData: keepPreviousData → 새 결과가 올 때까지 이전 결과를 유지한다 (isPlaceholderData 로 '갱신 중' 표시).
 */
export function useSearchResults(q: string, filters: SearchFilters) {
  const query = q.trim();
  return useInfiniteQuery({
    queryKey: searchKeys.results(query, filters),
    queryFn: ({ pageParam, signal }) =>
      searchBooks(query, {
        signal,
        limit: SEARCH_PAGE_SIZE,
        offset: pageParam,
        category: filters.category,
      }),
    initialPageParam: 0,
    getNextPageParam: (lastPage, pages) => {
      const loaded = pages.reduce((n, p) => n + p.items.length, 0);
      return lastPage.items.length > 0 && loaded < lastPage.total ? loaded : undefined;
    },
    enabled: shouldSearch(query, filters),
    placeholderData: keepPreviousData,
    staleTime: 30_000,
  });
}

/** 자동완성 후보 (최대 8개) */
export function useSearchSuggestions(q: string, enabled: boolean) {
  const query = q.trim();
  return useQuery({
    queryKey: searchKeys.suggest(query),
    queryFn: ({ signal }) => getSearchSuggestions(query, { signal }),
    enabled: enabled && isSearchableQuery(query),
    placeholderData: keepPreviousData,
    staleTime: 60_000,
  });
}

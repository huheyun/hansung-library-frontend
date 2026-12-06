import { isAxiosError } from 'axios';
import { apiClient } from './client';
import type {
  Book,
  SearchParams,
  SearchResponse,
  SearchSuggestion,
  BookGuideCancelRequest,
  BookGuideCancelResponse,
  BookGuideRequest,
  BookGuideResponse,
} from './types';

/** 모든 도서 목록 조회 (GET /api/books) */
export async function getBooks(): Promise<Book[]> {
  const { data } = await apiClient.get<Book[]>('/api/books');
  return data;
}

/** 요청 취소용 옵션 (TanStack Query 의 queryFn({ signal }) 을 그대로 넘긴다) */
interface RequestOptions {
  signal?: AbortSignal;
}

const byLoanCount = (a: Book, b: Book) => (b.loanCount ?? 0) - (a.loanCount ?? 0);

/**
 * 인기 도서 TOP N — 대출 수(loanCount) 기준 (GET /api/books/popular?limit=N)
 * 원본 백엔드에는 이 엔드포인트가 없으므로 404 면 전체 목록을 받아 클라이언트에서 정렬한다.
 */
export async function getPopularBooks(
  limit = 10,
  { signal }: RequestOptions = {},
): Promise<Book[]> {
  try {
    const { data } = await apiClient.get<Book[]>('/api/books/popular', {
      params: { limit },
      signal,
    });
    return data.slice(0, limit);
  } catch (error) {
    if (isAxiosError(error) && error.response?.status === 404) {
      const books = await getBooks();
      return [...books].sort(byLoanCount).slice(0, limit);
    }
    throw error;
  }
}

/**
 * 도서 검색 (GET /api/search?query=&limit=&offset=&category=)
 * - 데모(목): 제목/저자/출판사 + 초성 검색, 순위 정렬, { items, total } 응답
 * - 원본 백엔드: Book[] 응답 → 여기서 { items, total } 로 맞추고 limit/offset 을 적용한다
 */
export async function searchBooks(
  query: string,
  { signal, limit, offset, category }: SearchParams & RequestOptions = {},
): Promise<SearchResponse> {
  const { data } = await apiClient.get<SearchResponse | Book[]>('/api/search', {
    params: { query, limit, offset, category },
    signal,
  });
  if (Array.isArray(data)) {
    const start = offset ?? 0;
    const items = data.slice(start, limit === undefined ? undefined : start + limit);
    return { items, total: data.length };
  }
  return data;
}

/**
 * 자동완성 후보 최대 8개 (GET /api/search/suggest?query=)
 * 원본 백엔드에는 없으므로 404 면 일반 검색 결과에서 만든다.
 */
export async function getSearchSuggestions(
  query: string,
  { signal }: RequestOptions = {},
): Promise<SearchSuggestion[]> {
  try {
    const { data } = await apiClient.get<SearchSuggestion[]>('/api/search/suggest', {
      params: { query },
      signal,
    });
    return data;
  } catch (error) {
    if (isAxiosError(error) && error.response?.status === 404) {
      const { items } = await searchBooks(query, { signal, limit: 8 });
      return items.map(({ barcode, title, author }) => ({ id: barcode, title, author }));
    }
    throw error;
  }
}

/** 로봇 도서 안내 요청 (POST /api/book-click) */
export async function postBookLocation(payload: BookGuideRequest): Promise<BookGuideResponse> {
  const { data } = await apiClient.post<BookGuideResponse>('/api/book-click', payload);
  return data;
}

/** 로봇 도서 안내 취소 (POST /api/book-cancel) */
export async function postBookCancel(
  payload: BookGuideCancelRequest,
): Promise<BookGuideCancelResponse> {
  const { data } = await apiClient.post<BookGuideCancelResponse>('/api/book-cancel', payload);
  return data;
}

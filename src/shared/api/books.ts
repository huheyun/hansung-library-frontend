import { apiClient } from './client';
import type {
  Book,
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

/**
 * 인기 도서 TOP N (GET /api/books?sort=popular&limit=N)
 * 원본 백엔드는 쿼리 파라미터를 무시하고 전체 목록을 주므로 클라이언트에서도 limit 만큼 자른다.
 */
export async function getPopularBooks(limit = 10): Promise<Book[]> {
  const { data } = await apiClient.get<Book[]>('/api/books', {
    params: { sort: 'popular', limit },
  });
  return data.slice(0, limit);
}

/** 도서 검색 - 제목/저자 포함 여부 (GET /api/search?query=) */
export async function searchBooks(query: string): Promise<Book[]> {
  const { data } = await apiClient.get<Book[]>('/api/search', { params: { query } });
  return data;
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

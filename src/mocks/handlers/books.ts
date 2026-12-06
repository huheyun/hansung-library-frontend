import { http, HttpResponse } from 'msw';
import type {
  Book,
  BookGuideCancelRequest,
  BookGuideCancelResponse,
  BookGuideRequest,
  BookGuideResponse,
  SearchResponse,
  SearchSuggestion,
} from '@/shared/api/types';
import { db } from '../db';
import { API, networkDelay } from './utils';

/** 정수 쿼리 파라미터 (없거나 잘못되면 undefined) */
const intParam = (params: URLSearchParams, key: string): number | undefined => {
  const raw = params.get(key);
  if (raw === null || raw === '') return undefined;
  const n = Number(raw);
  return Number.isInteger(n) && n >= 0 ? n : undefined;
};

/**
 * 검색 지연 흉내: 150~450ms. 검색어가 짧을수록(결과가 많을수록) 오래 걸린다.
 * 디바운스·이전 요청 취소(AbortSignal)를 화면에서 확인할 수 있도록 일부러 넣는다.
 */
export function searchLatency(query: string): number {
  const len = query.trim().length;
  const base = 450 - Math.min(len, 6) * 45; // 1글자 405ms … 6글자 이상 180ms
  const jitter = (query.length * 37) % 40; // 같은 검색어는 같은 지연
  return Math.max(150, Math.min(450, base + jitter - 20));
}

export const booksHandlers = [
  // 책 목록 조회
  // (목 전용 확장) ?sort=popular&limit=N → 대출 수 기준 인기 도서 TOP N (GET /api/books/popular 와 같음)
  http.get(`${API}/books`, async ({ request }) => {
    await networkDelay();
    const params = new URL(request.url).searchParams;
    if (params.get('sort') === 'popular') {
      return HttpResponse.json<Book[]>(db.getPopularBooks(intParam(params, 'limit')));
    }
    return HttpResponse.json<Book[]>(db.getBooks());
  }),

  // (목 전용 확장) 인기 도서: 대출 수 내림차순
  http.get(`${API}/books/popular`, async ({ request }) => {
    await networkDelay();
    const params = new URL(request.url).searchParams;
    return HttpResponse.json<Book[]>(db.getPopularBooks(intParam(params, 'limit') ?? 10));
  }),

  // 책 검색: 제목/저자/출판사 + 초성, 순위(완전 > 앞부분 > 포함 > 초성), 페이지네이션
  // 원본 백엔드는 Book[] 을 돌려주지만 데모는 { items, total } 을 돌려준다 (클라이언트가 둘 다 처리)
  http.get(`${API}/search`, async ({ request }) => {
    const params = new URL(request.url).searchParams;
    const query = params.get('query') ?? '';
    await networkDelay(searchLatency(query));
    return HttpResponse.json<SearchResponse>(
      db.searchBooks(query, {
        limit: intParam(params, 'limit'),
        offset: intParam(params, 'offset'),
        category: params.get('category') || undefined,
      }),
    );
  }),

  // 자동완성: 최대 8개 { id, title, author }. 검색보다 빠르게 응답한다
  http.get(`${API}/search/suggest`, async ({ request }) => {
    const query = new URL(request.url).searchParams.get('query') ?? '';
    await networkDelay(80 + (query.length % 4) * 20);
    return HttpResponse.json<SearchSuggestion[]>(db.suggest(query));
  }),

  // 로봇 도서 안내 요청
  http.post(`${API}/book-click`, async ({ request }) => {
    await networkDelay(300);
    const body = (await request.json()) as Partial<BookGuideRequest> | null;
    const barcode = body?.id;
    if (!barcode) {
      return HttpResponse.json({ error: 'id is required' }, { status: 400 });
    }
    const book = db.findBook(barcode);
    const req = db.addGuideRequest(barcode, body.title ?? book?.title ?? '');
    return HttpResponse.json<BookGuideResponse>({
      success: true,
      requestId: req.requestId,
      message: `'${req.title}' 위치 안내를 시작합니다.`,
    });
  }),

  // 로봇 도서 안내 취소
  http.post(`${API}/book-cancel`, async ({ request }) => {
    await networkDelay();
    const body = (await request.json()) as Partial<BookGuideCancelRequest> | null;
    if (!body?.id) {
      return HttpResponse.json({ error: 'id is required' }, { status: 400 });
    }
    const cancelled = db.cancelGuideRequest(body.id, body.requestId ?? null);
    return HttpResponse.json<BookGuideCancelResponse>({
      success: true,
      message: cancelled > 0 ? '안내가 취소되었습니다.' : '취소할 안내 요청이 없습니다.',
    });
  }),
];

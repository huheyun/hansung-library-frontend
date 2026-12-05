import { http, HttpResponse } from 'msw';
import type {
  Book,
  BookGuideCancelRequest,
  BookGuideCancelResponse,
  BookGuideRequest,
  BookGuideResponse,
} from '@/shared/api/types';
import { db } from '../db';
import { API, networkDelay } from './utils';

export const booksHandlers = [
  // 책 목록 조회
  // (목 전용 확장) ?sort=popular&limit=N → 인기 도서 TOP N. 대출 통계가 없으므로 fixture 순서를 인기 순위로 본다
  http.get(`${API}/books`, async ({ request }) => {
    await networkDelay();
    const params = new URL(request.url).searchParams;
    const books = db.getBooks();
    if (params.get('sort') === 'popular') {
      const limit = Number(params.get('limit'));
      return HttpResponse.json<Book[]>(
        Number.isInteger(limit) && limit > 0 ? books.slice(0, limit) : books,
      );
    }
    return HttpResponse.json<Book[]>(books);
  }),

  // 책 검색 (제목/저자 포함 여부, 대소문자 무시)
  http.get(`${API}/search`, async ({ request }) => {
    await networkDelay();
    const query = new URL(request.url).searchParams.get('query') ?? '';
    return HttpResponse.json<Book[]>(db.searchBooks(query));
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

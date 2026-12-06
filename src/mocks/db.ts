import type {
  Barcode,
  Book,
  RobotStatus,
  SearchParams,
  SearchResponse,
  SearchSuggestion,
  ShelfLocation,
} from '@/shared/api/types';
import { getBookStatus } from '@/shared/lib/bookStatus';
import { matchBook } from '@/shared/lib/searchMatch';
import { isRobotZoneLocation } from '@/shared/lib/zones';
import booksFixture from './fixtures/books.json';
import { generalBooks } from './fixtures/books.general';

/**
 * MSW 목 서버의 인메모리 DB
 * - 원본 백엔드 data/books.json(28권, 로봇 스캔 구역 1F-a-1~4) + 일반 서가 도서(books.general.ts)를 초기값으로 사용
 * - 핸들러는 이 모듈을 통해서만 상태를 읽고/바꾼다 (새로고침 시 초기화)
 * - 테스트에서는 resetDb()로 매 테스트마다 초기 상태로 되돌린다
 */

/**
 * 원본 28권의 기준 상태 (데모 시작 시점)
 * 원본 books.json 은 28권 모두 available:false(일부는 status 필드도 없음)로, 그대로 쓰면 스캔 전부터
 * 대시보드·서가가 '책 없음 100%'로 보이고 이용자 검색의 로봇 안내도 빈 칸을 가리킨다.
 * 그래서 "지난 점검에서 모두 제자리였다"는 기준 상태로 시작하고, 스캔 시뮬레이터가 누락·순서 오류·
 * 위치 오류를 만든다. 서지 정보(바코드·제목·저자·위치·순서·표지)는 원본 그대로 둔다.
 * status 는 플래그에서 다시 계산해 누락된 필드가 없게 한다(타입 단언 없이 Book 으로 맞춘다).
 */
const robotZoneBaseline: Book[] = booksFixture.map(
  ({ barcode, title, author, location, position, call_number, image_url }) => {
    const flags = { available: true, misplaced: false, 'wrong-location': false };
    return {
      barcode,
      title,
      author,
      location,
      position,
      call_number,
      image_url,
      ...flags,
      status: getBookStatus(flags),
    };
  },
);

const initialBooks: Book[] = [...robotZoneBaseline, ...generalBooks];

/** 검색 기본/최대 개수 */
export const SEARCH_DEFAULT_LIMIT = 30;
export const SEARCH_MAX_LIMIT = 100;

/** 인기순 비교: 대출 수 내림차순, 같으면 제목순 */
const byPopularity = (a: Book, b: Book) =>
  (b.loanCount ?? 0) - (a.loanCount ?? 0) || a.title.localeCompare(b.title, 'ko');

/** 데모 모드 관리자 코드 (src/shared/config.ts 에서 환경변수로 결정) */
export { DEMO_ADMIN_CODE } from '@/shared/config';

/** 진행 중인 로봇 도서 안내 요청 */
export interface GuideRequest {
  requestId: string;
  barcode: Barcode;
  title: string;
  requestedAt: string;
}

interface DbState {
  books: Book[];
  robotStatus: RobotStatus;
  guideRequests: Map<string, GuideRequest>;
  adminTokens: Set<string>;
}

function createInitialState(): DbState {
  return {
    books: structuredClone(initialBooks),
    robotStatus: 'normal',
    guideRequests: new Map(),
    adminTokens: new Set(),
  };
}

let state: DbState = createInitialState();

/** 모든 상태를 초기값으로 되돌린다 (테스트용) */
export function resetDb(): void {
  state = createInitialState();
}

/** 간단한 요청 ID 생성 (crypto.randomUUID 미지원 환경 대비) */
export function createId(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
    return crypto.randomUUID();
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

export const db = {
  // ---------- books ----------
  getBooks(): Book[] {
    return state.books;
  },

  /**
   * 도서 검색 (목 전용 확장)
   * - 제목/저자/출판사 포함 + 초성 일치. 순위: 완전 일치 > 앞부분 > 포함 > 초성, 같으면 대출 수
   * - 빈 검색어는 전체(분류 필터만 적용)를 인기순으로
   */
  searchBooks(query: string, { limit, offset, category }: SearchParams = {}): SearchResponse {
    const pool = category ? state.books.filter((b) => b.category === category) : state.books;
    let ranked: Book[];
    if (!query.trim()) {
      ranked = [...pool].sort(byPopularity);
    } else {
      ranked = pool
        .map((book) => ({ book, match: matchBook(book, query) }))
        .filter((x): x is { book: Book; match: NonNullable<typeof x.match> } => x.match !== null)
        .sort((a, b) => b.match.score - a.match.score || byPopularity(a.book, b.book))
        .map((x) => x.book);
    }
    const size = Math.min(Math.max(1, limit ?? SEARCH_DEFAULT_LIMIT), SEARCH_MAX_LIMIT);
    const start = Math.max(0, offset ?? 0);
    return { items: ranked.slice(start, start + size), total: ranked.length };
  },

  /** 자동완성 후보 (최대 limit개, 기본 8) */
  suggest(query: string, limit = 8): SearchSuggestion[] {
    if (!query.trim()) return [];
    return this.searchBooks(query, { limit }).items.map(({ barcode, title, author }) => ({
      id: barcode,
      title,
      author,
    }));
  },

  /** 인기 도서: 대출 수 내림차순 */
  getPopularBooks(limit?: number): Book[] {
    const sorted = [...state.books].sort(byPopularity);
    return limit && limit > 0 ? sorted.slice(0, limit) : sorted;
  },

  findBook(barcode: Barcode): Book | undefined {
    return state.books.find((b) => b.barcode === barcode);
  },

  /** 도서 목록 전체 교체 (스캔 로직 등에서 사용) */
  setBooks(books: Book[]): void {
    state.books = books;
  },

  /** 개별 도서 필드 갱신 */
  updateBook(barcode: Barcode, patch: Partial<Omit<Book, 'barcode'>>): Book | undefined {
    const book = state.books.find((b) => b.barcode === barcode);
    if (book) Object.assign(book, patch);
    return book;
  },

  /** 칸 위치 목록 (등장 순서 유지) */
  getLocations(): ShelfLocation[] {
    return [...new Set(state.books.map((b) => b.location))];
  },

  /**
   * 칸별 position 순으로 정렬된 기대 바코드 목록 (백엔드 generate_expected_barcodes 와 동일)
   * 로봇은 스캔 구역(1F-a-*)만 돌므로 그 칸들만 포함한다. 일반 서가는 스캔 대상이 아니다.
   */
  getExpectedBarcodes(): Record<ShelfLocation, Barcode[]> {
    const grouped: Record<ShelfLocation, Book[]> = {};
    for (const book of state.books) {
      if (!isRobotZoneLocation(book.location)) continue;
      (grouped[book.location] ??= []).push(book);
    }
    return Object.fromEntries(
      Object.entries(grouped).map(([loc, books]) => [
        loc,
        [...books].sort((a, b) => a.position - b.position).map((b) => b.barcode),
      ]),
    );
  },

  // ---------- robot ----------
  getRobotStatus(): RobotStatus {
    return state.robotStatus;
  },

  setRobotStatus(status: RobotStatus): void {
    state.robotStatus = status;
  },

  // ---------- guide (book-click / book-cancel) ----------
  addGuideRequest(barcode: Barcode, title: string): GuideRequest {
    const req: GuideRequest = {
      requestId: createId(),
      barcode,
      title,
      requestedAt: new Date().toISOString(),
    };
    state.guideRequests.set(req.requestId, req);
    return req;
  },

  /** requestId 가 없으면 해당 바코드의 요청을 모두 취소. 취소된 개수 반환 */
  cancelGuideRequest(barcode: Barcode, requestId: string | null): number {
    if (requestId) {
      return state.guideRequests.delete(requestId) ? 1 : 0;
    }
    let count = 0;
    for (const [id, req] of state.guideRequests) {
      if (req.barcode === barcode) {
        state.guideRequests.delete(id);
        count++;
      }
    }
    return count;
  },

  getGuideRequests(): GuideRequest[] {
    return [...state.guideRequests.values()];
  },

  // ---------- admin auth ----------
  issueAdminToken(): string {
    const token = `demo-${createId()}`;
    state.adminTokens.add(token);
    return token;
  },

  isValidAdminToken(token: string): boolean {
    return state.adminTokens.has(token);
  },
};

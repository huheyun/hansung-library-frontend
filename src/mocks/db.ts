import type { Barcode, Book, RobotStatus, ShelfLocation } from '@/shared/api/types';
import booksFixture from './fixtures/books.json';

/**
 * MSW 목 서버의 인메모리 DB
 * - 원본 백엔드 data/books.json(28권)을 초기값으로 사용
 * - 핸들러는 이 모듈을 통해서만 상태를 읽고/바꾼다 (새로고침 시 초기화)
 * - 테스트에서는 resetDb()로 매 테스트마다 초기 상태로 되돌린다
 */

const initialBooks = booksFixture as Book[];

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

  /** 제목/저자 포함 여부 (대소문자 무시) - 백엔드 /api/search 와 동일 */
  searchBooks(query: string): Book[] {
    const q = query.toLowerCase();
    return state.books.filter(
      (b) => b.title.toLowerCase().includes(q) || b.author.toLowerCase().includes(q),
    );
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

  /** 칸별 position 순으로 정렬된 기대 바코드 목록 (백엔드 generate_expected_barcodes 와 동일) */
  getExpectedBarcodes(): Record<ShelfLocation, Barcode[]> {
    const grouped: Record<ShelfLocation, Book[]> = {};
    for (const book of state.books) {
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

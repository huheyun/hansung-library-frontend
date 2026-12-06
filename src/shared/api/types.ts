/**
 * 백엔드(Flask) API 도메인 타입
 * 출처: docs/reference/backend-app.py, backend-book_service.py, backend-books.json
 *
 * 필드명은 백엔드 JSON 그대로 유지한다(snake_case, 'wrong-location' 등 하이픈 키 포함).
 */

/** 책장 칸 위치 코드 (예: "1F-a-1") */
export type ShelfLocation = string;

/** 도서 바코드 (예: "0266912") */
export type Barcode = string;

/** 도서 상태 (books.json 의 status 필드 / 스캔 결과 키와 동일) */
export type BookStatus = 'available' | 'not-available' | 'misplaced' | 'wrong-location';

export const BOOK_STATUSES: readonly BookStatus[] = [
  'available',
  'not-available',
  'misplaced',
  'wrong-location',
] as const;

/** 도서 (GET /api/books, GET /api/search 응답 원소) */
export interface Book {
  barcode: Barcode;
  title: string;
  author: string;
  location: ShelfLocation;
  /** 같은 location 안에서의 기대 순서 (1부터) */
  position: number;
  call_number: string;
  /** 표지 이미지 URL. 없거나 로드에 실패하면 BookCover 가 표지를 생성한다 */
  image_url?: string;
  /** 정상 위치에 꽂혀 있음 */
  available: boolean;
  /** 같은 칸에 있으나 순서가 잘못됨 */
  misplaced: boolean;
  /** 다른 칸에 잘못 꽂힘 */
  'wrong-location': boolean;
  status: BookStatus;

  // ---- 데모 확장 필드 (원본 28권에는 없음, 일반 서가 도서에만 있음) ----
  /** 출판사 */
  publisher?: string;
  /** 출판 연도 */
  year?: number;
  /** KDC 분류기호 (예: '813.7') */
  kdc?: string;
  /** 분류 라벨 (예: '문학', 'IT·컴퓨터') */
  category?: string;
  /** 누적 대출 수 (인기 순위 기준) */
  loanCount?: number;
}

/** GET /api/search 응답 (페이지네이션) */
export interface SearchResponse {
  items: Book[];
  /** 조건에 맞는 전체 건수 (limit/offset 적용 전) */
  total: number;
}

/** GET /api/search 쿼리 옵션 */
export interface SearchParams {
  /** 한 번에 받을 개수 (기본 30, 최대 100) */
  limit?: number;
  /** 건너뛸 개수 (기본 0) */
  offset?: number;
  /** 분류 라벨 필터 (예: '문학') */
  category?: string;
}

/** GET /api/search/suggest 응답 원소 */
export interface SearchSuggestion {
  /** 도서 바코드 */
  id: Barcode;
  title: string;
  author: string;
}

/** 로봇 상태 */
export type RobotStatus = 'normal' | 'scanning' | 'complete';

export const ROBOT_STATUSES: readonly RobotStatus[] = ['normal', 'scanning', 'complete'] as const;

/** 스캔 진행 상황 (데모 시뮬레이터 확장 필드 — 원본 백엔드에는 없음) */
export interface ScanProgress {
  /** 지금 스캔 중인 칸. 끝났거나 중단되면 null */
  currentLocation: ShelfLocation | null;
  /** 스캔을 마친 칸 수 */
  done: number;
  /** 전체 칸 수 */
  total: number;
}

/** GET /api/robot_status 응답 */
export interface RobotStatusResponse {
  status: RobotStatus;
  /** 스캔을 한 번이라도 시작했으면 마지막 진행 상황 (선택) */
  progress?: ScanProgress;
}

/** POST /api/set_robot_status 요청 */
export interface SetRobotStatusRequest {
  status: RobotStatus;
}

/** POST /api/set_robot_status 응답 (실패 시 400) */
export type SetRobotStatusResponse =
  { success: true; status: RobotStatus } | { success: false; error: string };

/** POST /api/scan, /api/scan_exit 응답 */
export interface ScanCommandResponse {
  success: boolean;
  message: string;
  error?: string;
}

/**
 * POST /api/update_book_status 요청
 * 칸 위치 → 스캔된 바코드 순서 목록. 백엔드는 첫 번째 키만 처리한다.
 * 예: { "1F-a-1": ["0266912", "0266913"] }
 */
export type ScanPayload = Record<ShelfLocation, Barcode[]>;

/** POST /api/update_book_status 응답 (update_book_status_logic 요약 결과) */
export interface ScanResult {
  /** 정상 위치 책 */
  available: Barcode[];
  /** 순서가 잘못된 책 */
  misplaced: Barcode[];
  /** 다른 칸에서 온 책 */
  'wrong-location': Barcode[];
  /** 기대했으나 스캔되지 않은 책 */
  'not-available': Barcode[];
}

/** 챗봇 대화 기록 항목 */
export interface ChatHistoryItem {
  role: 'user' | 'assistant';
  content: string;
}

/** POST /api/chat 요청 */
export interface ChatRequest {
  message: string;
  history?: ChatHistoryItem[];
}

/** RAG 응답 출처 */
export interface ChatSource {
  title: string;
  /** 출처 문서/페이지 URL (있을 경우) */
  url?: string;
  /** 근거 발췌 */
  snippet?: string;
  /** 도서 출처일 경우 바코드/위치 */
  barcode?: Barcode;
  location?: ShelfLocation;
}

/** 토큰 사용량 */
export interface ChatUsage {
  prompt_tokens?: number;
  completion_tokens?: number;
  total_tokens?: number;
}

/**
 * 답변 속 추천·안내 도서 (데모 확장, 선택 필드)
 * 원본 백엔드에는 없으며, 있으면 화면이 표지 카드로 보여 준다.
 */
export interface ChatBookRef {
  barcode: Barcode;
  title: string;
  author: string;
  location: ShelfLocation;
  call_number?: string;
  status?: BookStatus;
  publisher?: string;
  year?: number;
  kdc?: string;
  category?: string;
  image_url?: string;
  /** 추천 이유 (한 줄) */
  reason?: string;
}

/** POST /api/chat 응답 */
export interface ChatResponse {
  answer: string;
  sources: ChatSource[];
  /** 추천 도서 (선택, 데모 확장) */
  books?: ChatBookRef[];
  usage?: ChatUsage;
  requestId: string;
}

/** POST /api/book-click 요청 (로봇 도서 안내 요청) */
export interface BookGuideRequest {
  id: Barcode;
  title: string;
  timestamp: string;
}

/** POST /api/book-click 응답 */
export interface BookGuideResponse {
  success: boolean;
  requestId: string;
  message?: string;
}

/** POST /api/book-cancel 요청 */
export interface BookGuideCancelRequest {
  id: Barcode;
  requestId: string | null;
  timestamp: string;
}

/** POST /api/book-cancel 응답 */
export interface BookGuideCancelResponse {
  success: boolean;
  message?: string;
}

/** POST /api/admin/login 요청 */
export interface AdminLoginRequest {
  code: string;
}

/** POST /api/admin/login 응답 (실패 시 401 + ApiErrorResponse) */
export interface AdminLoginResponse {
  token: string;
}

/** 공통 에러 응답 */
export interface ApiErrorResponse {
  error: string;
  requestId?: string;
}

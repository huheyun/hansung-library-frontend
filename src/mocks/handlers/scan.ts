/**
 * 스캔 관련 목 핸들러
 *  - /api/scan, /api/scan_exit: 스캔 시뮬레이터(src/mocks/sim/scanSimulator.ts) 시작/중단
 *  - /api/update_book_status: 백엔드 update_book_status_logic 을 이식한 도메인 함수로 처리
 */
import { http, HttpResponse } from 'msw';
import type {
  ApiErrorResponse,
  ScanCommandResponse,
  ScanPayload,
  ScanResult,
} from '@/shared/api/types';
import { applyScanResult } from '@/shared/domain/shelfStatus';
import { db } from '../db';
import { startScanSimulation, stopScanSimulation } from '../sim/scanSimulator';
import { API, networkDelay } from './utils';

const isScanPayload = (value: unknown): value is ScanPayload =>
  typeof value === 'object' &&
  value !== null &&
  !Array.isArray(value) &&
  Object.values(value).every((v) => Array.isArray(v) && v.every((b) => typeof b === 'string'));

export const scanHandlers = [
  // 스캔 시작 → 시뮬레이터가 칸을 순회하며 도서 상태를 갱신
  http.post(`${API}/scan`, async () => {
    await networkDelay();
    const started = startScanSimulation();
    return HttpResponse.json<ScanCommandResponse>({
      success: true,
      message: started ? 'C 프로그램 백그라운드 실행 시작' : '이미 스캔 중입니다',
    });
  }),

  // 스캔 종료 → 남은 칸은 건너뛰고 'complete'
  http.post(`${API}/scan_exit`, async () => {
    await networkDelay();
    stopScanSimulation();
    return HttpResponse.json<ScanCommandResponse>({
      success: true,
      message: 'pulse 프로세스 종료 완료',
    });
  }),

  // 스캔 결과 반영 (실제 로봇이 칸마다 보내는 요청과 동일)
  http.post<never, ScanPayload | null, ScanResult | ApiErrorResponse>(
    `${API}/update_book_status`,
    async ({ request }) => {
      await networkDelay();
      const scanned: unknown = await request.json().catch(() => null);
      // 백엔드: `if not scanned` → 400 (빈 객체 포함)
      if (!isScanPayload(scanned) || Object.keys(scanned).length === 0) {
        return HttpResponse.json<ApiErrorResponse>({ error: '잘못된 데이터' }, { status: 400 });
      }

      try {
        const { books, result } = applyScanResult(db.getBooks(), db.getExpectedBarcodes(), scanned);
        db.setBooks(books);
        return HttpResponse.json<ScanResult>(result);
      } catch (error) {
        // 백엔드: 예외 메시지를 그대로 500 으로 반환 (예: "잘못된 위치")
        const message = error instanceof Error ? error.message : String(error);
        return HttpResponse.json<ApiErrorResponse>({ error: message }, { status: 500 });
      }
    },
  ),
];

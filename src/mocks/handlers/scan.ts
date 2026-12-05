/**
 * TODO(scan): 스캔 관련 목 핸들러 — 최소 동작 STUB
 * 이 파일은 스캔 시뮬레이터(G3/G4) 담당 작업에서 교체된다.
 *  - /api/update_book_status: 백엔드 update_book_status_logic 의 순서 검사(버퍼 분할)를
 *    순수 TS 함수로 이식해야 한다. 현재는 순서 검사 없이 집합 비교만 한다.
 *  - /api/scan: 서가를 순차 통과하는 스캔 시뮬레이션이 없다. 상태만 'scanning' 으로 바꾼다.
 */
import { http, HttpResponse } from 'msw';
import type {
  ApiErrorResponse,
  BookStatus,
  ScanCommandResponse,
  ScanPayload,
  ScanResult,
} from '@/shared/api/types';
import { db } from '../db';
import { API, networkDelay } from './utils';

export const scanHandlers = [
  // 스캔 시작 (TODO: 시뮬레이터 연결)
  http.post(`${API}/scan`, async () => {
    await networkDelay();
    db.setRobotStatus('scanning');
    return HttpResponse.json<ScanCommandResponse>({
      success: true,
      message: 'C 프로그램 백그라운드 실행 시작',
    });
  }),

  // 스캔 종료
  http.post(`${API}/scan_exit`, async () => {
    await networkDelay();
    db.setRobotStatus('complete');
    return HttpResponse.json<ScanCommandResponse>({
      success: true,
      message: 'pulse 프로세스 종료 완료',
    });
  }),

  // 스캔 결과 반영 (TODO: 순서 오류 판정 이식)
  http.post<never, ScanPayload | null, ScanResult | ApiErrorResponse>(
    `${API}/update_book_status`,
    async ({ request }) => {
      await networkDelay();
      const scanned = await request.json();
      const location = scanned ? Object.keys(scanned)[0] : undefined;
      if (!scanned || !location) {
        return HttpResponse.json<ApiErrorResponse>({ error: '잘못된 데이터' }, { status: 400 });
      }
      const expected = db.getExpectedBarcodes()[location];
      if (!expected) {
        return HttpResponse.json<ApiErrorResponse>({ error: '잘못된 위치' }, { status: 500 });
      }

      const scannedList = scanned[location] ?? [];
      const scannedSet = new Set(scannedList);
      const expectedSet = new Set(expected);
      const result: ScanResult = {
        available: scannedList.filter((b) => expectedSet.has(b)),
        misplaced: [],
        'wrong-location': scannedList.filter((b) => !expectedSet.has(b)),
        'not-available': expected.filter((b) => !scannedSet.has(b)),
      };

      const apply = (barcodes: string[], status: BookStatus) => {
        for (const barcode of barcodes) {
          db.updateBook(barcode, {
            status,
            available: status === 'available',
            misplaced: status === 'misplaced',
            'wrong-location': status === 'wrong-location',
          });
        }
      };
      apply(result.available, 'available');
      apply(result['wrong-location'], 'wrong-location');
      apply(result['not-available'], 'not-available');

      return HttpResponse.json<ScanResult>(result);
    },
  ),
];

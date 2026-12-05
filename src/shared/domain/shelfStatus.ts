import type { Barcode, Book, ScanPayload, ScanResult, ShelfLocation } from '@/shared/api/types';
import { getBookStatus } from '@/shared/lib/bookStatus';

/**
 * 서가 상태 판정 도메인 로직
 * 출처: docs/reference/backend-book_service.py
 *  - generate_expected_barcodes  → generateExpectedBarcodes
 *  - update_book_status_logic    → applyScanResult
 *
 * Python 동작과 동일하게 맞추되 다음만 다르다.
 *  - 입력을 변경하지 않는다(불변). 바뀐 책만 새 객체로 만든 새 배열을 반환한다.
 *  - 'status' 문자열 필드도 플래그와 일치하도록 함께 갱신한다(Python 은 플래그만 갱신).
 *  - 빈 스캔(바코드 0개, 또는 전부 다른 칸 책)이면 Python 은 IndexError 로 죽지만,
 *    여기서는 버퍼 없이 "모두 누락"으로 처리한다. 빈 payload({})는 아무것도 바꾸지 않는다.
 *  - 'wrong-location' / 'not-available' 은 Python 에서 set → list 라 순서가 정해져 있지 않다.
 *    여기서는 각각 스캔 순서 / 기대 순서로 고정한다(중복 제거).
 */

/** 칸 위치 → position 순으로 정렬된 기대 바코드 목록 */
export type ExpectedBarcodes = Record<ShelfLocation, Barcode[]>;

/** 기대 목록에 없는 칸 위치로 스캔 결과가 들어왔을 때 (Python: ValueError("잘못된 위치")) */
export class InvalidLocationError extends Error {
  readonly location: ShelfLocation;

  constructor(location: ShelfLocation) {
    super('잘못된 위치');
    this.name = 'InvalidLocationError';
    this.location = location;
  }
}

export interface ApplyScanOutput {
  /** 갱신된 도서 목록 (새 배열, 바뀐 책만 새 객체) */
  books: Book[];
  /** 요약 결과 (POST /api/update_book_status 응답과 동일) */
  result: ScanResult;
  /** 처리한 칸 위치. 빈 payload 면 null */
  location: ShelfLocation | null;
}

const emptyResult = (): ScanResult => ({
  available: [],
  misplaced: [],
  'wrong-location': [],
  'not-available': [],
});

/**
 * 책들의 location → barcode 순서 매핑 생성 (generate_expected_barcodes)
 * position 기준 안정 정렬 — 같은 position 이면 원래 순서를 유지한다(Python sorted 와 동일).
 */
export function generateExpectedBarcodes(
  books: readonly Pick<Book, 'location' | 'barcode' | 'position'>[],
): ExpectedBarcodes {
  const grouped = new Map<ShelfLocation, { barcode: Barcode; position: number }[]>();
  for (const { location, barcode, position } of books) {
    let list = grouped.get(location);
    if (!list) {
      list = [];
      grouped.set(location, list);
    }
    list.push({ barcode, position });
  }

  const expected: ExpectedBarcodes = {};
  for (const [location, list] of grouped) {
    expected[location] = [...list].sort((a, b) => a.position - b.position).map((x) => x.barcode);
  }
  return expected;
}

/** Python 의 list == list (내용 비교) */
function sameList(a: readonly Barcode[], b: readonly Barcode[]): boolean {
  return a.length === b.length && a.every((v, i) => v === b[i]);
}

/**
 * 스캔 순서를 기대 순서 기준으로 "증가 구간(버퍼)"으로 나눈다.
 * 다음 바코드가 기대 순서에서 앞 바코드보다 뒤에 있으면 같은 버퍼, 아니면 새 버퍼.
 * (같은 바코드가 연속으로 두 번 스캔되면 '뒤'가 아니므로 새 버퍼가 된다)
 */
export function splitIntoRuns(
  scanned: readonly Barcode[],
  expectedList: readonly Barcode[],
): Barcode[][] {
  if (scanned.length === 0) return [];
  const indexOf = new Map<Barcode, number>();
  // list.index() 는 첫 등장 위치를 반환하므로 첫 등장만 기록
  expectedList.forEach((b, i) => {
    if (!indexOf.has(b)) indexOf.set(b, i);
  });

  const buffers: Barcode[][] = [];
  let current: Barcode[] = [scanned[0]];
  for (let i = 1; i < scanned.length; i++) {
    const prev = scanned[i - 1];
    const curr = scanned[i];
    if ((indexOf.get(curr) ?? -1) > (indexOf.get(prev) ?? -1)) {
      current.push(curr);
    } else {
      buffers.push(current);
      current = [curr];
    }
  }
  buffers.push(current);
  return buffers;
}

/**
 * 스캔 결과로 책 상태를 갱신한다 (update_book_status_logic)
 *
 * 1. 누락: 기대 목록에는 있으나 스캔되지 않은 책 → not-available
 * 2. 잘못된 위치: 스캔됐으나 이 칸의 기대 목록에 없는 책 → wrong-location (이후 검사에서 제외)
 * 3. 순서 검사: 증가 구간으로 나눠 가장 긴 구간(동률이면 첫 번째)을 available,
 *    나머지 구간은 misplaced. 단, Python 은 `buf == largest` 로 내용 비교를 하므로
 *    가장 긴 구간과 내용이 같은 구간도 available 이 된다.
 * 4. 상태 반영 우선순위: available > misplaced > wrong-location > 누락
 *    (같은 바코드가 여러 목록에 들어가면 앞의 것이 이긴다 — Python if/elif 순서)
 *
 * scanned 의 첫 번째 키만 처리한다(백엔드와 동일).
 * @throws InvalidLocationError 기대 목록에 없는 칸 위치
 */
export function applyScanResult(
  books: readonly Book[],
  expectedBarcodes: ExpectedBarcodes,
  scanned: ScanPayload,
): ApplyScanOutput {
  const location = Object.keys(scanned)[0];
  if (location === undefined) {
    return { books: [...books], result: emptyResult(), location: null };
  }

  if (!Object.prototype.hasOwnProperty.call(expectedBarcodes, location)) {
    throw new InvalidLocationError(location);
  }

  const expectedList = expectedBarcodes[location];
  const scannedList = scanned[location] ?? [];
  const expectedSet = new Set(expectedList);
  const scannedSet = new Set(scannedList);

  // (1) 빠진 책 — 기대 순서, 중복 제거
  const missing = [...expectedSet].filter((b) => !scannedSet.has(b));
  // (2) 잘못된 위치 책 — 스캔 순서, 중복 제거
  const wrongLocation = [...scannedSet].filter((b) => !expectedSet.has(b));
  const wrongSet = new Set(wrongLocation);
  const inShelf = scannedList.filter((b) => !wrongSet.has(b));

  // (3) 순서 검사
  const buffers = splitIntoRuns(inShelf, expectedList);
  const available: Barcode[] = [];
  const misplaced: Barcode[] = [];
  if (buffers.length > 0) {
    // max(key=len) 은 동률일 때 첫 번째를 고른다
    const largest = buffers.reduce((best, buf) => (buf.length > best.length ? buf : best));
    for (const buf of buffers) {
      if (sameList(buf, largest)) available.push(...buf);
      else misplaced.push(...buf);
    }
  }

  // (4) 책 상태 업데이트
  const availableSet = new Set(available);
  const misplacedSet = new Set(misplaced);
  const missingSet = new Set(missing);

  const nextBooks = books.map((book) => {
    const flags = availableSet.has(book.barcode)
      ? { available: true, misplaced: false, 'wrong-location': false }
      : misplacedSet.has(book.barcode)
        ? { available: false, misplaced: true, 'wrong-location': false }
        : wrongSet.has(book.barcode)
          ? { available: false, misplaced: false, 'wrong-location': true }
          : missingSet.has(book.barcode)
            ? { available: false, misplaced: false, 'wrong-location': false }
            : null;
    if (!flags) return book;
    return { ...book, ...flags, status: getBookStatus(flags) };
  });

  return {
    books: nextBooks,
    result: {
      available,
      misplaced,
      'wrong-location': wrongLocation,
      'not-available': missing,
    },
    location,
  };
}

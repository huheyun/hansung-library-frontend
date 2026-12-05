import { describe, expect, it } from 'vitest';
import type { Barcode, Book, BookStatus } from '@/shared/api/types';
import booksFixture from '@/mocks/fixtures/books.json';
import {
  InvalidLocationError,
  applyScanResult,
  generateExpectedBarcodes,
  splitIntoRuns,
} from './shelfStatus';

/** 테스트용 도서 생성 */
function makeBook(barcode: Barcode, location: string, position: number, available = false): Book {
  return {
    barcode,
    title: `책 ${barcode}`,
    author: '저자',
    location,
    position,
    call_number: '',
    image_url: '',
    available,
    misplaced: false,
    'wrong-location': false,
    status: available ? 'available' : 'not-available',
  };
}

// L1: a..g (position 1..7), L2: x, y (처음엔 모두 available)
const L1 = ['a', 'b', 'c', 'd', 'e', 'f', 'g'];
const L2 = ['x', 'y'];
const ORDER = [...L1, ...L2];

function makeShelves(): Book[] {
  return [
    ...L1.map((b, i) => makeBook(b, 'L1', i + 1)),
    ...L2.map((b, i) => makeBook(b, 'L2', i + 1, true)),
  ];
}

const FLAG_TO_STATUS: Record<string, BookStatus> = {
  A: 'available',
  M: 'misplaced',
  W: 'wrong-location',
  N: 'not-available',
};

/** 책 상태를 한 글자 코드 문자열로 (ORDER 순서) */
function flagsOf(books: Book[]): string {
  const byBarcode = new Map(books.map((b) => [b.barcode, b]));
  return ORDER.map((barcode) => {
    const b = byBarcode.get(barcode)!;
    return b.available ? 'A' : b.misplaced ? 'M' : b['wrong-location'] ? 'W' : 'N';
  }).join('');
}

/**
 * Python 원본(backend-book_service.py update_book_status_logic)으로 직접 돌려 확인한 결과표.
 * L1 칸에 대해 scan 을 보냈을 때의 결과.
 *  - available / misplaced 는 순서까지 Python 과 동일
 *  - wrong / missing 은 Python 에서 set 순서라 정렬해서 비교
 *  - flags: ORDER(a..g, x, y) 순서의 상태 코드 (A 있음, M 순서오류, W 위치오류, N 없음)
 */
const PYTHON_CASES: {
  name: string;
  scan: Barcode[];
  available: Barcode[];
  misplaced: Barcode[];
  wrong: Barcode[];
  missing: Barcode[];
  flags: string;
}[] = [
  {
    name: '정상 순서',
    scan: ['a', 'b', 'c', 'd', 'e', 'f', 'g'],
    available: ['a', 'b', 'c', 'd', 'e', 'f', 'g'],
    misplaced: [],
    wrong: [],
    missing: [],
    flags: 'AAAAAAAAA',
  },
  {
    name: '한 권 누락',
    scan: ['a', 'b', 'd', 'e', 'f', 'g'],
    available: ['a', 'b', 'd', 'e', 'f', 'g'],
    misplaced: [],
    wrong: [],
    missing: ['c'],
    flags: 'AANAAAAAA',
  },
  {
    name: '한 권만 스캔',
    scan: ['c'],
    available: ['c'],
    misplaced: [],
    wrong: [],
    missing: ['a', 'b', 'd', 'e', 'f', 'g'],
    flags: 'NNANNNNAA',
  },
  {
    name: '중간 인접 교환 (앞 구간 전체가 misplaced)',
    scan: ['a', 'b', 'd', 'c', 'e', 'f', 'g'],
    available: ['c', 'e', 'f', 'g'],
    misplaced: ['a', 'b', 'd'],
    wrong: [],
    missing: [],
    flags: 'MMAMAAAAA',
  },
  {
    name: '마지막 두 권 교환',
    scan: ['a', 'b', 'c', 'd', 'e', 'g', 'f'],
    available: ['a', 'b', 'c', 'd', 'e', 'g'],
    misplaced: ['f'],
    wrong: [],
    missing: [],
    flags: 'AAAAAMAAA',
  },
  {
    name: '한 권을 맨 뒤로 이동',
    scan: ['a', 'c', 'd', 'e', 'f', 'g', 'b'],
    available: ['a', 'c', 'd', 'e', 'f', 'g'],
    misplaced: ['b'],
    wrong: [],
    missing: [],
    flags: 'AMAAAAAAA',
  },
  {
    name: '역순 (모두 길이 1 → 첫 번째만 available)',
    scan: ['g', 'f', 'e', 'd', 'c', 'b', 'a'],
    available: ['g'],
    misplaced: ['f', 'e', 'd', 'c', 'b', 'a'],
    wrong: [],
    missing: [],
    flags: 'MMMMMMAAA',
  },
  {
    name: '길이가 같은 두 구간 → 첫 번째가 available',
    scan: ['d', 'e', 'f', 'a', 'b', 'c'],
    available: ['d', 'e', 'f'],
    misplaced: ['a', 'b', 'c'],
    wrong: [],
    missing: ['g'],
    flags: 'MMMAAANAA',
  },
  {
    name: '구간 연결 (b→f 도 증가라 한 구간)',
    scan: ['c', 'd', 'a', 'b', 'f', 'g'],
    available: ['a', 'b', 'f', 'g'],
    misplaced: ['c', 'd'],
    wrong: [],
    missing: ['e'],
    flags: 'AAMMNAAAA',
  },
  {
    name: '다른 칸 책 혼입 (순서 검사에서 제외)',
    scan: ['a', 'b', 'x', 'c', 'd'],
    available: ['a', 'b', 'c', 'd'],
    misplaced: [],
    wrong: ['x'],
    missing: ['e', 'f', 'g'],
    flags: 'AAAANNNWA',
  },
  {
    name: '다른 칸 책 여러 권',
    scan: ['x', 'c', 'y'],
    available: ['c'],
    misplaced: [],
    wrong: ['x', 'y'],
    missing: ['a', 'b', 'd', 'e', 'f', 'g'],
    flags: 'NNANNNNWW',
  },
  {
    name: '연속 중복 스캔',
    scan: ['a', 'a', 'b'],
    available: ['a', 'b'],
    misplaced: ['a'],
    wrong: [],
    missing: ['c', 'd', 'e', 'f', 'g'],
    flags: 'AANNNNNAA',
  },
  {
    name: '가장 긴 구간과 내용이 같은 구간도 available (list == 비교)',
    scan: ['a', 'b', 'a', 'b'],
    available: ['a', 'b', 'a', 'b'],
    misplaced: [],
    wrong: [],
    missing: ['c', 'd', 'e', 'f', 'g'],
    flags: 'AANNNNNAA',
  },
  {
    name: '뒤늦은 중복 스캔 (available 이 misplaced 보다 우선)',
    scan: ['a', 'b', 'c', 'a'],
    available: ['a', 'b', 'c'],
    misplaced: ['a'],
    wrong: [],
    missing: ['d', 'e', 'f', 'g'],
    flags: 'AAANNNNAA',
  },
  {
    name: '다른 칸 책 중복 스캔',
    scan: ['x', 'a', 'x'],
    available: ['a'],
    misplaced: [],
    wrong: ['x'],
    missing: ['b', 'c', 'd', 'e', 'f', 'g'],
    flags: 'ANNNNNNWA',
  },
  {
    // 손으로 확인: 구간 [e,f] [c,d] [a,b] 모두 길이 2 → max 는 첫 번째 [e,f]
    name: '세 구간 동률 → 첫 번째 구간',
    scan: ['e', 'f', 'c', 'd', 'a', 'b'],
    available: ['e', 'f'],
    misplaced: ['c', 'd', 'a', 'b'],
    wrong: [],
    missing: ['g'],
    flags: 'MMMMAANAA',
  },
];

describe('generateExpectedBarcodes', () => {
  it('칸별로 position 순 정렬된 바코드 목록을 만든다', () => {
    const books = [
      makeBook('c', 'L1', 3),
      makeBook('a', 'L1', 1),
      makeBook('y', 'L2', 2),
      makeBook('b', 'L1', 2),
      makeBook('x', 'L2', 1),
    ];
    expect(generateExpectedBarcodes(books)).toEqual({ L1: ['a', 'b', 'c'], L2: ['x', 'y'] });
  });

  it('position 이 같으면 원래 순서를 유지한다 (안정 정렬)', () => {
    const books = [makeBook('p', 'L', 1), makeBook('q', 'L', 1), makeBook('r', 'L', 0)];
    expect(generateExpectedBarcodes(books)).toEqual({ L: ['r', 'p', 'q'] });
  });

  it('fixture 28권: 4개 칸, 칸마다 7권', () => {
    const expected = generateExpectedBarcodes(booksFixture as Book[]);
    expect(Object.keys(expected)).toEqual(['1F-a-1', '1F-a-2', '1F-a-3', '1F-a-4']);
    for (const list of Object.values(expected)) expect(list).toHaveLength(7);
    expect(expected['1F-a-1'].slice(0, 2)).toEqual(['0266912', '0266913']);
  });

  it('빈 목록이면 빈 객체', () => {
    expect(generateExpectedBarcodes([])).toEqual({});
  });
});

describe('splitIntoRuns', () => {
  it('기대 순서 기준 증가 구간으로 나눈다', () => {
    expect(splitIntoRuns(['a', 'b', 'd', 'c', 'e'], L1)).toEqual([
      ['a', 'b', 'd'],
      ['c', 'e'],
    ]);
  });

  it('빈 스캔이면 구간이 없다', () => {
    expect(splitIntoRuns([], L1)).toEqual([]);
  });
});

describe('applyScanResult — Python update_book_status_logic 결과표', () => {
  it.each(PYTHON_CASES)('$name', ({ scan, available, misplaced, wrong, missing, flags }) => {
    const books = makeShelves();
    const expected = generateExpectedBarcodes(books);
    const out = applyScanResult(books, expected, { L1: scan });

    expect(out.location).toBe('L1');
    expect(out.result.available).toEqual(available);
    expect(out.result.misplaced).toEqual(misplaced);
    expect([...out.result['wrong-location']].sort()).toEqual(wrong);
    expect([...out.result['not-available']].sort()).toEqual(missing);
    expect(flagsOf(out.books)).toBe(flags);

    // status 문자열은 항상 플래그와 일치 (상태가 바뀐 책 기준)
    const touched = new Set([...scan, ...missing]);
    for (const book of out.books) {
      const code = flagsOf([...out.books]).charAt(ORDER.indexOf(book.barcode));
      if (touched.has(book.barcode)) expect(book.status).toBe(FLAG_TO_STATUS[code]);
    }
  });
});

describe('applyScanResult — 기타 동작', () => {
  it('입력을 변경하지 않고, 바뀐 책만 새 객체로 반환한다', () => {
    const books = makeShelves();
    const snapshot = structuredClone(books);
    const out = applyScanResult(books, generateExpectedBarcodes(books), { L1: ['a', 'b'] });

    expect(books).toEqual(snapshot);
    expect(out.books).not.toBe(books);
    // L1 책은 새 객체, 손대지 않은 L2 책은 같은 참조
    expect(out.books[0]).not.toBe(books[0]);
    expect(out.books[7]).toBe(books[7]);
  });

  it('wrong-location 은 스캔 순서, not-available 은 기대 순서로 중복 없이 반환한다', () => {
    const books = makeShelves();
    const out = applyScanResult(books, generateExpectedBarcodes(books), {
      L1: ['y', 'x', 'y', 'g', 'e'],
    });
    expect(out.result['wrong-location']).toEqual(['y', 'x']);
    expect(out.result['not-available']).toEqual(['a', 'b', 'c', 'd', 'f']);
  });

  it('빈 스캔(바코드 0개): Python 은 IndexError 지만 여기서는 전부 누락 처리', () => {
    const books = makeShelves().map((b) => ({
      ...b,
      available: true,
      status: 'available' as const,
    }));
    const out = applyScanResult(books, generateExpectedBarcodes(books), { L1: [] });
    expect(out.result).toEqual({
      available: [],
      misplaced: [],
      'wrong-location': [],
      'not-available': L1,
    });
    expect(flagsOf(out.books)).toBe('NNNNNNNAA');
    expect(
      out.books.filter((b) => b.location === 'L1').every((b) => b.status === 'not-available'),
    ).toBe(true);
  });

  it('다른 칸 책만 스캔된 경우도 버퍼 없이 처리 (Python 은 IndexError)', () => {
    const books = makeShelves();
    const out = applyScanResult(books, generateExpectedBarcodes(books), { L1: ['x'] });
    expect(out.result.available).toEqual([]);
    expect(out.result['wrong-location']).toEqual(['x']);
    expect(flagsOf(out.books)).toBe('NNNNNNNWA');
    expect(out.books.find((b) => b.barcode === 'x')?.status).toBe('wrong-location');
  });

  it('빈 payload({})는 아무것도 바꾸지 않는다', () => {
    const books = makeShelves();
    const out = applyScanResult(books, generateExpectedBarcodes(books), {});
    expect(out.location).toBeNull();
    expect(out.books).toEqual(books);
    expect(out.result).toEqual({
      available: [],
      misplaced: [],
      'wrong-location': [],
      'not-available': [],
    });
  });

  it('기대 목록에 없는 칸이면 InvalidLocationError("잘못된 위치")', () => {
    const books = makeShelves();
    expect(() => applyScanResult(books, generateExpectedBarcodes(books), { L9: ['a'] })).toThrow(
      InvalidLocationError,
    );
    expect(() => applyScanResult(books, generateExpectedBarcodes(books), { L9: ['a'] })).toThrow(
      '잘못된 위치',
    );
  });

  it('첫 번째 키만 처리한다 (백엔드와 동일)', () => {
    const books = makeShelves();
    const out = applyScanResult(books, generateExpectedBarcodes(books), {
      L2: ['y'],
      L1: ['a'],
    });
    expect(out.location).toBe('L2');
    expect(out.result.available).toEqual(['y']);
    expect(out.result['not-available']).toEqual(['x']);
    // L1 은 처리하지 않음 → 초기값 그대로
    expect(flagsOf(out.books)).toBe('NNNNNNNNA');
  });

  it('상태가 바뀌면 이전 플래그는 모두 해제된다', () => {
    const books = makeShelves().map((b) =>
      b.barcode === 'a' ? { ...b, misplaced: true, status: 'misplaced' as const } : b,
    );
    const out = applyScanResult(books, generateExpectedBarcodes(books), { L1: ['a'] });
    expect(out.books[0]).toMatchObject({
      available: true,
      misplaced: false,
      'wrong-location': false,
      status: 'available',
    });
  });
});

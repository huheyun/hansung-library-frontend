import { describe, expect, it } from 'vitest';
import {
  findMatchRanges,
  isChoseongQuery,
  matchBook,
  normalizeForSearch,
  toChoseong,
} from './searchMatch';

const book = (title: string, author = '저자', publisher = '출판사') => ({
  title,
  author,
  publisher,
});

describe('searchMatch', () => {
  it('정규화: 소문자 + 공백 제거', () => {
    expect(normalizeForSearch('  Clean Code ')).toBe('cleancode');
  });

  it('초성 검색어 판정', () => {
    expect(isChoseongQuery('ㄷㅁㅇ')).toBe(true);
    expect(isChoseongQuery('ㄷ ㅁ')).toBe(true);
    expect(isChoseongQuery('데ㅁ')).toBe(false);
    expect(isChoseongQuery('')).toBe(false);
  });

  it('초성 변환은 한글 외 글자를 유지한다', () => {
    expect(toChoseong('파친코 1')).toBe('ㅍㅊㅋ1');
    expect(toChoseong('HTTP 완벽')).toBe('httpㅇㅂ');
  });

  it('순위: 완전 > 앞부분 > 포함 > 초성, 같은 단계면 제목 > 저자 > 출판사', () => {
    const exact = matchBook(book('데미안'), '데미안')!;
    const prefix = matchBook(book('데미안 읽기'), '데미안')!;
    const contains = matchBook(book('다시 읽는 데미안'), '데미안')!;
    const cho = matchBook(book('데미안'), 'ㄷㅁㅇ')!;
    expect(exact.kind).toBe('exact');
    expect(prefix.kind).toBe('prefix');
    expect(contains.kind).toBe('contains');
    expect(cho.kind).toBe('choseong');
    expect(exact.score).toBeGreaterThan(prefix.score);
    expect(prefix.score).toBeGreaterThan(contains.score);
    expect(contains.score).toBeGreaterThan(cho.score);

    const byAuthor = matchBook(book('다른 책', '데미안'), '데미안')!;
    expect(byAuthor.field).toBe('author');
    expect(exact.score).toBeGreaterThan(byAuthor.score);
    expect(matchBook(book('무관'), '데미안')).toBeNull();
    expect(matchBook(book('무관'), '   ')).toBeNull();
  });

  it('하이라이트 구간: 공백 무시 · 초성', () => {
    expect(findMatchRanges('클린 코드', '클린코')).toEqual([[0, 4]]);
    expect(findMatchRanges('데미안', 'ㄷㅁ')).toEqual([[0, 2]]);
    expect(findMatchRanges('Clean Code', 'code')).toEqual([[6, 10]]);
    expect(findMatchRanges('데미안', '없음')).toEqual([]);
  });
});

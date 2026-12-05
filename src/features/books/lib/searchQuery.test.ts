import { beforeEach, describe, expect, it } from 'vitest';
import { isSearchableQuery } from './searchQuery';
import {
  RECENT_SEARCHES_KEY,
  addRecentSearch,
  readRecentSearches,
  removeRecentSearch,
} from './recentSearches';

describe('isSearchableQuery', () => {
  it.each([
    ['', false],
    ['  ', false],
    ['a', false],
    ['ab', true],
    ['ㄷ', true],
    ['책', true],
    ['1', false],
    ['C#', true],
  ])('%j → %s', (q, expected) => {
    expect(isSearchableQuery(q)).toBe(expected);
  });
});

describe('recentSearches', () => {
  beforeEach(() => localStorage.clear());

  it('최근 것을 앞에, 중복 없이 최대 8개까지 저장한다', () => {
    let list: string[] = [];
    for (const q of ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i', 'c']) {
      list = addRecentSearch(list, q);
    }
    expect(list).toEqual(['c', 'i', 'h', 'g', 'f', 'e', 'd', 'b']);
    expect(readRecentSearches()).toEqual(list);
    expect(removeRecentSearch(list, 'i')).not.toContain('i');
  });

  it('깨진 값이나 배열이 아닌 값은 빈 목록으로 읽는다', () => {
    localStorage.setItem(RECENT_SEARCHES_KEY, '{oops');
    expect(readRecentSearches()).toEqual([]);
    localStorage.setItem(RECENT_SEARCHES_KEY, '"text"');
    expect(readRecentSearches()).toEqual([]);
  });
});

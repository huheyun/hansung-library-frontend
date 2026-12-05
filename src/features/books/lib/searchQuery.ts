import { isChoseongQuery } from '@/shared/lib/searchMatch';

/** 입력 즉시 검색 디바운스 (ms) */
export const SEARCH_DEBOUNCE_MS = 250;

/** 한 번에 받아 올 검색 결과 수 */
export const SEARCH_PAGE_SIZE = 20;

const HANGUL_SYLLABLE = /[가-힣]/;

/**
 * 입력 즉시 검색을 시작할 만큼 검색어가 충분한지.
 * - 초성(ㄷㅁㅇ)이나 완성된 한글 음절이 있으면 1글자부터 (한 음절도 의미가 있다: '책', '시')
 * - 영문·숫자만 있으면 2글자부터 (1글자는 결과가 너무 많고 의미가 적다)
 * Enter 로 직접 검색할 때는 이 기준을 쓰지 않고, 비어 있지만 않으면 검색한다.
 */
export function isSearchableQuery(raw: string): boolean {
  const q = raw.trim();
  if (!q) return false;
  if (isChoseongQuery(q) || HANGUL_SYLLABLE.test(q)) return true;
  return q.replace(/\s+/g, '').length >= 2;
}

/** 검색 필터 (URL ?category= 와 같다) */
export interface SearchFilters {
  category?: string;
}

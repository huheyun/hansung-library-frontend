/**
 * 도서 분류(KDC 주류)와 화면 색
 * BookCover 가 표지 색을 고를 때와 검색 분류 필터에서 함께 쓴다.
 */

/** 데모 데이터의 분류 라벨 (검색 필터 순서) */
export const BOOK_CATEGORIES = [
  'IT·컴퓨터',
  '인문',
  '사회과학',
  '경영·경제',
  '자연과학',
  '예술·디자인',
  '문학',
] as const;

export type BookCategory = (typeof BOOK_CATEGORIES)[number];

/** KDC 주류(첫 자리)별 이름 */
export const KDC_CLASS_NAMES: Record<string, string> = {
  '0': '총류',
  '1': '철학',
  '2': '종교',
  '3': '사회과학',
  '4': '자연과학',
  '5': '기술과학',
  '6': '예술',
  '7': '언어',
  '8': '문학',
  '9': '역사',
};

/**
 * KDC 주류별 표지 색 (채도를 낮춘 깊은 색 — 흰 글자 대비 4.5:1 이상)
 * bg: 표지 바탕, accent: 띠·장식
 */
export const KDC_COVER_PALETTE: Record<string, { bg: string; accent: string }> = {
  '0': { bg: '#33506e', accent: '#8fb3d9' }, // 총류(컴퓨터): 스틸 블루
  '1': { bg: '#4a4478', accent: '#b3abe6' }, // 철학: 인디고
  '2': { bg: '#6a3f5f', accent: '#d9a9c9' }, // 종교: 플럼
  '3': { bg: '#1f5f5b', accent: '#8fd1c8' }, // 사회과학: 틸
  '4': { bg: '#2f5f3a', accent: '#9fd3a8' }, // 자연과학: 그린
  '5': { bg: '#24527a', accent: '#9cc6ea' }, // 기술과학: 블루
  '6': { bg: '#8a3b45', accent: '#f0b3b9' }, // 예술: 로즈
  '7': { bg: '#7a5418', accent: '#f0cf8f' }, // 언어: 오커
  '8': { bg: '#0b2a5b', accent: '#9fb8e0' }, // 문학: 한성 남색
  '9': { bg: '#6b4a32', accent: '#e0bf9f' }, // 역사: 브라운
};

/** 분류가 없을 때 쓰는 중립 표지 색 */
export const NEUTRAL_COVER = { bg: '#4b5462', accent: '#c4cad4' };

/** '813.7' → '8' (형식이 다르면 null) */
export function kdcMainClass(kdc: string | undefined): string | null {
  const m = kdc ? /^(\d)/.exec(kdc.trim()) : null;
  return m ? m[1] : null;
}

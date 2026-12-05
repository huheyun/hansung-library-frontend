const CHOSEONG = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ';

/**
 * 글자 단위 초성 변환. 한글 음절은 초성으로, 그 밖의 글자(영문·숫자·자모)는 소문자로 그대로 둔다.
 * 입력과 출력의 길이가 같아 하이라이트 인덱스를 그대로 쓸 수 있다.
 */
function getChoseong(value: string): string {
  let out = '';
  for (const ch of value) {
    const code = ch.charCodeAt(0) - 0xac00;
    out += code >= 0 && code < 11172 ? CHOSEONG[Math.floor(code / 588)] : ch.toLowerCase();
  }
  return out;
}

/**
 * 도서 검색 매칭·순위 (목 서버 /api/search 와 화면 하이라이트가 함께 쓰는 순수 함수)
 *
 * 순위: 완전 일치(exact) > 앞부분 일치(prefix) > 포함(contains) > 초성 일치(choseong)
 * 같은 단계라면 제목 > 저자 > 출판사 순으로 높게 친다.
 * 공백은 무시하고 비교한다 ("클린코드" → "클린 코드").
 */

export type MatchKind = 'exact' | 'prefix' | 'contains' | 'choseong';
export type MatchField = 'title' | 'author' | 'publisher';

export interface MatchResult {
  kind: MatchKind;
  field: MatchField;
  /** 클수록 상위 */
  score: number;
}

const KIND_WEIGHT: Record<MatchKind, number> = {
  exact: 400,
  prefix: 300,
  contains: 200,
  choseong: 100,
};
const FIELD_WEIGHT: Record<MatchField, number> = { title: 30, author: 20, publisher: 10 };
const FIELDS: readonly MatchField[] = ['title', 'author', 'publisher'];

/** 비교용 정규화: 소문자 + 공백 제거 */
export function normalizeForSearch(value: string): string {
  return value.toLowerCase().replace(/\s+/g, '');
}

/** 한글 자음(ㄱ~ㅎ)만으로 된 검색어인지 (공백 무시) */
export function isChoseongQuery(query: string): boolean {
  const q = query.replace(/\s+/g, '');
  return q.length > 0 && /^[ㄱ-ㅎ]+$/.test(q);
}

/** 문자열의 초성만 뽑는다 (한글이 아닌 글자는 소문자로 그대로 둔다). 공백 제거 */
export function toChoseong(value: string): string {
  return getChoseong(value.replace(/\s+/g, ''));
}

function matchText(text: string, query: string, choseongQuery: boolean): MatchKind | null {
  if (!text) return null;
  if (choseongQuery) {
    const cho = toChoseong(text);
    // 초성 검색어도 원문에 그대로 있으면(드묾) 일반 포함으로 친다
    if (normalizeForSearch(text).includes(query)) return 'contains';
    return cho.includes(query) ? 'choseong' : null;
  }
  const t = normalizeForSearch(text);
  if (t === query) return 'exact';
  if (t.startsWith(query)) return 'prefix';
  if (t.includes(query)) return 'contains';
  return null;
}

/**
 * 도서 한 권과 검색어의 매칭 결과. 일치하지 않으면 null.
 * 여러 필드가 일치하면 점수가 가장 높은 것을 고른다.
 */
export function matchBook(
  book: { title: string; author: string; publisher?: string },
  rawQuery: string,
): MatchResult | null {
  const query = normalizeForSearch(rawQuery);
  if (!query) return null;
  const choseongQuery = isChoseongQuery(rawQuery);

  let best: MatchResult | null = null;
  for (const field of FIELDS) {
    const kind = matchText(book[field] ?? '', query, choseongQuery);
    if (!kind) continue;
    const score = KIND_WEIGHT[kind] + FIELD_WEIGHT[field];
    if (!best || score > best.score) best = { kind, field, score };
  }
  return best;
}

/**
 * 하이라이트할 구간을 찾는다 (원문 기준 [start, end) 목록).
 * - 일반 검색어: 공백을 무시하고 원문에서 일치하는 첫 구간
 * - 초성 검색어: 초성이 일치하는 첫 구간
 * @example
 * findMatchRanges('클린 코드', '클린코') // [[0, 4]]
 * findMatchRanges('데미안', 'ㄷㅁ')     // [[0, 2]]
 */
export function findMatchRanges(text: string, rawQuery: string): [number, number][] {
  const query = normalizeForSearch(rawQuery);
  if (!query || !text) return [];
  const choseongQuery = isChoseongQuery(rawQuery);

  // 공백이 아닌 글자들의 원문 인덱스
  const indices: number[] = [];
  let compact = '';
  for (let i = 0; i < text.length; i++) {
    if (/\s/.test(text[i])) continue;
    indices.push(i);
    compact += text[i];
  }
  const haystack = choseongQuery ? getChoseong(compact) : compact.toLowerCase();
  // getChoseong 은 한 글자당 한 글자를 돌려주므로 인덱스가 그대로 대응한다
  let at = haystack.indexOf(query);
  if (at < 0 && choseongQuery) at = compact.toLowerCase().indexOf(query);
  if (at < 0) return [];
  return [[indices[at], indices[at + query.length - 1] + 1]];
}

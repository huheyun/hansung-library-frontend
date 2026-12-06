/** 최근 검색어 (localStorage, 이 브라우저에만 저장) */
export const RECENT_SEARCHES_KEY = 'recentSearches';
export const RECENT_SEARCHES_MAX = 8;

/** 저장된 최근 검색어를 읽는다. 저장소를 쓸 수 없거나 값이 깨졌으면 빈 목록 */
export function readRecentSearches(): string[] {
  try {
    const raw = localStorage.getItem(RECENT_SEARCHES_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((v): v is string => typeof v === 'string' && v.trim().length > 0)
      .slice(0, RECENT_SEARCHES_MAX);
  } catch {
    return [];
  }
}

function write(list: string[]): void {
  try {
    localStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(list));
  } catch {
    // 사생활 보호 모드 등 저장소를 쓸 수 없으면 조용히 넘어간다
  }
}

/** 맨 앞에 추가 (같은 검색어는 앞으로 옮김, 최대 8개) */
export function addRecentSearch(list: string[], query: string): string[] {
  const q = query.trim();
  if (!q) return list;
  const next = [q, ...list.filter((v) => v !== q)].slice(0, RECENT_SEARCHES_MAX);
  write(next);
  return next;
}

export function removeRecentSearch(list: string[], query: string): string[] {
  const next = list.filter((v) => v !== query);
  write(next);
  return next;
}

export function clearRecentSearches(): string[] {
  write([]);
  return [];
}

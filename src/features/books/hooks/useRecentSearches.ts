import { useCallback, useState } from 'react';
import {
  addRecentSearch,
  clearRecentSearches,
  readRecentSearches,
  removeRecentSearch,
} from '../lib/recentSearches';

/** 최근 검색어 목록과 조작 함수 (localStorage 동기화) */
export function useRecentSearches() {
  const [items, setItems] = useState<string[]>(readRecentSearches);
  const add = useCallback((q: string) => setItems((list) => addRecentSearch(list, q)), []);
  const remove = useCallback((q: string) => setItems((list) => removeRecentSearch(list, q)), []);
  const clear = useCallback(() => setItems(clearRecentSearches()), []);
  return { items, add, remove, clear };
}

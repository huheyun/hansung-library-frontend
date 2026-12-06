import { useEffect, useRef, useState } from 'react';
import type { Barcode, Book, BookStatus } from '@/shared/api';
import { getBookStatus } from '@/shared/lib/bookStatus';

/** 바뀐 칸을 강조해 두는 시간(ms) */
export const CHANGE_HIGHLIGHT_MS = 2400;

/**
 * 직전 목록과 비교해 상태가 막 바뀐 도서의 바코드를 돌려준다.
 * 첫 로드는 '변화'로 치지 않는다. 강조는 바뀐 시점부터 CHANGE_HIGHLIGHT_MS 뒤에 사라진다.
 */
export function useRecentStatusChanges(books: readonly Book[]): ReadonlySet<Barcode> {
  const previous = useRef<Map<Barcode, BookStatus> | null>(null);
  const timers = useRef(new Set<ReturnType<typeof setTimeout>>());
  const [changed, setChanged] = useState<ReadonlySet<Barcode>>(() => new Set());

  useEffect(() => {
    const next = new Map(books.map((book) => [book.barcode, getBookStatus(book)] as const));
    const before = previous.current;
    previous.current = next;
    if (!before) return;

    const diff: Barcode[] = [];
    for (const [barcode, status] of next) {
      const old = before.get(barcode);
      if (old !== undefined && old !== status) diff.push(barcode);
    }
    if (diff.length === 0) return;

    // eslint-disable-next-line react-hooks/set-state-in-effect -- 외부 데이터 변화에 대한 일시적 강조
    setChanged((prev) => new Set([...prev, ...diff]));
    const timer = setTimeout(() => {
      timers.current.delete(timer);
      setChanged((prev) => {
        const rest = new Set(prev);
        diff.forEach((barcode) => rest.delete(barcode));
        return rest;
      });
    }, CHANGE_HIGHLIGHT_MS);
    timers.current.add(timer);
  }, [books]);

  // 언마운트 때만 남은 타이머를 정리한다 (목록이 연달아 바뀌어도 앞선 강조는 제때 사라진다)
  useEffect(() => {
    const pending = timers.current;
    return () => {
      pending.forEach(clearTimeout);
      pending.clear();
    };
  }, []);

  return changed;
}

import { useCallback, useEffect, useRef, useState } from 'react';
import { postBookCancel, postBookLocation, type Book } from '@/shared/api';
import { useToast } from '@/shared/ui/toast';

export type RobotGuideState = 'idle' | 'requesting' | 'guiding' | 'cancelling';

const now = () => new Date().toISOString();

function sendCancel(barcode: string, requestId: string) {
  void postBookCancel({ id: barcode, requestId, timestamp: now() }).catch((err: unknown) =>
    console.error('안내 취소 전송 실패:', err),
  );
}

/**
 * 로봇 위치 안내 (POST /api/book-click → /api/book-cancel)
 *
 * 경쟁 상태 보호 (기존 BookCard 동작 유지):
 * - 안내 요청 응답 전에는 requestId 가 없어 취소가 무시되므로, 요청 중에는 취소를 막는다.
 * - 안내 중에 화면이 사라지면(시트 닫기 등) 언마운트 정리에서 안내를 취소한다.
 * - 응답이 오기 전에 언마운트됐다면 응답으로 받은 requestId 로 바로 취소한다.
 */
export function useRobotGuide(book: Pick<Book, 'barcode' | 'title'>) {
  const toast = useToast();
  const [state, setState] = useState<RobotGuideState>('idle');
  const [requestId, setRequestId] = useState<string | null>(null);
  const guideRef = useRef<{ active: boolean; requestId: string | null; barcode: string }>({
    active: false,
    requestId: null,
    barcode: book.barcode,
  });
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    const guide = guideRef;
    return () => {
      mountedRef.current = false;
      const g = guide.current;
      if (g.active && g.requestId) sendCancel(g.barcode, g.requestId);
    };
  }, []);

  const start = useCallback(async () => {
    if (guideRef.current.active) return;
    guideRef.current = { active: true, requestId: null, barcode: book.barcode };
    setState('requesting');
    try {
      const res = await postBookLocation({ id: book.barcode, title: book.title, timestamp: now() });
      const id = res?.requestId ?? null;
      guideRef.current.requestId = id;
      if (!mountedRef.current) {
        if (id) sendCancel(book.barcode, id);
        return;
      }
      setRequestId(id);
      setState('guiding');
    } catch (err) {
      guideRef.current.active = false;
      console.error('도서 위치 전송 실패:', err);
      if (mountedRef.current) {
        toast.error('도서 안내 요청에 실패했습니다. 잠시 후 다시 시도해 주세요.');
        setState('idle');
      }
    }
  }, [book.barcode, book.title, toast]);

  const cancel = useCallback(async () => {
    // 안내 요청(book-click)이 아직 진행 중이면 requestId 가 없어 취소가 무시되므로 막는다
    if (state !== 'guiding') return;
    setState('cancelling');
    try {
      await postBookCancel({ id: book.barcode, requestId, timestamp: now() });
    } catch (err) {
      // 실패하면 서버에서는 아직 안내 중일 수 있으므로 안내 상태로 되돌려 다시 취소할 수 있게 한다
      // (active·requestId 를 유지해 시트를 닫을 때 언마운트 정리에서도 취소를 보낸다)
      console.error('안내 취소 전송 실패:', err);
      if (mountedRef.current) {
        toast.error('안내 취소 요청에 실패했습니다. 다시 시도해 주세요.');
        setState('guiding');
      }
      return;
    }
    guideRef.current.active = false;
    if (mountedRef.current) {
      setState('idle');
      setRequestId(null);
    }
  }, [state, book.barcode, requestId, toast]);

  return { state, start, cancel };
}

import { useEffect, useEffectEvent, useRef } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import type { RobotStatus, RobotStatusResponse } from '@/shared/api';
import { booksQueryKey } from '@/features/books/api/queries';

interface UseScanBookSyncOptions {
  /** 스캔이 끝났을 때(scanning → complete) 호출 */
  onComplete?: () => void;
}

/**
 * 로봇 상태 변화에 맞춰 도서 목록을 갱신한다.
 *  - 스캔 중 칸 하나를 마칠 때마다(progress.done 증가) 도서 목록 무효화 → 화면에 실시간 반영
 *  - 스캔이 끝나면(scanning → complete) 도서 목록 무효화 + onComplete
 */
export function useScanBookSync(
  robot: RobotStatusResponse | undefined,
  { onComplete }: UseScanBookSyncOptions = {},
) {
  const queryClient = useQueryClient();
  const prev = useRef<{ status?: RobotStatus; done?: number }>({});
  const status = robot?.status;
  const done = robot?.progress?.done;

  const handleComplete = useEffectEvent(() => onComplete?.());

  useEffect(() => {
    const before = prev.current;
    prev.current = { status, done };

    const shelfDone =
      status === 'scanning' &&
      done !== undefined &&
      before.done !== undefined &&
      done > before.done;
    const completed = before.status === 'scanning' && status === 'complete';

    if (shelfDone || completed) {
      void queryClient.invalidateQueries({ queryKey: booksQueryKey });
    }
    if (completed) handleComplete();
  }, [status, done, queryClient]);
}

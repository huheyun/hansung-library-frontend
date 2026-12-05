import { useEffect, useState, useSyncExternalStore } from 'react';
import type { RobotStatus } from '@/shared/api';

/**
 * 스캔 시작·종료 시각 (클라이언트에서 관찰한 값)
 * 백엔드 응답에는 시각이 없어서, 로봇 상태가 바뀌는 순간을 기록한다.
 * 페이지를 옮겨 다녀도 유지되도록 모듈 단위로 보관한다. (새로고침하면 사라짐)
 */
export interface ScanTimeline {
  startedAt: number | null;
  finishedAt: number | null;
}

let timeline: ScanTimeline = { startedAt: null, finishedAt: null };
const listeners = new Set<() => void>();

const setTimeline = (next: ScanTimeline) => {
  timeline = next;
  listeners.forEach((listener) => listener());
};
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};
const getSnapshot = () => timeline;

/** 테스트용 초기화 */
export function resetScanTimeline() {
  setTimeline({ startedAt: null, finishedAt: null });
}

/** 로봇 상태 변화를 보고 스캔 시작·종료 시각을 기록한다 */
export function useScanTimeline(status: RobotStatus | undefined): ScanTimeline {
  const current = useSyncExternalStore(subscribe, getSnapshot, getSnapshot);

  useEffect(() => {
    const now = Date.now();
    if (status === 'scanning' && (timeline.startedAt === null || timeline.finishedAt !== null)) {
      setTimeline({ startedAt: now, finishedAt: null });
    } else if (
      status !== 'scanning' &&
      status !== undefined &&
      timeline.startedAt !== null &&
      timeline.finishedAt === null
    ) {
      setTimeline({ ...timeline, finishedAt: now });
    }
  }, [status]);

  return current;
}

/** enabled 인 동안 intervalMs 마다 갱신되는 현재 시각 */
export function useNow(enabled: boolean, intervalMs = 1000): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!enabled) return;
    const tick = () => setNow(Date.now());
    tick();
    const id = setInterval(tick, intervalMs);
    return () => clearInterval(id);
  }, [enabled, intervalMs]);
  return now;
}

/** 경과 시간 표시 (ms → "1:05", 1시간 넘으면 "1:02:05") */
export function formatDuration(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = String(total % 60).padStart(2, '0');
  return h > 0 ? `${h}:${String(m).padStart(2, '0')}:${s}` : `${m}:${s}`;
}

/** 시:분 (오전/오후) */
export function formatClock(timestamp: number): string {
  return new Date(timestamp).toLocaleTimeString('ko-KR', { hour: 'numeric', minute: '2-digit' });
}

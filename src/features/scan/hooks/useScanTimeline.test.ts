import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, renderHook } from '@testing-library/react';
import { recordRobotStatus, resetScanTimeline, useScanTimeline } from './useScanTimeline';

describe('스캔 시작·종료 시각', () => {
  afterEach(() => {
    vi.useRealTimers();
    resetScanTimeline();
  });

  it('화면(훅)이 없을 때 관찰한 종료도 그 시각으로 기록한다', () => {
    vi.useFakeTimers();
    vi.setSystemTime(0);
    recordRobotStatus('scanning');

    // 대시보드를 떠난 사이(서가 화면의 폴링)에 30초 뒤 완료를 관찰
    vi.setSystemTime(30_000);
    recordRobotStatus('complete');

    // 2분 뒤 대시보드로 돌아와도 종료 시각은 그대로
    vi.setSystemTime(120_000);
    const { result } = renderHook(() => useScanTimeline('complete'));
    expect(result.current).toEqual({ startedAt: 0, finishedAt: 30_000 });
  });

  it('같은 상태를 여러 번 받아도 시각이 바뀌지 않고, 새 스캔이면 다시 시작한다', () => {
    vi.useFakeTimers();
    vi.setSystemTime(1_000);
    const { result } = renderHook(() => useScanTimeline());
    act(() => recordRobotStatus('scanning'));
    vi.setSystemTime(2_000);
    act(() => recordRobotStatus('scanning'));
    expect(result.current).toEqual({ startedAt: 1_000, finishedAt: null });

    vi.setSystemTime(5_000);
    act(() => recordRobotStatus('complete'));
    vi.setSystemTime(6_000);
    act(() => recordRobotStatus('complete'));
    expect(result.current).toEqual({ startedAt: 1_000, finishedAt: 5_000 });

    vi.setSystemTime(9_000);
    act(() => recordRobotStatus('scanning'));
    expect(result.current).toEqual({ startedAt: 9_000, finishedAt: null });
  });
});

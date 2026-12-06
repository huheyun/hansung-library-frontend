import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { getRobotStatus, startScan, stopScan, type RobotStatusResponse } from '@/shared/api';
import { recordRobotStatus } from '../hooks/useScanTimeline';

/** 로봇 상태를 받을 때마다 스캔 시작·종료 시각을 기록한다 (어느 화면에서 폴링하든) */
async function fetchRobotStatus(): Promise<RobotStatusResponse> {
  const response = await getRobotStatus();
  recordRobotStatus(response.status);
  return response;
}

/** 로봇 상태 쿼리 키 */
export const robotStatusQueryKey = ['robot', 'status'] as const;

/** 스캔 중 폴링 간격(ms) */
export const SCANNING_POLL_MS = 1000;
/** 평상시 폴링 간격(ms) */
export const IDLE_POLL_MS = 5000;

/**
 * 로봇 상태 (GET /api/robot_status)
 * 스캔 중에는 1초, 그 외에는 5초마다 갱신한다.
 */
export function useRobotStatusQuery() {
  return useQuery({
    queryKey: robotStatusQueryKey,
    queryFn: fetchRobotStatus,
    staleTime: 0,
    refetchInterval: (query) =>
      query.state.data?.status === 'scanning' ? SCANNING_POLL_MS : IDLE_POLL_MS,
  });
}

/** 스캔 시작 (POST /api/scan). 성공하면 로봇 상태를 바로 'scanning' 으로 반영 */
export function useStartScanMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: startScan,
    onSuccess: (response) => {
      if (!response.success) return;
      // 지난 스캔의 진행률(예: 4/4 완료)이 새 스캔에 남아 보이지 않게 진행 상황을 처음으로 되돌린다
      queryClient.setQueryData<RobotStatusResponse>(robotStatusQueryKey, (prev) => ({
        ...prev,
        status: 'scanning',
        progress: prev?.progress
          ? { ...prev.progress, done: 0, currentLocation: null }
          : prev?.progress,
      }));
      recordRobotStatus('scanning');
      void queryClient.invalidateQueries({ queryKey: robotStatusQueryKey });
    },
  });
}

/** 스캔 종료 (POST /api/scan_exit). 성공하면 로봇 상태를 바로 'complete' 로 반영 */
export function useStopScanMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: stopScan,
    onSuccess: (response) => {
      if (!response.success) return;
      queryClient.setQueryData<RobotStatusResponse>(robotStatusQueryKey, (prev) => ({
        ...prev,
        status: 'complete',
      }));
      recordRobotStatus('complete');
      void queryClient.invalidateQueries({ queryKey: robotStatusQueryKey });
    },
  });
}

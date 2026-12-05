import { http, HttpResponse } from 'msw';
import {
  ROBOT_STATUSES,
  type RobotStatus,
  type RobotStatusResponse,
  type SetRobotStatusResponse,
} from '@/shared/api/types';
import { db } from '../db';
import { getScanProgress, isScanSimulationRunning, stopScanSimulation } from '../sim/scanSimulator';
import { API, networkDelay } from './utils';

function isRobotStatus(value: unknown): value is RobotStatus {
  return typeof value === 'string' && (ROBOT_STATUSES as readonly string[]).includes(value);
}

export const robotHandlers = [
  // 로봇 상태 조회
  http.get(`${API}/robot_status`, async () => {
    await networkDelay(100);
    // progress 는 스캔 시뮬레이터 확장 필드 (스캔을 시작한 적이 있을 때만)
    const progress = getScanProgress();
    return HttpResponse.json<RobotStatusResponse>({
      status: db.getRobotStatus(),
      ...(progress && { progress }),
    });
  }),

  // 로봇 상태 설정 (normal | scanning | complete 외에는 400)
  http.post(`${API}/set_robot_status`, async ({ request }) => {
    await networkDelay(100);
    const body = (await request.json()) as { status?: unknown } | null;
    if (!isRobotStatus(body?.status)) {
      return HttpResponse.json<SetRobotStatusResponse>(
        { success: false, error: 'Invalid status' },
        { status: 400 },
      );
    }
    // 시뮬레이터가 도는 중에 scanning 이외 상태로 바꾸면 순회를 멈춘다 (남은 칸은 건너뜀)
    if (body.status !== 'scanning' && isScanSimulationRunning()) {
      stopScanSimulation();
    }
    db.setRobotStatus(body.status);
    return HttpResponse.json<SetRobotStatusResponse>({ success: true, status: body.status });
  }),
];

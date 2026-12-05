import { http, HttpResponse } from 'msw';
import {
  ROBOT_STATUSES,
  type RobotStatus,
  type RobotStatusResponse,
  type SetRobotStatusResponse,
} from '@/shared/api/types';
import { db } from '../db';
import { API, networkDelay } from './utils';

function isRobotStatus(value: unknown): value is RobotStatus {
  return typeof value === 'string' && (ROBOT_STATUSES as readonly string[]).includes(value);
}

export const robotHandlers = [
  // 로봇 상태 조회
  http.get(`${API}/robot_status`, async () => {
    await networkDelay(100);
    return HttpResponse.json<RobotStatusResponse>({ status: db.getRobotStatus() });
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
    db.setRobotStatus(body.status);
    return HttpResponse.json<SetRobotStatusResponse>({ success: true, status: body.status });
  }),
];

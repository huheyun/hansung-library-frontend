import { apiClient } from './client';
import type {
  RobotStatus,
  RobotStatusResponse,
  ScanCommandResponse,
  ScanPayload,
  ScanResult,
  SetRobotStatusResponse,
} from './types';

/** 현재 로봇 상태 조회 (GET /api/robot_status) */
export async function getRobotStatus(): Promise<RobotStatusResponse> {
  const { data } = await apiClient.get<RobotStatusResponse>('/api/robot_status');
  return data;
}

/** 로봇 상태 설정 (POST /api/set_robot_status) */
export async function setRobotStatus(status: RobotStatus): Promise<SetRobotStatusResponse> {
  const { data } = await apiClient.post<SetRobotStatusResponse>('/api/set_robot_status', {
    status,
  });
  return data;
}

/** 책 스캔 시작 (POST /api/scan) */
export async function startScan(): Promise<ScanCommandResponse> {
  const { data } = await apiClient.post<ScanCommandResponse>('/api/scan');
  return data;
}

/** 책 스캔 종료 (POST /api/scan_exit) */
export async function stopScan(): Promise<ScanCommandResponse> {
  const { data } = await apiClient.post<ScanCommandResponse>('/api/scan_exit');
  return data;
}

/** 스캔 결과 반영 및 도서 상태 갱신 (POST /api/update_book_status) */
export async function updateBookStatus(scanData: ScanPayload): Promise<ScanResult> {
  const { data } = await apiClient.post<ScanResult>('/api/update_book_status', scanData);
  return data;
}

import type { ShelfLocation } from '@/shared/api/types';

/**
 * 서가 구역
 * - 로봇 스캔 구역: 1층 a 서가(1F-a-1 ~ 1F-a-4). 원본 대회 데이터 28권이 여기에 있다.
 * - 일반 서가: 2F-A-1, 3F-C-2 처럼 대문자 구역 코드를 쓴다 (로봇이 스캔하지 않음).
 */
export const ROBOT_ZONE_PREFIX = '1F-a-';

/** 로봇이 스캔하는 칸인지 */
export function isRobotZoneLocation(location: ShelfLocation): boolean {
  return location.startsWith(ROBOT_ZONE_PREFIX);
}

/** "3F-C-2" → { floor: '3F', section: 'C', shelf: '2' } (형식이 다르면 null) */
export function parseLocation(
  location: ShelfLocation,
): { floor: string; section: string; shelf: string } | null {
  const m = /^(\d+F)-([A-Za-z]+)-(\d+)$/.exec(location);
  return m ? { floor: m[1], section: m[2], shelf: m[3] } : null;
}

/** 사람이 읽는 위치 라벨. "3F-C-2" → "3층 C구역 2번 서가" */
export function formatLocation(location: ShelfLocation): string {
  const p = parseLocation(location);
  if (!p) return location;
  return `${p.floor.replace('F', '층')} ${p.section.toUpperCase()}구역 ${p.shelf}번 서가`;
}

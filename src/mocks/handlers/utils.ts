import { delay } from 'msw';

/**
 * 모든 핸들러가 공유하는 URL 프리픽스.
 * '*' 를 사용해 동일 출처('')·절대 주소(VITE_API_BASE) 모두 매칭한다.
 */
export const API = '*/api';

/** 네트워크 지연 흉내 (테스트 환경에서는 지연 없음) */
export async function networkDelay(ms = 200): Promise<void> {
  if (import.meta.env.MODE === 'test') return;
  await delay(ms);
}

/**
 * 환경변수 기반 앱 설정 (Vite: VITE_* 만 클라이언트에 노출)
 */

/** 목 서버(MSW) 사용 여부. VITE_USE_MOCK 가 'false' 일 때만 끈다 (기본 사용) */
export const isMockEnabled = import.meta.env.VITE_USE_MOCK !== 'false';

/** 데모(목) 모드 관리자 코드. 미설정 시 '0000' — 실제 백엔드 사용 시에는 의미 없음 */
export const DEMO_ADMIN_CODE = import.meta.env.VITE_DEMO_ADMIN_CODE || '0000';

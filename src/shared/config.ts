/**
 * 환경변수 기반 앱 설정 (Vite: VITE_* 만 클라이언트에 노출)
 */

/** 목 서버(MSW) 사용 여부. VITE_USE_MOCK 가 'false' 일 때만 끈다 (기본 사용) */
export const isMockEnabled = import.meta.env.VITE_USE_MOCK !== 'false';

/** 4자리 난수 코드 (목 DB 와 마찬가지로 새로고침마다 바뀐다) */
const randomDemoCode = (): string => {
  const n = new Uint32Array(1);
  crypto.getRandomValues(n);
  return String(n[0] % 10_000).padStart(4, '0');
};

/**
 * 데모(목) 모드 관리자 코드
 * - VITE_DEMO_ADMIN_CODE 가 있으면 그 값, 없으면 페이지 로드마다 난수로 만든다 (하드코딩 기본값 없음)
 * - 목 서버가 같은 탭(메인 스레드)에서 이 값을 검사하고, 인증 화면에 힌트로 보여 준다
 * - 실제 백엔드 모드에서는 쓰지 않으므로 빈 문자열
 */
export const DEMO_ADMIN_CODE = isMockEnabled
  ? import.meta.env.VITE_DEMO_ADMIN_CODE || randomDemoCode()
  : '';

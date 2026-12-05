/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** 'false' 일 때만 MSW 목 서버를 끈다. 그 외(미설정 포함)는 목 서버 사용 */
  readonly VITE_USE_MOCK?: string;
  /** 실제 백엔드 주소. 미설정 시 동일 출처('') */
  readonly VITE_API_BASE?: string;
  /** 데모(목) 모드 관리자 코드. 미설정 시 페이지 로드마다 난수 4자리 */
  readonly VITE_DEMO_ADMIN_CODE?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}

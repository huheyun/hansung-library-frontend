import axios from 'axios';

/** 관리자 토큰 저장 키 (sessionStorage) */
export const ADMIN_TOKEN_KEY = 'adminToken';

/**
 * 백엔드 주소. 목 서버(MSW) 사용 시 비워 두면 동일 출처로 요청한다.
 * 실제 Flask 서버를 쓰려면 VITE_USE_MOCK=false, VITE_API_BASE=http://localhost:8000
 */
export const API_BASE_URL = import.meta.env.VITE_API_BASE ?? '';

/** axios 인스턴스 (모든 엔드포인트 함수가 공유) */
export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 10000, // 10초 타임아웃
  headers: {
    'Content-Type': 'application/json',
  },
});

// 관리자 토큰이 있으면 Authorization 헤더에 첨부
apiClient.interceptors.request.use((config) => {
  try {
    const token = sessionStorage.getItem(ADMIN_TOKEN_KEY);
    if (token) {
      config.headers.set('Authorization', `Bearer ${token}`);
    }
  } catch {
    // sessionStorage 접근 불가 환경은 무시
  }
  return config;
});

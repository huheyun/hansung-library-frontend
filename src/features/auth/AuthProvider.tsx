import { useCallback, useMemo, useState, type ReactNode } from 'react';
import { isAxiosError } from 'axios';
import { ADMIN_TOKEN_KEY, adminLogin as requestAdminLogin } from '@/shared/api';
import { AdminAuthUnavailableError, AuthContext, type AuthContextValue } from './AuthContext';

/** 세션스토리지에서 토큰을 읽는다 (접근 불가 환경 대비) */
const readToken = (): string | null => {
  try {
    return sessionStorage.getItem(ADMIN_TOKEN_KEY);
  } catch {
    return null;
  }
};

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  // 페이지 새로고침 시 세션스토리지에서 인증 상태 복원
  const [isAdminAuthenticated, setIsAdminAuthenticated] = useState(() => readToken() !== null);

  const adminLogin = useCallback(async (code: string) => {
    try {
      const { token } = await requestAdminLogin(code);
      try {
        sessionStorage.setItem(ADMIN_TOKEN_KEY, token);
      } catch {
        // 저장 실패 시 현재 세션 메모리에서만 유지
      }
      setIsAdminAuthenticated(true);
      return true;
    } catch (error) {
      if (isAxiosError(error) && error.response?.status === 401) {
        return false;
      }
      // 원본 Flask 백엔드(VITE_USE_MOCK=false)에는 로그인 라우트가 없어 404/405 가 온다
      const status = isAxiosError(error) ? error.response?.status : undefined;
      if (status === 404 || status === 405) {
        throw new AdminAuthUnavailableError();
      }
      throw error;
    }
  }, []);

  const adminLogout = useCallback(() => {
    setIsAdminAuthenticated(false);
    try {
      sessionStorage.removeItem(ADMIN_TOKEN_KEY);
    } catch {
      // 무시
    }
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({ isAdminAuthenticated, adminLogin, adminLogout }),
    [isAdminAuthenticated, adminLogin, adminLogout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export default AuthProvider;

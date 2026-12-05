import { createContext, useContext } from 'react';

export interface AuthContextValue {
  isAdminAuthenticated: boolean;
  /**
   * 관리자 코드로 로그인 (POST /api/admin/login)
   * @returns 성공 여부. 코드가 틀리면 false, 엔드포인트가 없으면 AdminAuthUnavailableError, 네트워크 등 그 외 오류는 throw
   */
  adminLogin: (code: string) => Promise<boolean>;
  adminLogout: () => void;
}

/**
 * 인증 엔드포인트가 없는 백엔드(원본 Flask 에는 /api/admin/login 이 없다)에 로그인했을 때 던진다
 */
export class AdminAuthUnavailableError extends Error {
  constructor() {
    super('관리자 인증 엔드포인트(/api/admin/login)가 없는 백엔드입니다.');
    this.name = 'AdminAuthUnavailableError';
  }
}

export const AuthContext = createContext<AuthContextValue | null>(null);

export const useAuth = (): AuthContextValue => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

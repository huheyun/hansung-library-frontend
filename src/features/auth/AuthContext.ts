import { createContext, useContext } from 'react';

export interface AuthContextValue {
  isAdminAuthenticated: boolean;
  /**
   * 관리자 코드로 로그인 (POST /api/admin/login)
   * @returns 성공 여부. 코드가 틀리면 false, 네트워크 등 그 외 오류는 throw
   */
  adminLogin: (code: string) => Promise<boolean>;
  adminLogout: () => void;
}

export const AuthContext = createContext<AuthContextValue | null>(null);

export const useAuth = (): AuthContextValue => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

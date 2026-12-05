import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../AuthContext';
import type { AdminAuthLocationState } from '../redirect';

/**
 * 관리자 전용 라우트 가드
 * 인증되지 않았으면 /admin/auth 로 보내고, 인증 후 원래 경로로 돌아오도록 현재 위치를 넘긴다.
 * (인증 UI 는 AdminAuth 페이지 한 곳에만 둔다)
 */
const ProtectedRoute = ({ children }: { children: ReactNode }) => {
  const { isAdminAuthenticated } = useAuth();
  const location = useLocation();

  if (!isAdminAuthenticated) {
    const state: AdminAuthLocationState = { from: location };
    return <Navigate to="/admin/auth" replace state={state} />;
  }

  return children;
};

export default ProtectedRoute;

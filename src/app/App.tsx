import type { ReactNode } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import type { QueryClient } from '@tanstack/react-query';
import { AppProviders } from './providers';
import { ErrorBoundary } from '@/shared/ui/ErrorBoundary';
import ProtectedRoute from '@/features/auth/components/ProtectedRoute';
import UserHome from '@/features/books/pages/UserHome';
import AdminHome from '@/features/books/pages/AdminHome';
import Books from '@/features/books/pages/Books';
import BookShelf from '@/features/shelf/pages/BookShelf';
import Chat from '@/features/chat/pages/Chat';
import AdminAuth from '@/features/auth/pages/AdminAuth';
import './App.css';

/**
 * 라우트 단위 에러 경계
 * 경로가 바뀌면 에러 상태가 초기화되어 다른 페이지는 정상 표시된다.
 */
const RouteErrorBoundary = ({ children }: { children: ReactNode }) => {
  const location = useLocation();
  return <ErrorBoundary resetKey={location.pathname}>{children}</ErrorBoundary>;
};

/** 라우트 정의 (사용자 페이지 기본, 관리자 페이지는 /admin 하위에서 보호) */
export const AppRoutes = () => (
  <Routes>
    <Route path="/" element={<UserHome />} />

    {/* 관리자 인증 페이지(보호하지 않음) */}
    <Route path="/admin/auth" element={<AdminAuth />} />

    {/* 관리자 모든 하위 경로 보호 */}
    <Route
      path="/admin"
      element={
        <ProtectedRoute>
          <AdminHome />
        </ProtectedRoute>
      }
    />
    <Route
      path="/admin/books"
      element={
        <ProtectedRoute>
          <Books />
        </ProtectedRoute>
      }
    />
    <Route
      path="/admin/book-shelf"
      element={
        <ProtectedRoute>
          <BookShelf />
        </ProtectedRoute>
      }
    />

    {/* Chat 페이지 */}
    <Route path="/chat" element={<Chat />} />

    {/* 기본 리다이렉트 */}
    <Route path="*" element={<Navigate to="/" replace />} />
  </Routes>
);

interface AppProps {
  /** 테스트에서 주입할 QueryClient */
  queryClient?: QueryClient;
}

/**
 * 메인 App 컴포넌트
 * 전역 Provider(Query · Toast · Auth) + React Router 라우팅 설정
 */
function App({ queryClient }: AppProps) {
  return (
    <AppProviders queryClient={queryClient}>
      {/* 전역 스케일 래퍼 - 주석 처리하면 즉시 원래 크기로 돌아옵니다 */}
      <div className="ui-scale">
        <Router>
          <div className="App">
            <RouteErrorBoundary>
              <AppRoutes />
            </RouteErrorBoundary>
          </div>
        </Router>
      </div>
    </AppProviders>
  );
}

export default App;

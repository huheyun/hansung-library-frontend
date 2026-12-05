import { lazy, Suspense, type ReactNode } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import type { QueryClient } from '@tanstack/react-query';
import { AppProviders } from './providers';
import { ErrorBoundary } from '@/shared/ui/ErrorBoundary';
import PageLoader from '@/shared/ui/PageLoader';
import ProtectedRoute from '@/features/auth/components/ProtectedRoute';
import './App.css';

// 라우트 단위 코드 분할: 각 페이지는 처음 방문할 때 청크를 내려받는다
const UserHome = lazy(() => import('@/features/books/pages/UserHome'));
const AdminHome = lazy(() => import('@/features/books/pages/AdminHome'));
const Books = lazy(() => import('@/features/books/pages/Books'));
const BookShelf = lazy(() => import('@/features/shelf/pages/BookShelf'));
const Chat = lazy(() => import('@/features/chat/pages/Chat'));
const AdminAuth = lazy(() => import('@/features/auth/pages/AdminAuth'));

/**
 * 라우트 단위 에러 경계 + 지연 로딩 경계
 * 경로가 바뀌면 에러 상태가 초기화되어 다른 페이지는 정상 표시된다.
 * (청크 로딩 실패도 ErrorBoundary 가 잡는다)
 */
const RouteBoundary = ({ children }: { children: ReactNode }) => {
  const location = useLocation();
  return (
    <ErrorBoundary resetKey={location.pathname}>
      <Suspense fallback={<PageLoader />}>{children}</Suspense>
    </ErrorBoundary>
  );
};

/** 관리자 페이지: 인증 확인 후 렌더링 */
const admin = (page: ReactNode) => <ProtectedRoute>{page}</ProtectedRoute>;

/** 라우트 정의 (사용자 페이지 기본, 관리자 페이지는 /admin 하위에서 보호) */
export const AppRoutes = () => (
  <RouteBoundary>
    <Routes>
      <Route path="/" element={<UserHome />} />

      {/* 관리자 인증 페이지(보호하지 않음). 인증 후 원래 가려던 경로로 돌아간다 */}
      <Route path="/admin/auth" element={<AdminAuth />} />

      {/* 관리자 모든 하위 경로 보호 → 미인증 시 /admin/auth 로 이동 */}
      <Route path="/admin" element={admin(<AdminHome />)} />
      <Route path="/admin/books" element={admin(<Books />)} />
      <Route path="/admin/book-shelf" element={admin(<BookShelf />)} />

      {/* Chat 페이지 */}
      <Route path="/chat" element={<Chat />} />

      {/* 기본 리다이렉트 */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  </RouteBoundary>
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
      <Router>
        <div className="App">
          <AppRoutes />
        </div>
      </Router>
    </AppProviders>
  );
}

export default App;

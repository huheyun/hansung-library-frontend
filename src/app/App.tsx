import { lazy, Suspense, type ReactNode } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import type { QueryClient } from '@tanstack/react-query';
import { AppProviders } from './providers';
import { ErrorBoundary } from '@/shared/ui/ErrorBoundary';
import PageLoader from '@/shared/ui/PageLoader';
import ProtectedRoute from '@/features/auth/components/ProtectedRoute';
import { AdminLayout } from './layouts/AdminLayout';
import { UserLayout } from './layouts/UserLayout';

// 라우트 단위 코드 분할: 각 페이지는 처음 방문할 때 청크를 내려받는다
const UserHome = lazy(() => import('@/features/books/pages/UserHome'));
const AdminHome = lazy(() => import('@/features/books/pages/AdminHome'));
const Books = lazy(() => import('@/features/books/pages/Books'));
const BookShelf = lazy(() => import('@/features/shelf/pages/BookShelf'));
const Chat = lazy(() => import('@/features/chat/pages/Chat'));
const AdminAuth = lazy(() => import('@/features/auth/pages/AdminAuth'));
// 개발 서버 전용 UI 갤러리 (프로덕션 빌드에서는 라우트·청크 모두 빠진다)
const UiGallery = import.meta.env.DEV ? lazy(() => import('./dev/UiGallery')) : null;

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

/**
 * 라우트 정의
 * - 사용자 화면(UserLayout): 검색 홈, 관리자 인증, 상상챗(화면 높이를 채우는 변형)
 * - 관리자 화면(AdminLayout): /admin 하위 전체를 인증 후 렌더링 (미인증 시 /admin/auth 로 이동)
 */
export const AppRoutes = () => (
  <RouteBoundary>
    <Routes>
      <Route element={<UserLayout />}>
        <Route index element={<UserHome />} />
        {/* 관리자 인증 페이지(보호하지 않음). 인증 후 원래 가려던 경로로 돌아간다 */}
        <Route path="admin/auth" element={<AdminAuth />} />
        {UiGallery && <Route path="dev/ui" element={<UiGallery />} />}
      </Route>

      <Route element={<UserLayout fullHeight />}>
        <Route path="chat" element={<Chat />} />
      </Route>

      <Route
        path="admin"
        element={
          <ProtectedRoute>
            <AdminLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<AdminHome />} />
        <Route path="books" element={<Books />} />
        <Route path="book-shelf" element={<BookShelf />} />
      </Route>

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
        <AppRoutes />
      </Router>
    </AppProviders>
  );
}

export default App;

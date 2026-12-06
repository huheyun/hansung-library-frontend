import { Suspense } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { ErrorBoundary } from '@/shared/ui/ErrorBoundary';
import { PageLoader } from '@/shared/ui/PageLoader';

/**
 * 레이아웃 안의 페이지 자리: 라우트 단위 에러 경계 + 지연 로딩 경계
 * 페이지 청크를 받는 동안·오류가 나도 상단 바·사이드바는 그대로 남는다.
 * 경로가 바뀌면 에러 상태가 초기화된다.
 */
export function RouteOutlet() {
  const { pathname } = useLocation();
  return (
    <ErrorBoundary resetKey={pathname}>
      <Suspense fallback={<PageLoader />}>
        <Outlet />
      </Suspense>
    </ErrorBoundary>
  );
}

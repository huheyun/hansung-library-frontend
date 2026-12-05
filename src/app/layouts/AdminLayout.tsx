import { startTransition } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import {
  ArrowLeft,
  LayoutDashboard,
  LayoutGrid,
  Library,
  LogOut,
  RefreshCw,
  type LucideIcon,
} from 'lucide-react';
import { useAuth } from '@/features/auth/AuthContext';
import { cn } from '@/shared/lib/cn';
import { IconButton } from '@/shared/ui/IconButton';
import { useToast } from '@/shared/ui/toast';
import { Brand } from './Brand';
import { RouteOutlet } from './RouteOutlet';
import { SkipLink } from './SkipLink';

interface NavItem {
  to: string;
  label: string;
  icon: LucideIcon;
  end?: boolean;
}

const SECTIONS: readonly NavItem[] = [
  { to: '/admin', label: '대시보드', icon: LayoutDashboard, end: true },
  { to: '/admin/books', label: '도서 목록', icon: Library },
  { to: '/admin/book-shelf', label: '서가 상태', icon: LayoutGrid },
];

/** 데이터 새로고침 · 로그아웃 (사이드바 · 상단 바 공용) */
function useAdminActions() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const toast = useToast();
  const { adminLogout } = useAuth();
  return {
    // 페이지 전체 새로고침은 데모 목 DB·진행 중인 스캔을 초기화하므로 쿼리만 다시 불러온다
    refresh: () => {
      void queryClient.invalidateQueries();
      toast.info('데이터를 새로 불러왔습니다.', { duration: 1500 });
    },
    // 라우터는 이동을 transition 으로 처리한다. 로그아웃도 같은 transition 에 넣어야
    // "인증 해제됨 + 아직 /admin" 상태가 먼저 그려져 보호 라우트가 /admin/auth 로 보내는 일이 없다
    logout: () => {
      startTransition(() => {
        void navigate('/', { replace: true });
        adminLogout();
      });
    },
  };
}

const sidebarLinkClass = ({ isActive }: { isActive: boolean }) =>
  cn(
    'flex h-10 items-center gap-3 rounded-lg px-3 text-sm font-medium transition-colors [&_svg]:size-[1.125rem]',
    isActive
      ? 'bg-primary-50 text-primary-800 [&_svg]:text-primary-700'
      : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900 [&_svg]:text-gray-400',
  );

const tabLinkClass = ({ isActive }: { isActive: boolean }) =>
  cn(
    'relative inline-flex h-11 shrink-0 items-center gap-2 px-1 text-sm font-medium transition-colors [&_svg]:size-4',
    'after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 after:rounded-full',
    isActive
      ? 'text-primary-800 after:bg-primary-800'
      : 'text-gray-500 hover:text-gray-900 after:bg-transparent',
  );

/**
 * 관리자 화면 레이아웃
 * - 1024px 이상: 왼쪽 고정 사이드바 (섹션 · 사용자 화면으로 · 로그아웃)
 * - 1024px 미만: 상단 바 + 섹션 탭 바
 * 본문은 회색 캔버스 위에 `container-admin` 폭으로 놓인다.
 */
export function AdminLayout() {
  const { refresh, logout } = useAdminActions();

  return (
    <div className="min-h-dvh bg-canvas lg:flex">
      <SkipLink />

      {/* 데스크톱 사이드바: 열은 페이지 높이만큼 늘어나고, 안쪽 내용은 화면에 붙어 있다 */}
      <div className="hidden w-60 shrink-0 border-r border-gray-200 bg-white lg:block">
        <aside className="sticky top-0 flex h-dvh flex-col">
          <div className="flex h-16 items-center px-5">
            <Brand name="학술정보관" badge="관리자" to="/admin" showUniversity={false} />
          </div>
          <nav aria-label="관리자 메뉴" className="flex flex-1 flex-col gap-1 px-3 py-4">
            <p className="px-3 pb-2 text-2xs font-semibold tracking-wide text-gray-500">관리</p>
            {SECTIONS.map(({ to, label, icon: Icon, end }) => (
              <NavLink key={to} to={to} end={end} className={sidebarLinkClass}>
                <Icon aria-hidden="true" />
                {label}
              </NavLink>
            ))}
          </nav>
          <div className="flex flex-col gap-1 border-t border-gray-100 px-3 py-4">
            <button
              type="button"
              onClick={refresh}
              className={sidebarLinkClass({ isActive: false })}
            >
              <RefreshCw aria-hidden="true" />
              데이터 새로고침
            </button>
            <NavLink to="/" className={sidebarLinkClass({ isActive: false })}>
              <ArrowLeft aria-hidden="true" />
              사용자 화면으로
            </NavLink>
            <button
              type="button"
              onClick={logout}
              className={sidebarLinkClass({ isActive: false })}
            >
              <LogOut aria-hidden="true" />
              로그아웃
            </button>
          </div>
        </aside>
      </div>

      {/* 태블릿 상단 바 + 탭 */}
      <header className="sticky top-0 z-30 border-b border-gray-200 bg-white/95 backdrop-blur-md lg:hidden">
        <div className="container-admin flex h-14 items-center gap-2">
          <Brand name="학술정보관" badge="관리자" to="/admin" />
          <div className="ml-auto flex items-center gap-1">
            <IconButton
              aria-label="데이터 새로고침"
              icon={<RefreshCw />}
              onClick={refresh}
              showTooltip
            />
            <NavLink
              to="/"
              className="inline-flex h-11 items-center gap-1.5 rounded-lg px-3 text-sm font-medium text-gray-600 hover:bg-gray-100 hover:text-gray-900"
            >
              <ArrowLeft aria-hidden="true" className="size-4" />
              사용자 화면
            </NavLink>
            <button
              type="button"
              onClick={logout}
              className="inline-flex h-11 items-center gap-1.5 rounded-lg px-3 text-sm font-medium text-gray-600 hover:bg-gray-100 hover:text-gray-900"
            >
              <LogOut aria-hidden="true" className="size-4" />
              로그아웃
            </button>
          </div>
        </div>
        <nav aria-label="관리자 메뉴" className="container-admin flex gap-6 overflow-x-auto">
          {SECTIONS.map(({ to, label, icon: Icon, end }) => (
            <NavLink key={to} to={to} end={end} className={tabLinkClass}>
              <Icon aria-hidden="true" />
              {label}
            </NavLink>
          ))}
        </nav>
      </header>

      <main id="main-content" tabIndex={-1} className="min-w-0 flex-1 outline-none">
        <div className="container-admin py-6 md:py-8 lg:py-10">
          <RouteOutlet />
        </div>
      </main>
    </div>
  );
}

export default AdminLayout;

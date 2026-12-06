import { NavLink } from 'react-router-dom';
import { ExternalLink, MessageCircle, Search, Settings } from 'lucide-react';
import { cn } from '@/shared/lib/cn';
import { LIBRARY_HOMEPAGE_URL } from '@/shared/lib/links';
import { Brand } from './Brand';
import { RouteOutlet } from './RouteOutlet';
import { SkipLink } from './SkipLink';

const NAV = [
  { to: '/', label: '검색', icon: Search, end: true },
  { to: '/chat', label: '상상챗', icon: MessageCircle, end: false },
] as const;

const navLinkClass = ({ isActive }: { isActive: boolean }) =>
  cn(
    'inline-flex h-11 items-center gap-1.5 rounded-lg px-3 lg:h-9 text-sm font-medium transition-colors [&_svg]:size-4',
    isActive
      ? 'bg-primary-50 text-primary-800'
      : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900',
  );

interface UserLayoutProps {
  /**
   * 채팅처럼 화면 높이를 꽉 채우는 페이지용.
   * 본문이 남은 높이를 채우는 flex 컬럼이 되고 푸터를 숨긴다.
   */
  fullHeight?: boolean;
}

/**
 * 사용자 화면 레이아웃: 상단 바(로고 · 검색 · 상상챗 · 관리자) + 본문 + 푸터
 * 본문 폭은 페이지가 정한다. 일반 페이지는 `container-page` 유틸리티로 감싼다.
 */
export function UserLayout({ fullHeight = false }: UserLayoutProps) {
  return (
    <div className={cn('flex flex-col bg-white', fullHeight ? 'h-dvh' : 'min-h-dvh')}>
      <SkipLink />
      <header className="sticky top-0 z-40 shrink-0 border-b border-gray-100 bg-white/90 backdrop-blur-md">
        <div className="container-page flex h-16 items-center gap-4">
          <Brand />
          <nav aria-label="주 메뉴" className="ml-auto flex items-center gap-1">
            {NAV.map(({ to, label, icon: Icon, end }) => (
              <NavLink key={to} to={to} end={end} className={navLinkClass}>
                <Icon aria-hidden="true" />
                {label}
              </NavLink>
            ))}
            <span aria-hidden="true" className="mx-2 h-5 w-px bg-gray-200" />
            <NavLink to="/admin" className={navLinkClass}>
              <Settings aria-hidden="true" />
              관리자
            </NavLink>
          </nav>
        </div>
      </header>

      <main
        id="main-content"
        tabIndex={-1}
        className={cn('outline-none', fullHeight ? 'flex min-h-0 flex-1 flex-col' : 'flex-1')}
      >
        <RouteOutlet />
      </main>

      {!fullHeight && (
        <footer className="mt-16 border-t border-gray-100 bg-gray-50">
          {/* 1366px 미만에서는 떠 있는 상상챗 버튼이 푸터 링크를 가리지 않게 아래 여백을 둔다 */}
          <div className="container-page flex flex-col gap-3 pt-8 pb-28 text-sm text-gray-500 md:flex-row md:items-center md:justify-between min-[1366px]:pb-8">
            <div>
              <p className="font-medium text-gray-700">한성대학교 학술정보관 도서 안내</p>
              <p className="mt-1 text-xs">
                데모 모드 — 도서·로봇 데이터는 브라우저 안에서 시뮬레이션됩니다.
              </p>
            </div>
            <a
              href={LIBRARY_HOMEPAGE_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="-mx-2 inline-flex h-11 items-center gap-1 self-start rounded-md px-2 font-medium lg:h-8 text-gray-600 hover:text-gray-900 md:self-auto"
            >
              학술정보관 홈페이지
              <ExternalLink aria-hidden="true" className="size-3.5" />
              <span className="sr-only">(새 창)</span>
            </a>
          </div>
        </footer>
      )}
    </div>
  );
}

export default UserLayout;

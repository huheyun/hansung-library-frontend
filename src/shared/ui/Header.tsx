import { useLocation, useNavigate } from 'react-router-dom';
import './Header.css';

/**
 * 헤더 컴포넌트
 * 모든 페이지의 상단에 표시되는 공통 헤더
 * 페이지 새로고침 기능과 네비게이션 기능을 제공
 */
interface HeaderProps {
  title?: string;
}

/** 관리자 네비게이션 메뉴 */
const NAV_ITEMS = [
  { path: '/admin', icon: '🏠', label: '관리자 메인' },
  { path: '/admin/books', icon: '📚', label: '도서목록' },
  { path: '/admin/book-shelf', icon: '📖', label: '책장상태' },
  { path: '/', icon: '👤', label: '사용자 페이지' },
] as const;

const Header = ({ title = '학술정보관 관리 시스템' }: HeaderProps) => {
  const navigate = useNavigate();
  const { pathname } = useLocation();

  /**
   * 페이지 새로고침 함수
   * 헤더 제목을 클릭하면 현재 페이지를 새로고침
   */
  const handleRefresh = () => {
    window.location.reload();
  };

  return (
    <header className="header">
      <div className="header-content">
        {/* 헤더 왼쪽 영역 (로고 + 제목) */}
        <div className="header-left">
          {/* 헤더 로고 이미지 */}
          <div className="header-logo">
            <img
              src="/images/image1.png"
              alt="도서관 로고"
              className="header-logo-image"
              onError={(e) => {
                e.currentTarget.style.display = 'none';
              }}
            />
          </div>

          {/* 헤더 제목 - 클릭 시 페이지 새로고침 */}
          <h1 className="header-title" title="클릭하여 페이지 새로고침">
            <button type="button" className="header-title-button" onClick={handleRefresh}>
              {title}
            </button>
          </h1>
        </div>

        {/* 네비게이션 메뉴 */}
        <nav className="header-nav" aria-label="관리자 메뉴">
          {NAV_ITEMS.map(({ path, icon, label }) => (
            <button
              key={path}
              type="button"
              className="nav-button"
              onClick={() => navigate(path)}
              aria-current={pathname === path ? 'page' : undefined}
            >
              <span aria-hidden="true">{icon} </span>
              {label}
            </button>
          ))}
        </nav>
      </div>
    </header>
  );
};

export default Header;

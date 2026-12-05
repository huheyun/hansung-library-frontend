import { Link } from 'react-router-dom';
import { cn } from '@/shared/lib/cn';

const LOGO_SRC = `${import.meta.env.BASE_URL}images/image1.png`;

interface BrandProps {
  /** 로고 옆 서비스 이름 */
  name?: string;
  /** 이름 뒤 작은 라벨 (예: 관리자) */
  badge?: string;
  to?: string;
  /** false 면 '한성대학교' 글자를 숨긴다 (좁은 사이드바) */
  showUniversity?: boolean;
  className?: string;
}

/** 한성대학교 로고 + 서비스 이름 (상단 바·사이드바 공용) */
export function Brand({
  name = '학술정보관',
  badge,
  to = '/',
  showUniversity = true,
  className,
}: BrandProps) {
  return (
    <Link
      to={to}
      className={cn('group flex shrink-0 items-center gap-3 rounded-md', className)}
      aria-label={`한성대학교 ${name}${badge ? ` ${badge}` : ''} 홈`}
    >
      {/* 로고 이미지에서 H 심벌만 잘라 보인다 (글자는 아래 워드마크로 선명하게) */}
      <span aria-hidden="true" className="block h-8 w-[1.375rem] shrink-0 overflow-hidden">
        <img src={LOGO_SRC} alt="" className="h-8 w-auto max-w-none" width={65} height={32} />
      </span>
      <span className="flex items-center gap-1.5 text-[0.9375rem] font-semibold tracking-snug text-gray-900">
        {showUniversity && <span className="text-gray-500">한성대학교</span>}
        {name}
        {badge && (
          <span className="rounded-sm bg-primary-50 px-1.5 py-0.5 text-2xs font-semibold text-primary-700">
            {badge}
          </span>
        )}
      </span>
    </Link>
  );
}

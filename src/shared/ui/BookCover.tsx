import { useState, type CSSProperties } from 'react';
import {
  KDC_CLASS_NAMES,
  KDC_COVER_PALETTE,
  NEUTRAL_COVER,
  kdcMainClass,
} from '@/shared/lib/categories';
import { cn } from '@/shared/lib/cn';

export type BookCoverSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl' | 'fill';

const WIDTHS: Record<BookCoverSize, string> = {
  xs: 'w-10 rounded-[3px]', // 40px — 표 썸네일
  sm: 'w-14 rounded-xs', // 56px — 목록
  md: 'w-28 rounded-sm', // 112px — 카드
  lg: 'w-40 rounded-md', // 160px — 상세
  xl: 'w-52 rounded-md', // 208px — 큰 상세
  fill: 'w-full rounded-sm', // 부모 폭에 맞춤 (그리드 카드)
};

export interface BookCoverProps {
  title: string;
  author?: string;
  /** KDC 분류기호 (예: '813.7'). 첫 자리로 표지 색을 고른다 */
  kdc?: string;
  /** 실제 표지 URL. 주어지고 로드에 성공할 때만 보이고, 아니면 생성 표지가 남는다 */
  imageUrl?: string;
  size?: BookCoverSize;
  /**
   * true 면 장식으로 처리(alt 없음). 옆에 제목이 글자로 함께 있을 때 쓴다.
   * false(기본)면 "제목 표지"로 읽힌다.
   */
  decorative?: boolean;
  className?: string;
}

/** FNV-1a 해시 (같은 제목은 늘 같은 표지) */
function hash(value: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < value.length; i++) {
    h ^= value.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

/**
 * 도서 표지
 * - 이미지가 없거나 실패하면 제목 + KDC 분류 색으로 표지를 그린다 (외부 의존성 없음, 결정적).
 * - 비율 2:3. 글자 크기는 컨테이너 폭(cqi)에 비례해 어떤 크기에서도 같은 구도를 유지한다.
 * - 아주 작은 크기(xs·sm)에서는 제목 첫 글자만 크게 보인다.
 */
export function BookCover({
  title,
  author,
  kdc,
  imageUrl,
  size = 'md',
  decorative = false,
  className,
}: BookCoverProps) {
  const [imageState, setImageState] = useState<'loading' | 'loaded' | 'error'>('loading');
  const [prevUrl, setPrevUrl] = useState(imageUrl);
  if (prevUrl !== imageUrl) {
    // 다른 책으로 바뀌면 이미지 상태를 다시 판단한다
    setPrevUrl(imageUrl);
    setImageState('loading');
  }

  const mainClass = kdcMainClass(kdc);
  const palette = (mainClass && KDC_COVER_PALETTE[mainClass]) || NEUTRAL_COVER;
  const h = hash(title);
  const motif = h % 3;
  const label = mainClass ? KDC_CLASS_NAMES[mainClass] : '';
  const initial = title.trim().charAt(0);
  const showImage = Boolean(imageUrl) && imageState !== 'error';

  const style = {
    '--cover-bg': palette.bg,
    '--cover-accent': palette.accent,
  } as CSSProperties;

  return (
    <div
      role={decorative ? undefined : 'img'}
      aria-label={decorative ? undefined : `${title} 표지`}
      aria-hidden={decorative || undefined}
      style={style}
      className={cn(
        '@container relative aspect-[2/3] shrink-0 overflow-hidden bg-[var(--cover-bg)] text-white shadow-sm ring-1 ring-black/5 select-none',
        WIDTHS[size],
        className,
      )}
    >
      {/* 생성 표지 (이미지 로딩 중·실패 시 보임) */}
      <div aria-hidden="true" className="absolute inset-0">
        {/* 은은한 광택 */}
        <div className="absolute inset-0 bg-gradient-to-br from-white/10 via-transparent to-black/15" />
        {/* 책등 */}
        <div className="absolute inset-y-0 left-0 w-[6%] bg-black/20" />
        <div className="absolute inset-y-0 left-[6%] w-px bg-white/15" />
        {/* 제목별 장식 */}
        {motif === 0 && (
          <div className="absolute right-[-18%] top-[-10%] aspect-square w-[62%] rounded-full border-[max(1px,1.6cqi)] border-[var(--cover-accent)] opacity-40" />
        )}
        {motif === 1 && (
          <div className="absolute inset-x-0 bottom-[22%] h-[3%] bg-[var(--cover-accent)] opacity-50" />
        )}
        {motif === 2 && (
          <div className="absolute bottom-0 right-0 h-[30%] w-[42%] rounded-tl-[40%] bg-[var(--cover-accent)] opacity-25" />
        )}

        {/* 큰 크기: 분류 · 제목 · 저자 */}
        <div className="absolute inset-0 flex flex-col py-[11%] pr-[10%] pl-[16%] @max-[5.5rem]:hidden">
          {label && (
            <p className="text-[7.5cqi] font-semibold tracking-wide text-[var(--cover-accent)]">
              {label}
              {kdc ? ` ${kdc}` : ''}
            </p>
          )}
          <div className="mt-[8%] h-[max(1px,1.2cqi)] w-[18%] bg-[var(--cover-accent)]" />
          <p className="mt-[8%] line-clamp-4 text-[12cqi] leading-[1.22] font-bold tracking-tight break-keep">
            {title}
          </p>
          {author && (
            <p className="mt-auto line-clamp-2 text-[7.5cqi] leading-snug font-medium text-white/80">
              {author}
            </p>
          )}
        </div>

        {/* 작은 크기: 첫 글자 */}
        <div className="absolute inset-0 hidden items-center justify-center pl-[6%] text-[44cqi] font-bold @max-[5.5rem]:flex">
          {initial}
        </div>
      </div>

      {/* 실제 표지 이미지: 로드에 성공했을 때만 위에 덮는다 */}
      {showImage && (
        <img
          src={imageUrl}
          alt=""
          loading="lazy"
          decoding="async"
          onLoad={() => setImageState('loaded')}
          onError={() => setImageState('error')}
          className={cn(
            'absolute inset-0 size-full bg-white object-cover transition-opacity duration-200',
            imageState === 'loaded' ? 'opacity-100' : 'opacity-0',
          )}
        />
      )}
    </div>
  );
}

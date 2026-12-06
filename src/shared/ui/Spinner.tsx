import { cn } from '@/shared/lib/cn';

const SIZES = { xs: 'size-3.5', sm: 'size-4', md: 'size-5', lg: 'size-8' } as const;

export interface SpinnerProps {
  size?: keyof typeof SIZES;
  /**
   * 스크린 리더 안내 문구. 지정하면 role="status" 로 읽힌다.
   * 버튼 안처럼 다른 곳에서 상태를 알리면 생략한다(장식용).
   */
  label?: string;
  className?: string;
}

/** 회전 표시. 색은 currentColor 를 따른다 (reduced-motion 에서는 멈춘다) */
export function Spinner({ size = 'md', label, className }: SpinnerProps) {
  const svg = (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className={cn('shrink-0 animate-spin motion-reduce:animate-none', SIZES[size], className)}
    >
      <circle cx="12" cy="12" r="9.5" stroke="currentColor" strokeOpacity="0.2" strokeWidth="3" />
      <path
        d="M21.5 12A9.5 9.5 0 0 0 12 2.5"
        stroke="currentColor"
        strokeWidth="3"
        strokeLinecap="round"
      />
    </svg>
  );
  if (!label) return svg;
  return (
    <span role="status" className="inline-flex items-center">
      {svg}
      <span className="sr-only">{label}</span>
    </span>
  );
}

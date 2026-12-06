import type { ComponentPropsWithRef, ReactNode } from 'react';
import { CircleCheck, CircleHelp, CircleX, ArrowDownUp, MapPinOff } from 'lucide-react';
import type { BookStatus } from '@/shared/api/types';
import { BOOK_STATUS_META } from '@/shared/lib/bookStatus';
import { cn } from '@/shared/lib/cn';
import { BADGE_TONES as TONES, type BadgeTone } from './styles';

export interface BadgeProps extends ComponentPropsWithRef<'span'> {
  tone?: BadgeTone;
  size?: 'sm' | 'md';
  /** 앞에 색 점 표시 */
  dot?: boolean;
  icon?: ReactNode;
}

/** 작은 상태 라벨 */
export function Badge({
  tone = 'neutral',
  size = 'md',
  dot = false,
  icon,
  className,
  children,
  ...props
}: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full border font-medium',
        size === 'sm' ? 'h-5 px-2 text-2xs' : 'h-6 px-2.5 text-xs',
        '[&_svg]:size-3.5',
        TONES[tone].box,
        className,
      )}
      {...props}
    >
      {dot && <span aria-hidden="true" className={cn('size-1.5 rounded-full', TONES[tone].dot)} />}
      {icon && (
        <span aria-hidden="true" className="contents">
          {icon}
        </span>
      )}
      {children}
    </span>
  );
}

const STATUS_ICONS: Record<BookStatus, ReactNode> = {
  available: <CircleCheck />,
  'not-available': <CircleX />,
  misplaced: <ArrowDownUp />,
  'wrong-location': <MapPinOff />,
};

export interface BookStatusBadgeProps extends Omit<BadgeProps, 'tone' | 'children'> {
  status: BookStatus;
  /** 아이콘 대신 색 점 */
  variant?: 'icon' | 'dot';
  /** 라벨 바꾸기 (기본: 책 있음 / 책 없음 / 순서 바뀜 / 위치 잘못됨) */
  label?: string;
}

/** 도서 상태 배지: 색만이 아니라 아이콘·글자로도 상태를 구분한다 */
export function BookStatusBadge({
  status,
  variant = 'icon',
  label,
  ...props
}: BookStatusBadgeProps) {
  const meta = BOOK_STATUS_META[status];
  return (
    <Badge
      tone={meta.tone}
      dot={variant === 'dot'}
      icon={variant === 'icon' ? (STATUS_ICONS[status] ?? <CircleHelp />) : undefined}
      {...props}
    >
      {label ?? meta.label}
    </Badge>
  );
}

import { cn } from '@/shared/lib/cn';
import avatarSrc from '../assets/sangsang-avatar.png';

interface AssistantAvatarProps {
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const SIZES = { sm: 'size-7', md: 'size-8', lg: 'size-12' };

/** 상상부기 얼굴 아바타 (장식: 옆에 이름이나 역할이 글자로 있다) */
export function AssistantAvatar({ size = 'md', className }: AssistantAvatarProps) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        'inline-flex shrink-0 overflow-hidden rounded-full bg-primary-50 ring-1 ring-primary-100',
        SIZES[size],
        className,
      )}
    >
      <img src={avatarSrc} alt="" width={64} height={64} className="size-full object-cover" />
    </span>
  );
}

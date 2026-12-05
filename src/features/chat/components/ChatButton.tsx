import { Link } from 'react-router-dom';
import { cn } from '@/shared/lib/cn';
import mascot from '../assets/sangsang_fab.png';

interface ChatButtonProps {
  className?: string;
}

/**
 * 상상챗 바로가기 (화면 오른쪽 아래 고정)
 * 마스코트 '상상부기' 말풍선 이미지를 작게 쓰고, 마우스를 올리거나 키보드로 포커스하면 설명 라벨이 나온다.
 * 이동이므로 버튼이 아니라 링크다.
 */
const ChatButton = ({ className }: ChatButtonProps) => (
  <Link
    to="/chat"
    aria-label="상상챗으로 이동 — 상상부기에게 책 추천받기"
    className={cn(
      'group fixed right-[max(1.25rem,env(safe-area-inset-right))] bottom-[max(1.25rem,env(safe-area-inset-bottom))] z-30 flex items-center gap-3 rounded-full',
      'focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary-500 lg:right-8 lg:bottom-8',
      className,
    )}
  >
    <span
      aria-hidden="true"
      className="pointer-events-none translate-x-2 rounded-full bg-gray-900 px-3.5 py-2 text-sm font-medium whitespace-nowrap text-white opacity-0 shadow-md transition-[opacity,translate] duration-200 group-hover:translate-x-0 group-hover:opacity-100 group-focus-visible:translate-x-0 group-focus-visible:opacity-100 motion-reduce:transition-none"
    >
      상상부기에게 물어보기
    </span>
    <img
      src={mascot}
      alt=""
      width={72}
      height={72}
      className="size-16 drop-shadow-[0_6px_14px_rgb(11_42_91/0.28)] transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:scale-105 motion-reduce:transition-none motion-reduce:group-hover:transform-none lg:size-[4.5rem]"
    />
  </Link>
);

export default ChatButton;

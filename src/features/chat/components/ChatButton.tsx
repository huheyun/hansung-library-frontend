import { Link } from 'react-router-dom';
import { cn } from '@/shared/lib/cn';
import { AssistantAvatar } from './AssistantAvatar';

interface ChatButtonProps {
  className?: string;
}

/**
 * 화면 오른쪽 아래 떠 있는 상상챗 바로가기.
 * 평소에는 마스코트 아바타만 보여 본문을 가리지 않고, 마우스를 올리거나 키보드로 포커스하면
 * "상상부기에게 물어보기" 문구가 펼쳐진다. 여백이 넉넉한 아주 넓은 화면(1536px 이상)에서는 항상 보인다.
 * 이동이므로 버튼이 아니라 링크다.
 */
const ChatButton = ({ className }: ChatButtonProps) => (
  <Link
    to="/chat"
    aria-label="상상챗에서 상상부기에게 물어보기"
    className={cn(
      'fixed right-[max(1rem,env(safe-area-inset-right))] bottom-[max(1.25rem,env(safe-area-inset-bottom))] z-30 inline-flex items-center gap-2.5 rounded-full border border-gray-200 bg-white p-1.5 text-sm font-semibold text-gray-800 shadow-lg',
      'transition-[box-shadow,transform] duration-200 hover:-translate-y-0.5 hover:shadow-xl motion-reduce:transition-none motion-reduce:hover:translate-y-0',
      'group focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary-500 hover:pr-4 focus-visible:pr-4 lg:right-8 lg:bottom-8 2xl:pr-4',
      className,
    )}
  >
    <AssistantAvatar size="lg" className="size-11" />
    <span
      aria-hidden="true"
      className="hidden group-hover:inline group-focus-visible:inline 2xl:inline"
    >
      상상부기에게 물어보기
    </span>
  </Link>
);

export default ChatButton;

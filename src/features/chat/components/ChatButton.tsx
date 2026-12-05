import { Link } from 'react-router-dom';
import avatarSrc from '../assets/sangsang-avatar.png';

/**
 * 화면 오른쪽 아래 떠 있는 상상챗 바로가기.
 * 넓은 화면에서는 마스코트 + "상상부기에게 물어보기", 좁은 화면에서는 마스코트만 보인다.
 */
const ChatButton = () => (
  <Link
    to="/chat"
    aria-label="상상챗에서 상상부기에게 물어보기"
    className="fixed right-[max(1rem,env(safe-area-inset-right))] bottom-[max(1.25rem,env(safe-area-inset-bottom))] z-30 inline-flex items-center gap-2.5 rounded-full border border-gray-200 bg-white p-1.5 text-sm font-semibold text-gray-800 shadow-lg transition-[box-shadow,transform] duration-200 hover:-translate-y-0.5 hover:shadow-xl md:pr-4 lg:right-8 lg:bottom-8"
  >
    <span className="inline-flex size-11 overflow-hidden rounded-full bg-primary-50 ring-1 ring-primary-100">
      <img src={avatarSrc} alt="" width={64} height={64} className="size-full object-cover" />
    </span>
    <span aria-hidden="true" className="hidden md:inline">
      상상부기에게 물어보기
    </span>
  </Link>
);

export default ChatButton;

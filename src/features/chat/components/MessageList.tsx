import type { ChatBookRef } from '@/shared/api/types';
import type { ChatMessage } from '../types';
import MessageBubble from './MessageBubble';

interface MessageListProps {
  messages: ChatMessage[];
  onRetry: (messageId: string) => void;
  isStreaming: boolean;
  onOpenBook: (book: ChatBookRef) => void;
}

/** 대화 목록 (스크롤은 페이지가 맡는다) */
const MessageList = ({ messages, onRetry, isStreaming, onOpenBook }: MessageListProps) => {
  // 답변이 끝날 때마다 바뀌는 안내 문구 (같은 문구면 다시 읽지 않으므로 순번 포함)
  const last = messages[messages.length - 1];
  const answerCount = messages.filter((m) => m.role === 'assistant').length;
  const doneNotice =
    last?.role === 'assistant' && last.status === 'done'
      ? `상상부기 답변 ${answerCount}번이 도착했습니다.`
      : '';

  return (
    <>
      <ul className="flex flex-col gap-6" aria-label="대화 내용">
        {messages.map((msg) => (
          <MessageBubble
            key={msg.id}
            message={msg}
            onRetry={onRetry}
            retryDisabled={isStreaming}
            onOpenBook={onOpenBook}
          />
        ))}
      </ul>
      {/* 스크린리더 안내: 토큰마다 읽지 않고, 답변이 끝났을 때 한 번 알린다 */}
      <div className="sr-only" role="status" aria-live="polite">
        {doneNotice}
      </div>
    </>
  );
};

export default MessageList;

import { useEffect, useRef } from 'react';
import type { ChatMessage } from '../types';
import MessageBubble from './MessageBubble';

interface MessageListProps {
  messages: ChatMessage[];
  onRetry: (messageId: string) => void;
  isStreaming: boolean;
}

const MessageList = ({ messages, onRetry, isStreaming }: MessageListProps) => {
  const endRef = useRef<HTMLLIElement>(null);
  const prevCountRef = useRef(messages.length);

  useEffect(() => {
    // 새 메시지는 부드럽게, 스트리밍 중 내용 증가는 즉시 따라가며 스크롤 (화면 떨림 방지)
    const added = messages.length !== prevCountRef.current;
    prevCountRef.current = messages.length;
    const id = setTimeout(() => {
      endRef.current?.scrollIntoView?.({ behavior: added ? 'smooth' : 'auto', block: 'end' });
    }, 0);
    return () => clearTimeout(id);
  }, [messages]);

  // 첫 인사말 이후 답변이 완료될 때마다 바뀌는 안내 문구 (같은 문구면 다시 읽지 않으므로 순번 포함)
  const last = messages[messages.length - 1];
  const answerCount = messages.filter((m) => m.role === 'assistant').length;
  const doneNotice =
    messages.length > 1 && last?.role === 'assistant' && last.status === 'done'
      ? `챗봇 답변 ${answerCount - 1}번이 도착했습니다.`
      : '';

  return (
    <>
      <ul className="message-list">
        {messages.map((msg) => (
          <MessageBubble key={msg.id} message={msg} onRetry={onRetry} retryDisabled={isStreaming} />
        ))}
        <li ref={endRef} className="message-list-end" aria-hidden="true" />
      </ul>
      {/* 스크린리더 안내: 토큰마다 읽지 않고, 답변이 끝났을 때 한 번 알린다 (본문은 목록에서 읽음) */}
      <div className="sr-only" role="status" aria-live="polite">
        {doneNotice}
      </div>
    </>
  );
};

export default MessageList;

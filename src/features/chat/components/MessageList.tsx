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

  return (
    <ul className="message-list">
      {messages.map((msg) => (
        <MessageBubble key={msg.id} message={msg} onRetry={onRetry} retryDisabled={isStreaming} />
      ))}
      <li ref={endRef} className="message-list-end" aria-hidden="true" />
    </ul>
  );
};

export default MessageList;

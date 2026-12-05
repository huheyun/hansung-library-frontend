import { ASSISTANT_ICON } from '../constants';
import type { ChatMessage } from '../types';
import MessageSources from './MessageSources';
import TypingBubble from './TypingBubble';

interface MessageBubbleProps {
  message: ChatMessage;
  onRetry?: (messageId: string) => void;
  /** 다른 응답이 진행 중이면 재시도 비활성화 */
  retryDisabled?: boolean;
}

const MessageBubble = ({ message, onRetry, retryDisabled }: MessageBubbleProps) => {
  const { role, status, content, timestamp, sources, retryPayload } = message;

  // 첫 토큰 도착 전에는 타이핑 버블
  if (status === 'streaming' && content === '') {
    return <TypingBubble timestamp={timestamp} />;
  }

  const bubbleClass = [
    'message-bubble',
    status === 'error' || status === 'notice' ? 'error' : '',
    status === 'streaming' ? 'streaming' : '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <li className={`message ${role}`}>
      {role === 'assistant' && (
        <img src={ASSISTANT_ICON} alt="assistant icon" className="message-icon" />
      )}
      <div className={bubbleClass} aria-busy={status === 'streaming' || undefined}>
        <span className="message-content">{content}</span>
        {status === 'aborted' && <span className="message-aborted">응답 생성을 중지했습니다.</span>}
        {status === 'done' && sources && <MessageSources sources={sources} />}
        <span className="timestamp">{timestamp}</span>

        {(status === 'error' || status === 'aborted') && retryPayload && onRetry && (
          <button
            type="button"
            className="retry-btn"
            disabled={retryDisabled}
            onClick={() => onRetry(message.id)}
          >
            다시 시도
          </button>
        )}
      </div>
    </li>
  );
};

export default MessageBubble;

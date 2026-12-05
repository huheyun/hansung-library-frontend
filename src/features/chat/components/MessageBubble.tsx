import { CircleAlert, RotateCcw } from 'lucide-react';
import type { ChatBookRef } from '@/shared/api/types';
import { cn } from '@/shared/lib/cn';
import { Button } from '@/shared/ui';
import type { ChatMessage } from '../types';
import { AssistantAvatar } from './AssistantAvatar';
import { BookRefCards } from './BookRefCards';
import { Markdown } from './Markdown';
import MessageSources from './MessageSources';

interface MessageBubbleProps {
  message: ChatMessage;
  onRetry?: (messageId: string) => void;
  /** 다른 응답이 진행 중이면 재시도 비활성화 */
  retryDisabled?: boolean;
  onOpenBook?: (book: ChatBookRef) => void;
}

/** 첫 토큰을 기다리는 동안의 점 세 개 */
function TypingDots() {
  return (
    <span role="status" aria-label="응답 작성 중" className="flex h-6 items-center gap-1">
      {[0, 150, 300].map((delay) => (
        <span
          key={delay}
          aria-hidden="true"
          style={{ animationDelay: `${delay}ms` }}
          className="size-1.5 animate-bounce rounded-full bg-gray-400"
        />
      ))}
    </span>
  );
}

const MessageBubble = ({ message, onRetry, retryDisabled, onOpenBook }: MessageBubbleProps) => {
  const { role, status, content, timestamp, sources, books, retryPayload } = message;

  if (role === 'user') {
    return (
      <li className="flex flex-col items-end gap-1 pl-10 sm:pl-16">
        <h3 className="sr-only">내 질문</h3>
        <div className="max-w-full rounded-2xl rounded-br-md bg-primary-800 px-4 py-2.5 text-[0.9375rem] leading-relaxed whitespace-pre-wrap text-white">
          {content}
        </div>
        <span className="px-1 text-2xs text-gray-500">{timestamp}</span>
      </li>
    );
  }

  const waiting = status === 'streaming' && content === '';
  const isError = status === 'error';
  const isNotice = status === 'notice';
  // 출처 중 이미 도서 카드로 보이는 책은 칩에서 뺀다
  const cardBarcodes = new Set(books?.map((b) => b.barcode));
  const restSources = sources?.filter((s) => !s.barcode || !cardBarcodes.has(s.barcode)) ?? [];

  return (
    <li className="flex items-start gap-3">
      <AssistantAvatar className="mt-0.5" />
      <div className="flex min-w-0 flex-1 flex-col items-start gap-1">
        <h3 className="sr-only">상상부기 답변</h3>
        <div
          aria-busy={status === 'streaming' || undefined}
          className={cn(
            'max-w-full rounded-2xl rounded-tl-md border px-4 py-3 text-[0.9375rem] leading-relaxed text-gray-800',
            isError || isNotice
              ? 'border-danger-bg bg-danger-bg text-danger-fg'
              : 'border-gray-100 bg-gray-50',
            books?.length && 'w-full',
          )}
        >
          {waiting ? (
            <TypingDots />
          ) : (
            <>
              {(isError || isNotice) && (
                <CircleAlert aria-hidden="true" className="mr-1.5 mb-0.5 inline size-4" />
              )}
              {isError || isNotice ? <span>{content}</span> : <Markdown text={content} />}
              {status === 'aborted' && (
                <p className="mt-2 text-xs font-medium text-gray-500">응답 생성을 중지했어요.</p>
              )}
              {status === 'done' && books && books.length > 0 && onOpenBook && (
                <BookRefCards books={books} onOpen={onOpenBook} />
              )}
              {status === 'done' && <MessageSources sources={restSources} />}
            </>
          )}
        </div>
        <div className="flex items-center gap-2 px-1">
          <span className="text-2xs text-gray-500">{timestamp}</span>
          {(isError || status === 'aborted') && retryPayload && onRetry && (
            <Button
              size="sm"
              variant="ghost"
              leftIcon={<RotateCcw aria-hidden="true" />}
              disabled={retryDisabled}
              onClick={() => onRetry(message.id)}
              className="-my-1 h-7 px-2 text-xs"
            >
              다시 시도
            </Button>
          )}
        </div>
      </div>
    </li>
  );
};

export default MessageBubble;

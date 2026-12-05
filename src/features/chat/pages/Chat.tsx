import { useMemo, useRef, useState, type ReactNode } from 'react';
import { ArrowDown, SquarePen } from 'lucide-react';
import type { ChatBookRef } from '@/shared/api/types';
import { Button } from '@/shared/ui';
import { AssistantAvatar } from '../components/AssistantAvatar';
import { BookDetailSheet } from '@/features/books/components/BookDetailSheet';
import { Composer } from '../components/Composer';
import MessageList from '../components/MessageList';
import RecommendFlow from '../components/RecommendFlow';
import { CompactSuggestions, IntroSuggestions } from '../components/SuggestedQuestions';
import mascotSrc from '../assets/sangsang-mascot.png';
import { ASSISTANT_NAME, SUGGESTION_PROMPTS, type SuggestionType } from '../constants';
import { GREETING_ID, useChat } from '../hooks/useChat';
import { buildRecommendPrompt, type RecommendFormValues } from '../hooks/useRecommendForm';
import { useStickToBottom } from '../hooks/useStickToBottom';

/** 대화 열 폭: 768 에서는 화면을 다 쓰고, 넓은 화면에서는 읽기 좋은 폭으로 가운데 */
const COLUMN = 'mx-auto w-full max-w-3xl px-[var(--gutter)]';

function ChatIntro({ children }: { children: ReactNode }) {
  return (
    <div className="flex flex-1 flex-col justify-center py-4">
      <div className="mb-10 flex flex-col items-center text-center [@media(max-height:640px)]:mb-6">
        <img
          src={mascotSrc}
          alt="한성대 마스코트 상상부기"
          width={112}
          height={112}
          className="mb-4 size-24 sm:size-28 [@media(max-height:640px)]:size-16"
        />
        <h2 className="text-2xl font-bold tracking-tight text-gray-900">
          안녕하세요, {ASSISTANT_NAME}예요
        </h2>
        <p className="mt-2 max-w-md text-[0.9375rem] text-gray-600">
          운영시간, 대출·반납 규정, 열람실 이용부터 책 추천까지 편하게 물어보세요.
        </p>
      </div>
      {children}
    </div>
  );
}

const Chat = () => {
  const { messages, isStreaming, send, retry, stop, addNotice, reset } = useChat();
  const [recommendFlow, setRecommendFlow] = useState(false);
  const [openBook, setOpenBook] = useState<ChatBookRef | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  const visibleMessages = useMemo(() => messages.filter((m) => m.id !== GREETING_ID), [messages]);
  const started = visibleMessages.length > 0;

  const contentKey = useMemo(() => ({ messages, recommendFlow }), [messages, recommendFlow]);
  const { showPill, jumpToBottom, resetToTop, scrollProps } = useStickToBottom(
    scrollRef,
    contentKey,
  );

  const ask = (question: string) => {
    jumpToBottom(false);
    void send(question);
  };

  const handleSuggest = (type: SuggestionType) => ask(SUGGESTION_PROMPTS[type]);

  const openRecommend = () => {
    jumpToBottom(false);
    setRecommendFlow(true);
  };

  const closeRecommend = () => {
    setRecommendFlow(false);
    inputRef.current?.focus();
  };

  const handleRecommendSubmit = (values: RecommendFormValues) => {
    if (isStreaming) return;
    const result = buildRecommendPrompt(values);
    if (!result.ok) {
      addNotice(result.message);
      return;
    }
    closeRecommend();
    ask(result.prompt);
  };

  const handleReset = () => {
    reset();
    setRecommendFlow(false);
    resetToTop();
    inputRef.current?.focus();
  };

  const showCompactSuggestions = started && !recommendFlow;

  return (
    <div className="relative flex min-h-0 flex-1 flex-col bg-white">
      {/* 대화 머리글 */}
      <div className="shrink-0 border-b border-gray-100">
        <div className={`${COLUMN} flex h-14 items-center gap-3`}>
          <AssistantAvatar size="sm" />
          <div className="flex min-w-0 flex-1 items-baseline gap-2">
            <h1 className="text-base font-semibold text-gray-900">상상챗</h1>
            <p className="truncate text-sm text-gray-500">
              학술정보관 안내 도우미 {ASSISTANT_NAME}
            </p>
          </div>
          <Button
            variant="ghost"
            size="sm"
            leftIcon={<SquarePen aria-hidden="true" />}
            onClick={handleReset}
            disabled={!started && !recommendFlow}
            className="-mr-2"
          >
            새 대화
          </Button>
        </div>
      </div>

      {/* 대화 영역 (키보드로도 스크롤할 수 있게 포커스 가능) */}
      <div
        ref={scrollRef}
        tabIndex={0}
        role="region"
        aria-label="대화 내용"
        className="min-h-0 flex-1 overflow-y-auto overscroll-contain focus-visible:outline-offset-[-2px]"
        {...scrollProps}
      >
        <div className={`${COLUMN} flex min-h-full flex-col gap-6 py-8`}>
          {!started && !recommendFlow && (
            <ChatIntro>
              <IntroSuggestions
                onRecommend={openRecommend}
                onSuggest={handleSuggest}
                disabled={isStreaming}
              />
            </ChatIntro>
          )}
          {started && (
            <MessageList
              messages={visibleMessages}
              onRetry={(id) => void retry(id)}
              isStreaming={isStreaming}
              onOpenBook={setOpenBook}
            />
          )}
          {recommendFlow && (
            <RecommendFlow
              onSubmit={handleRecommendSubmit}
              onCancel={closeRecommend}
              submitDisabled={isStreaming}
            />
          )}
        </div>
      </div>

      {/* 입력 영역 */}
      <div className="relative shrink-0 border-t border-gray-100 bg-white">
        {showPill && (
          <div className="pointer-events-none absolute inset-x-0 bottom-full flex justify-center pb-3">
            <button
              type="button"
              onClick={() => jumpToBottom(true)}
              className="pointer-events-auto inline-flex h-9 animate-fade-in items-center gap-1.5 rounded-full bg-primary-800 pr-4 pl-3 text-sm font-semibold text-white shadow-lg hover:bg-primary-900"
            >
              <ArrowDown aria-hidden="true" className="size-4" />새 메시지
            </button>
          </div>
        )}
        <div
          className={`${COLUMN} flex flex-col gap-3 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))]`}
        >
          {showCompactSuggestions && (
            <CompactSuggestions
              onRecommend={openRecommend}
              onSuggest={handleSuggest}
              disabled={isStreaming}
            />
          )}
          <Composer onSend={ask} onStop={stop} isStreaming={isStreaming} inputRef={inputRef} />
        </div>
      </div>

      <BookDetailSheet book={openBook} searchLink onClose={() => setOpenBook(null)} />
    </div>
  );
};

export default Chat;

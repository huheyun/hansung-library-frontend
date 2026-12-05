import { useCallback, useEffect, useRef, useState } from 'react';
import type { ChatHistoryItem } from '@/shared/api/types';
import { useToast } from '@/shared/ui/toast';
import { streamChat, isAbortError } from '../api/streamChat';
import { formatTime, GREETING_MESSAGE, MAX_HISTORY_MESSAGES } from '../constants';
import type { ChatMessage } from '../types';

export const GREETING_ID = 'greeting';
const ERROR_TEXT = '오류가 발생했습니다. 다시 시도해 주세요.';

let idSeq = 0;
const nextId = (prefix: string) => `${prefix}-${Date.now().toString(36)}-${++idSeq}`;

function createGreeting(): ChatMessage {
  return {
    id: GREETING_ID,
    role: 'assistant',
    status: 'done',
    content: GREETING_MESSAGE,
    timestamp: formatTime(),
  };
}

/** 서버로 보낼 대화 기록: 실제 주고받은 질문/답변만 (인사말 · 안내 · 오류 제외) */
function buildHistory(messages: ChatMessage[]): ChatHistoryItem[] {
  return messages
    .filter(
      (m) =>
        m.id !== GREETING_ID &&
        m.content.trim() !== '' &&
        (m.role === 'user' || m.status === 'done' || m.status === 'aborted'),
    )
    .slice(-MAX_HISTORY_MESSAGES)
    .map((m) => ({ role: m.role, content: m.content }));
}

export interface UseChatResult {
  messages: ChatMessage[];
  /** 응답 수신 중 여부 */
  isStreaming: boolean;
  /** 질문 전송 (사용자 메시지 추가 + 스트리밍 응답) */
  send: (question: string) => Promise<void>;
  /** 오류/중단된 답변을 같은 자리에서 다시 요청 */
  retry: (messageId: string) => Promise<void>;
  /** 진행 중인 응답 중지 */
  stop: () => void;
  /** 서버 호출 없이 안내(검증 오류 등) 메시지 추가 */
  addNotice: (content: string) => void;
  /** 진행 중인 응답을 끊고 대화를 처음 상태로 되돌린다 */
  reset: () => void;
}

/**
 * 상상 Chat 대화 상태 + 스트리밍 응답 훅
 * - 토큰이 도착할 때마다 assistant 메시지 내용을 이어 붙인다.
 * - stop() 또는 컴포넌트 언마운트(페이지 이탈) 시 AbortController 로 요청을 끊는다.
 * - 실패 시 토스트 + 메시지 안의 "다시 시도" 버튼.
 */
export function useChat(): UseChatResult {
  const toast = useToast();
  const [messages, setMessages] = useState<ChatMessage[]>(() => [createGreeting()]);
  const [isStreaming, setIsStreaming] = useState(false);

  const messagesRef = useRef(messages);
  const controllerRef = useRef<AbortController | null>(null);

  useEffect(() => {
    messagesRef.current = messages;
  }, [messages]);

  // 페이지 이탈 시 진행 중인 스트림 중단
  useEffect(
    () => () => {
      controllerRef.current?.abort();
      controllerRef.current = null;
    },
    [],
  );

  const patch = useCallback((id: string, update: (m: ChatMessage) => ChatMessage) => {
    setMessages((prev) => prev.map((m) => (m.id === id ? update(m) : m)));
  }, []);

  /** assistantId 메시지에 question 에 대한 응답을 스트리밍한다 */
  const run = useCallback(
    async (question: string, assistantId: string, history: ChatHistoryItem[]) => {
      controllerRef.current?.abort();
      const controller = new AbortController();
      controllerRef.current = controller;
      setIsStreaming(true);

      try {
        for await (const ev of streamChat(
          { message: question, history },
          { signal: controller.signal },
        )) {
          if (ev.type === 'token') {
            patch(assistantId, (m) => ({ ...m, content: m.content + ev.delta }));
          } else {
            patch(assistantId, (m) => ({
              ...m,
              status: 'done',
              sources: ev.sources,
              books: ev.books,
              usage: ev.usage,
              timestamp: formatTime(),
            }));
          }
        }
      } catch (error) {
        if (isAbortError(error)) {
          patch(assistantId, (m) => ({ ...m, status: 'aborted', retryPayload: question }));
        } else {
          console.error('채팅 전송 실패:', error);
          const reason = error instanceof Error && error.message ? ` (${error.message})` : '';
          toast.error(`챗봇 응답을 받지 못했습니다.${reason}`);
          patch(assistantId, (m) => ({
            ...m,
            status: 'error',
            content: ERROR_TEXT,
            sources: undefined,
            books: undefined,
            retryPayload: question,
          }));
        }
      } finally {
        if (controllerRef.current === controller) {
          controllerRef.current = null;
          setIsStreaming(false);
        }
      }
    },
    [patch, toast],
  );

  const send = useCallback(
    async (question: string) => {
      const q = question.trim();
      if (!q) return;
      const history = buildHistory(messagesRef.current);
      const assistantId = nextId('assistant');
      const now = formatTime();
      setMessages((prev) => [
        ...prev,
        { id: nextId('user'), role: 'user', status: 'done', content: q, timestamp: now },
        { id: assistantId, role: 'assistant', status: 'streaming', content: '', timestamp: now },
      ]);
      await run(q, assistantId, history);
    },
    [run],
  );

  const retry = useCallback(
    async (messageId: string) => {
      const current = messagesRef.current;
      const index = current.findIndex((m) => m.id === messageId);
      const target = current[index];
      if (!target?.retryPayload) return;

      // 재시도 대상 질문(바로 앞 사용자 메시지)은 history 에서 제외
      const before = current.slice(0, index);
      const last = before[before.length - 1];
      const history = buildHistory(
        last?.role === 'user' && last.content === target.retryPayload
          ? before.slice(0, -1)
          : before,
      );

      // 같은 자리의 버블을 타이핑 상태로 되돌린 뒤 재요청
      patch(messageId, (m) => ({
        ...m,
        status: 'streaming',
        content: '',
        sources: undefined,
        books: undefined,
        usage: undefined,
        retryPayload: undefined,
        timestamp: formatTime(),
      }));
      await run(target.retryPayload, messageId, history);
    },
    [patch, run],
  );

  const stop = useCallback(() => {
    controllerRef.current?.abort();
  }, []);

  const addNotice = useCallback((content: string) => {
    setMessages((prev) => [
      ...prev,
      {
        id: nextId('notice'),
        role: 'assistant',
        status: 'notice',
        content,
        timestamp: formatTime(),
      },
    ]);
  }, []);

  const reset = useCallback(() => {
    controllerRef.current?.abort();
    controllerRef.current = null;
    setIsStreaming(false);
    setMessages([createGreeting()]);
  }, []);

  return { messages, isStreaming, send, retry, stop, addNotice, reset };
}

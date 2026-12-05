import type { ChatBookRef, ChatSource, ChatUsage } from '@/shared/api/types';

/** 채팅 메시지 상태 */
export type ChatMessageStatus =
  /** 응답 수신 중 (내용이 비어 있으면 타이핑 버블 표시) */
  | 'streaming'
  /** 완료 */
  | 'done'
  /** 사용자가 중지했거나 페이지를 떠나 중단됨 */
  | 'aborted'
  /** 요청 실패 (retryPayload 가 있으면 다시 시도 가능) */
  | 'error'
  /** 입력값 검증 등 로컬 안내 (서버 호출 없음, 오류 스타일로 표시) */
  | 'notice';

/** 채팅 메시지 */
export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  status: ChatMessageStatus;
  content: string;
  /** 표시용 시각 (HH:MM) */
  timestamp: string;
  /** 답변 근거 (assistant, 완료 시) */
  sources?: ChatSource[];
  /** 답변 속 추천 도서 (있으면 표지 카드로 표시) */
  books?: ChatBookRef[];
  usage?: ChatUsage;
  /** 오류/중단 시 다시 보낼 원본 질문 */
  retryPayload?: string;
}

/** streamChat 이 내보내는 이벤트 */
export type ChatStreamEvent =
  | { type: 'token'; delta: string }
  | {
      type: 'done';
      sources: ChatSource[];
      books?: ChatBookRef[];
      usage?: ChatUsage;
      requestId?: string;
    };

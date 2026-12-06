/**
 * 챗봇 목 핸들러 (POST /api/chat)
 * - fixtures/chatScenarios.ts 의 데모 지식베이스로 답변을 고르고
 * - text/event-stream(SSE) 으로 token 이벤트를 조금씩 흘려보낸 뒤 done(sources, books?, usage) 으로 끝낸다.
 *   books 는 데모 확장 필드(추천·위치 안내 도서 카드)로, 원본 백엔드 형식에 더해지기만 한다.
 * 스트림 형식은 src/features/chat/api/streamChat.ts 주석 참고.
 */
import { http, HttpResponse } from 'msw';
import type { ApiErrorResponse, ChatRequest, ChatUsage } from '@/shared/api/types';
import { formatSseEvent } from '@/shared/lib/sseParser';
import { createId, db } from '../db';
import { estimateTokens, resolveChatScenario, tokenizeAnswer } from '../fixtures/chatScenarios';
import { API } from './utils';

const isTest = import.meta.env.MODE === 'test';

/** 첫 토큰까지의 "생각하는" 시간 / 토큰 간격 (테스트에서는 지연 없음) */
const FIRST_TOKEN_DELAY_MS = isTest ? 0 : 450;
const TOKEN_DELAY_MS = isTest ? 0 : 28;

const encoder = new TextEncoder();

const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

/** SSE 문자열 목록을 지연을 두고 하나씩 내보내는 스트림. 요청이 중단되면 멈춘다 */
export function createSseStream(
  chunks: string[],
  {
    signal,
    firstDelay = 0,
    interval = 0,
  }: { signal?: AbortSignal; firstDelay?: number; interval?: number } = {},
): ReadableStream<Uint8Array> {
  let index = 0;
  return new ReadableStream<Uint8Array>({
    async pull(controller) {
      const wait = index === 0 ? firstDelay : interval;
      // 약간의 흔들림을 줘 실제 모델처럼 보이게
      if (wait > 0) await sleep(wait + Math.random() * wait * 0.6);
      if (signal?.aborted || index >= chunks.length) {
        controller.close();
        return;
      }
      controller.enqueue(encoder.encode(chunks[index++]));
    },
  });
}

type ChatRequestBody = Partial<ChatRequest> & { query?: string };

export const chatHandlers = [
  http.post<never, ChatRequestBody | null>(`${API}/chat`, async ({ request }) => {
    const requestId = createId();
    const body = (await request.json().catch(() => null)) as ChatRequestBody | null;
    // 원본 백엔드와 동일하게 message 또는 query 를 받는다
    const question = (body?.message ?? body?.query ?? '').trim();
    if (!question) {
      return HttpResponse.json<ApiErrorResponse>(
        { error: 'message (or query) is required', requestId },
        { status: 400 },
      );
    }

    const { answer, sources, books } = resolveChatScenario(question, db.getBooks());
    const historyText = (body?.history ?? []).map((h) => h.content).join('\n');
    const promptTokens = estimateTokens(question + historyText);
    const completionTokens = estimateTokens(answer);
    const usage: ChatUsage = {
      prompt_tokens: promptTokens,
      completion_tokens: completionTokens,
      total_tokens: promptTokens + completionTokens,
    };

    const chunks = [
      ...tokenizeAnswer(answer).map((delta) => formatSseEvent('token', { delta })),
      formatSseEvent('done', { sources, ...(books ? { books } : {}), usage, requestId }),
    ];

    return new HttpResponse(
      createSseStream(chunks, {
        signal: request.signal,
        firstDelay: FIRST_TOKEN_DELAY_MS,
        interval: TOKEN_DELAY_MS,
      }),
      {
        headers: {
          'Content-Type': 'text/event-stream; charset=utf-8',
          'Cache-Control': 'no-cache',
        },
      },
    );
  }),
];

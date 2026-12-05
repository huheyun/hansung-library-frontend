/**
 * TODO(chat): 챗봇 목 핸들러 — 최소 동작 STUB
 * 이 파일은 챗봇 리팩터링(G6) 담당 작업에서 교체된다.
 *  - 시나리오 기반 응답 + ReadableStream 스트리밍 + 출처(sources) 제공 예정
 *  - 현재는 고정 안내 문구를 JSON 한 번에 반환한다.
 */
import { http, HttpResponse } from 'msw';
import type { ApiErrorResponse, ChatRequest, ChatResponse } from '@/shared/api/types';
import { createId } from '../db';
import { API, networkDelay } from './utils';

export const chatHandlers = [
  http.post<never, Partial<ChatRequest> | null, ChatResponse | ApiErrorResponse>(
    `${API}/chat`,
    async ({ request }) => {
      await networkDelay(600);
      const requestId = createId();
      const body = await request.json();
      const question = (body?.message ?? '').trim();
      if (!question) {
        return HttpResponse.json<ApiErrorResponse>(
          { error: 'message (or query) is required', requestId },
          { status: 400 },
        );
      }
      return HttpResponse.json<ChatResponse>({
        answer: `데모 모드에서는 챗봇 응답이 준비 중입니다. (질문: "${question}")`,
        sources: [],
        requestId,
      });
    },
  ),
];

import { describe, expect, it } from 'vitest';
import { http, HttpResponse } from 'msw';
import { server } from '@/mocks/node';
import { createSseStream } from '@/mocks/handlers/chat';
import type { ChatRequest } from '@/shared/api/types';
import type { ChatStreamEvent } from '../types';
import { ChatStreamError, streamChat } from './streamChat';
import { formatSseEvent } from '@/shared/lib/sseParser';

async function collect(iter: AsyncIterable<ChatStreamEvent>) {
  const events: ChatStreamEvent[] = [];
  for await (const ev of iter) events.push(ev);
  return events;
}

const sseResponse = (chunks: string[]) =>
  new HttpResponse(createSseStream(chunks), {
    headers: { 'Content-Type': 'text/event-stream' },
  });

describe('streamChat', () => {
  it('목 서버의 SSE 를 token 들과 done(sources, usage) 로 변환한다', async () => {
    const events = await collect(streamChat({ message: '운영시간 알려줘' }));
    const tokens = events.filter((e) => e.type === 'token');
    const done = events[events.length - 1];

    expect(tokens.length).toBeGreaterThan(5);
    expect(tokens.map((t) => t.delta).join('')).toContain('운영시간');
    expect(done.type).toBe('done');
    if (done.type === 'done') {
      expect(done.sources.length).toBeGreaterThan(0);
      expect(done.usage?.total_tokens).toBeGreaterThan(0);
      expect(done.requestId).toBeTruthy();
    }
  });

  it('요청 본문은 원본 백엔드 형태 {message, history} 를 따른다', async () => {
    let received: ChatRequest | null = null;
    server.use(
      http.post('*/api/chat', async ({ request }) => {
        received = (await request.json()) as ChatRequest;
        return sseResponse([formatSseEvent('done', { sources: [] })]);
      }),
    );
    await collect(
      streamChat({ message: '질문', history: [{ role: 'user', content: '이전 질문' }] }),
    );
    expect(received).toEqual({
      message: '질문',
      history: [{ role: 'user', content: '이전 질문' }],
    });
  });

  it('비스트리밍 JSON 응답(원본 Flask 백엔드)도 token + done 으로 처리한다', async () => {
    server.use(
      http.post('*/api/chat', () =>
        HttpResponse.json({
          answer: '한 번에 온 답변',
          sources: [{ title: '문서' }],
          requestId: 'r1',
        }),
      ),
    );
    const events = await collect(streamChat({ message: '질문' }));
    expect(events).toEqual([
      { type: 'token', delta: '한 번에 온 답변' },
      { type: 'done', sources: [{ title: '문서' }], usage: undefined, requestId: 'r1' },
    ]);
  });

  it('HTTP 오류는 서버 error 메시지를 담은 ChatStreamError 로 던진다', async () => {
    server.use(
      http.post('*/api/chat', () =>
        HttpResponse.json({ error: 'RAG 실패', requestId: 'r2' }, { status: 500 }),
      ),
    );
    const err = await collect(streamChat({ message: '질문' })).catch((e: unknown) => e);
    expect(err).toBeInstanceOf(ChatStreamError);
    expect(err).toMatchObject({ message: 'RAG 실패', status: 500, requestId: 'r2' });
  });

  it('스트림 중간의 error 이벤트는 ChatStreamError 로 던진다', async () => {
    server.use(
      http.post('*/api/chat', () =>
        sseResponse([
          formatSseEvent('token', { delta: '부분' }),
          formatSseEvent('error', { error: '모델 오류' }),
        ]),
      ),
    );
    const seen: ChatStreamEvent[] = [];
    const err = await (async () => {
      for await (const ev of streamChat({ message: '질문' })) seen.push(ev);
    })().catch((e: unknown) => e);
    expect(seen).toEqual([{ type: 'token', delta: '부분' }]);
    expect(err).toBeInstanceOf(ChatStreamError);
    expect((err as Error).message).toBe('모델 오류');
  });

  it('done 없이 끝나거나 [DONE] 을 받으면 출처 없이 완료한다', async () => {
    server.use(
      http.post('*/api/chat', () =>
        sseResponse(['data: {"delta":"a"}\n\n', 'data: [DONE]\n\n', 'data: {"delta":"무시"}\n\n']),
      ),
    );
    expect(await collect(streamChat({ message: '질문' }))).toEqual([
      { type: 'token', delta: 'a' },
      { type: 'done', sources: [] },
    ]);
  });

  it('이미 중단된 signal 이면 요청하지 않고 AbortError 를 던진다', async () => {
    const controller = new AbortController();
    controller.abort();
    const err = await collect(streamChat({ message: '질문' }, { signal: controller.signal })).catch(
      (e: unknown) => e,
    );
    expect((err as Error).name).toBe('AbortError');
  });
});

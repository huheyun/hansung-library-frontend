import type { ReactNode } from 'react';
import { describe, expect, it } from 'vitest';
import { act, renderHook, screen, waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { server } from '@/mocks/node';
import type { ChatRequest } from '@/shared/api/types';
import { ToastProvider } from '@/shared/ui/toast';
import { formatSseEvent } from '@/shared/lib/sseParser';
import { useChat } from './useChat';

const wrapper = ({ children }: { children: ReactNode }) => (
  <ToastProvider>{children}</ToastProvider>
);

const encoder = new TextEncoder();

/** 테스트가 직접 이벤트를 흘려보내는 SSE 응답을 /api/chat 에 연결한다 */
function useControlledChatStream() {
  let controller!: ReadableStreamDefaultController<Uint8Array>;
  const requests: ChatRequest[] = [];
  const stream = new ReadableStream<Uint8Array>({
    start(c) {
      controller = c;
    },
  });
  server.use(
    http.post('*/api/chat', async ({ request }) => {
      requests.push((await request.json()) as ChatRequest);
      return new HttpResponse(stream, { headers: { 'Content-Type': 'text/event-stream' } });
    }),
  );
  return {
    requests,
    emit: (event: string, data: unknown) =>
      controller.enqueue(encoder.encode(formatSseEvent(event, data))),
    close: () => controller.close(),
  };
}

const lastMessage = (result: { current: ReturnType<typeof useChat> }) =>
  result.current.messages[result.current.messages.length - 1];

describe('useChat', () => {
  it('인사말 한 개로 시작한다', () => {
    const { result } = renderHook(() => useChat(), { wrapper });
    expect(result.current.messages).toHaveLength(1);
    expect(result.current.messages[0]).toMatchObject({ role: 'assistant', status: 'done' });
    expect(result.current.isStreaming).toBe(false);
  });

  it('토큰이 도착할 때마다 답변을 이어 붙이고, done 에서 출처를 붙인다', async () => {
    const chat = useControlledChatStream();
    const { result } = renderHook(() => useChat(), { wrapper });

    let sending!: Promise<void>;
    act(() => {
      sending = result.current.send('  운영시간?  ');
    });

    // 사용자 메시지 + 비어 있는 스트리밍 버블 (타이핑 표시)
    expect(result.current.isStreaming).toBe(true);
    expect(result.current.messages.at(-2)).toMatchObject({ role: 'user', content: '운영시간?' });
    expect(lastMessage(result)).toMatchObject({ status: 'streaming', content: '' });

    chat.emit('token', { delta: '평일 ' });
    await waitFor(() => expect(lastMessage(result).content).toBe('평일 '));

    chat.emit('token', { delta: '09:00' });
    await waitFor(() => expect(lastMessage(result).content).toBe('평일 09:00'));
    expect(lastMessage(result).status).toBe('streaming');

    const sources = [{ title: '이용안내', url: 'https://example.com', snippet: '발췌' }];
    chat.emit('done', { sources, usage: { total_tokens: 3 } });
    chat.close();
    await act(() => sending);

    expect(lastMessage(result)).toMatchObject({
      status: 'done',
      content: '평일 09:00',
      sources,
      usage: { total_tokens: 3 },
    });
    expect(result.current.isStreaming).toBe(false);
    expect(chat.requests[0]).toEqual({ message: '운영시간?', history: [] });
  });

  it('목 서버 시나리오로 끝까지 스트리밍하고 다음 요청에 history 를 보낸다', async () => {
    const { result } = renderHook(() => useChat(), { wrapper });

    await act(() => result.current.send('대출 권수 알려줘'));
    const answer = lastMessage(result);
    expect(answer.status).toBe('done');
    expect(answer.content).toContain('학부생: 10권 / 14일');
    expect(answer.sources?.[0].title).toContain('대출 규정');

    let body: ChatRequest | null = null;
    server.use(
      http.post('*/api/chat', async ({ request }) => {
        body = (await request.json()) as ChatRequest;
        return HttpResponse.json({ answer: 'ok', sources: [], requestId: 'x' });
      }),
    );
    await act(() => result.current.send('연장은?'));
    expect(body).toEqual({
      message: '연장은?',
      history: [
        { role: 'user', content: '대출 권수 알려줘' },
        { role: 'assistant', content: answer.content },
      ],
    });
  });

  it('stop() 으로 진행 중인 스트림을 중단하고, 받은 부분까지만 남긴다', async () => {
    const chat = useControlledChatStream();
    const { result } = renderHook(() => useChat(), { wrapper });

    let sending!: Promise<void>;
    act(() => {
      sending = result.current.send('질문');
    });
    chat.emit('token', { delta: '부분 답변' });
    await waitFor(() => expect(lastMessage(result).content).toBe('부분 답변'));

    act(() => result.current.stop());
    await act(() => sending);

    expect(lastMessage(result)).toMatchObject({
      status: 'aborted',
      content: '부분 답변',
      retryPayload: '질문',
    });
    expect(result.current.isStreaming).toBe(false);

    // 중단 후 늦게 도착한 토큰은 반영되지 않는다
    chat.emit('token', { delta: ' 늦은 토큰' });
    await new Promise((r) => setTimeout(r, 10));
    expect(lastMessage(result).content).toBe('부분 답변');
    // 중단은 오류가 아니므로 토스트 없음
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('언마운트(페이지 이탈) 시 요청을 중단한다', async () => {
    let signal: AbortSignal | undefined;
    server.use(
      http.post('*/api/chat', ({ request }) => {
        signal = request.signal;
        return new HttpResponse(new ReadableStream(), {
          headers: { 'Content-Type': 'text/event-stream' },
        });
      }),
    );
    const { result, unmount } = renderHook(() => useChat(), { wrapper });
    let sending!: Promise<void>;
    act(() => {
      sending = result.current.send('질문');
    });
    await waitFor(() => expect(signal).toBeDefined());

    unmount();
    // 중단되면 send 의 Promise 가 (오류 없이) 끝난다
    await expect(sending).resolves.toBeUndefined();
  });

  it('실패하면 토스트를 띄우고, 오류 버블에서 다시 시도할 수 있다', async () => {
    server.use(
      http.post('*/api/chat', () => HttpResponse.json({ error: '서버 오류' }, { status: 500 }), {
        once: true,
      }),
    );
    const { result } = renderHook(() => useChat(), { wrapper });

    await act(() => result.current.send('운영시간'));
    const failed = lastMessage(result);
    expect(failed).toMatchObject({ status: 'error', retryPayload: '운영시간' });
    expect(await screen.findByRole('alert')).toHaveTextContent('챗봇 응답을 받지 못했습니다.');

    // 다시 시도: 같은 버블 자리에서 기본 목 핸들러로 성공
    await act(() => result.current.retry(failed.id));
    expect(result.current.messages).toHaveLength(3);
    expect(lastMessage(result)).toMatchObject({ id: failed.id, status: 'done' });
    expect(lastMessage(result).content).toContain('운영시간');
  });

  it('addNotice 는 서버 호출 없이 안내 메시지를 추가한다', () => {
    const { result } = renderHook(() => useChat(), { wrapper });
    act(() => result.current.addNotice('모든 항목을 선택해 주세요.'));
    expect(lastMessage(result)).toMatchObject({
      status: 'notice',
      content: '모든 항목을 선택해 주세요.',
    });
  });
});

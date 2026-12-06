/**
 * 챗봇 스트리밍 API 클라이언트 (POST /api/chat)
 *
 * axios 는 브라우저에서 응답 본문을 스트림으로 읽을 수 없으므로 fetch + ReadableStream reader 를 쓴다.
 *
 * ── 요청 ──────────────────────────────────────────────
 *   POST /api/chat
 *   Content-Type: application/json
 *   Accept: text/event-stream, application/json
 *   { "message": "질문", "history": [{ "role": "user" | "assistant", "content": "..." }] }
 *   → 원본 Flask 백엔드(docs/reference/backend-app.py)의 요청 형태와 동일하다.
 *
 * ── 응답 A: 스트리밍 (Content-Type: text/event-stream) ──
 *   event: token
 *   data: {"delta":"안녕"}
 *
 *   event: token
 *   data: {"delta":"하세요"}
 *
 *   event: done
 *   data: {"sources":[{"title":"...","url":"...","snippet":"..."}],"usage":{"prompt_tokens":12,"completion_tokens":40,"total_tokens":52},"requestId":"..."}
 *   (선택) "books":[{"barcode","title","author","location",...}] — 답변 속 추천 도서(데모 확장). 없으면 무시한다.
 *
 *   (실패 시) event: error
 *             data: {"error":"메시지","requestId":"..."}
 *
 *   - 이벤트 이름이 없는 data 에 {"delta": "..."} 가 있으면 token 으로, "[DONE]" 은 종료로 취급한다.
 *   - done 없이 스트림이 끝나면 출처 없이 완료로 처리한다.
 *
 * ── 응답 B: 비스트리밍 (Content-Type: application/json) ──
 *   원본 백엔드 응답 {"answer","sources","usage","requestId"} 를 그대로 받아
 *   token 1개 + done 으로 변환한다. 즉, 현재 Flask 서버에도 바로 붙일 수 있다.
 */
import { API_BASE_URL } from '@/shared/api/client';
import type {
  ChatBookRef,
  ChatHistoryItem,
  ChatResponse,
  ChatSource,
  ChatUsage,
} from '@/shared/api/types';
import type { ChatStreamEvent } from '../types';
import { createSseParser, type SseEvent } from '@/shared/lib/sseParser';

export interface StreamChatRequest {
  message: string;
  history?: ChatHistoryItem[];
}

export interface StreamChatOptions {
  signal?: AbortSignal;
}

/** 챗봇 요청 실패 (HTTP 오류 또는 스트림 error 이벤트) */
export class ChatStreamError extends Error {
  readonly status?: number;
  readonly requestId?: string;

  constructor(message: string, options: { status?: number; requestId?: string } = {}) {
    super(message);
    this.name = 'ChatStreamError';
    this.status = options.status;
    this.requestId = options.requestId;
  }
}

/** 중단(AbortController) 으로 끝난 경우인지 */
export function isAbortError(error: unknown): boolean {
  return error instanceof DOMException
    ? error.name === 'AbortError'
    : error instanceof Error && error.name === 'AbortError';
}

function createAbortError(): DOMException {
  return new DOMException('요청이 중단되었습니다.', 'AbortError');
}

function resolveChatUrl(): string {
  // axios baseURL 과 같은 방식으로 이어 붙인다 (VITE_API_BASE 의 경로 접두사 유지, 상대 경로 허용).
  // Node(테스트) fetch 는 상대 경로를 받지 않으므로 현재 위치 기준 절대 URL 로 만든다
  const joined = `${API_BASE_URL.replace(/\/$/, '')}/api/chat`;
  const origin = typeof window !== 'undefined' ? window.location.href : 'http://localhost/';
  return new URL(joined, origin).toString();
}

interface DonePayload {
  sources?: ChatSource[];
  books?: unknown;
  usage?: ChatUsage;
  requestId?: string;
}

/**
 * 서버가 준 books 중 필수 필드(barcode·title)가 있는 항목만 쓴다.
 * 화면이 문자열로 다루는 author·location 은 빠져 있으면 빈 문자열로 채운다
 * (상세 시트의 위치 판정 등이 undefined 에서 죽지 않게).
 */
export function normalizeBooks(value: unknown): ChatBookRef[] | undefined {
  if (!Array.isArray(value)) return undefined;
  const books = value
    .filter(
      (b): b is Partial<ChatBookRef> & Pick<ChatBookRef, 'barcode' | 'title'> =>
        typeof b === 'object' &&
        b !== null &&
        typeof (b as ChatBookRef).barcode === 'string' &&
        typeof (b as ChatBookRef).title === 'string',
    )
    .map((b): ChatBookRef => ({
      ...b,
      author: typeof b.author === 'string' ? b.author : '',
      location: typeof b.location === 'string' ? b.location : '',
    }));
  return books.length > 0 ? books : undefined;
}

function safeJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
}

/** SSE 이벤트 → ChatStreamEvent. 'end' 는 종료 신호, null 은 무시 */
function toStreamEvent(sse: SseEvent): ChatStreamEvent | 'end' | null {
  if (sse.data === '[DONE]') return 'end';
  const json = safeJson(sse.data) as Record<string, unknown> | undefined;

  switch (sse.event) {
    case 'token':
    case 'message': {
      const delta = json && typeof json.delta === 'string' ? json.delta : undefined;
      if (delta !== undefined) return { type: 'token', delta };
      // 이름 있는 token 이벤트에 JSON 이 아닌 평문이 오면 그대로 사용
      return sse.event === 'token' && json === undefined
        ? { type: 'token', delta: sse.data }
        : null;
    }
    case 'done': {
      const payload = (json ?? {}) as DonePayload;
      return {
        type: 'done',
        sources: Array.isArray(payload.sources) ? payload.sources : [],
        books: normalizeBooks(payload.books),
        usage: payload.usage,
        requestId: payload.requestId,
      };
    }
    case 'error': {
      const message =
        json && typeof json.error === 'string' ? json.error : sse.data || '알 수 없는 오류';
      const requestId = json && typeof json.requestId === 'string' ? json.requestId : undefined;
      throw new ChatStreamError(message, { requestId });
    }
    default:
      return null;
  }
}

async function readErrorMessage(res: Response): Promise<{ message: string; requestId?: string }> {
  const text = await res.text().catch(() => '');
  const json = safeJson(text) as { error?: unknown; requestId?: unknown } | undefined;
  return {
    message: json && typeof json.error === 'string' ? json.error : `요청 실패 (HTTP ${res.status})`,
    requestId: json && typeof json.requestId === 'string' ? json.requestId : undefined,
  };
}

/**
 * 챗봇 응답을 이벤트 단위로 스트리밍한다.
 * signal 이 중단되면 AbortError(DOMException) 를 던진다.
 *
 * @example
 * for await (const ev of streamChat({ message, history }, { signal })) {
 *   if (ev.type === 'token') append(ev.delta);
 *   else setSources(ev.sources);
 * }
 */
export async function* streamChat(
  request: StreamChatRequest,
  { signal }: StreamChatOptions = {},
): AsyncGenerator<ChatStreamEvent, void, undefined> {
  if (signal?.aborted) throw createAbortError();

  const res = await fetch(resolveChatUrl(), {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'text/event-stream, application/json',
    },
    body: JSON.stringify({ message: request.message, history: request.history ?? [] }),
    signal,
  });

  if (!res.ok) {
    const { message, requestId } = await readErrorMessage(res);
    throw new ChatStreamError(message, { status: res.status, requestId });
  }

  const contentType = res.headers.get('Content-Type') ?? '';

  // 응답 B: 비스트리밍 JSON (원본 백엔드 호환)
  if (!contentType.includes('text/event-stream') || !res.body) {
    const data = (await res.json()) as Partial<ChatResponse>;
    if (signal?.aborted) throw createAbortError();
    if (data.answer) yield { type: 'token', delta: data.answer };
    yield {
      type: 'done',
      sources: Array.isArray(data.sources) ? data.sources : [],
      books: normalizeBooks(data.books),
      usage: data.usage,
      requestId: data.requestId,
    };
    return;
  }

  // 응답 A: SSE 스트림
  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  const parser = createSseParser();
  // 응답을 받은 뒤의 중단은 fetch 가 본문 읽기를 끊어 주지 않는 환경(MSW 등)이 있어 직접 cancel 한다
  const onAbort = () => {
    reader.cancel().catch(() => {});
  };
  signal?.addEventListener('abort', onAbort);

  try {
    for (;;) {
      const { value, done } = await reader.read();
      if (signal?.aborted) throw createAbortError();

      const events = done
        ? [...parser.push(decoder.decode()), ...parser.flush()]
        : parser.push(decoder.decode(value, { stream: true }));

      for (const sse of events) {
        const ev = toStreamEvent(sse);
        if (ev === 'end') {
          yield { type: 'done', sources: [] };
          return;
        }
        if (!ev) continue;
        yield ev;
        if (ev.type === 'done') return;
      }

      if (done) {
        // done 이벤트 없이 끝남 → 출처 없이 완료
        yield { type: 'done', sources: [] };
        return;
      }
    }
  } finally {
    signal?.removeEventListener('abort', onAbort);
    reader.cancel().catch(() => {});
  }
}

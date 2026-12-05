/**
 * 최소 SSE(text/event-stream) 파서
 * - 네트워크 청크 경계가 어디서 끊기든(이벤트 중간, 줄 중간, \r\n 사이) 이어 붙여 처리한다.
 * - 지원 필드: event, data(여러 줄이면 '\n' 으로 연결), id. ':' 로 시작하는 줄은 주석으로 무시.
 * - retry 필드와 재연결은 다루지 않는다 (POST 응답 스트림이므로 재연결 대상이 아님).
 * 명세: https://html.spec.whatwg.org/multipage/server-sent-events.html#event-stream-interpretation
 */

export interface SseEvent {
  /** event 필드 (없으면 'message') */
  event: string;
  /** data 필드 */
  data: string;
  id?: string;
}

export interface SseParser {
  /** 디코딩된 텍스트 청크를 넣고, 완성된 이벤트들을 받는다 */
  push(chunk: string): SseEvent[];
  /** 스트림 종료 시 호출: 빈 줄 없이 끝난 마지막 이벤트까지 내보낸다 */
  flush(): SseEvent[];
}

export function createSseParser(): SseParser {
  let buffer = '';
  let eventName = '';
  let dataLines: string[] = [];
  let lastId: string | undefined;

  const dispatch = (out: SseEvent[]) => {
    if (dataLines.length > 0) {
      out.push({ event: eventName || 'message', data: dataLines.join('\n'), id: lastId });
    }
    eventName = '';
    dataLines = [];
  };

  const processLine = (line: string, out: SseEvent[]) => {
    if (line === '') {
      dispatch(out);
      return;
    }
    if (line.startsWith(':')) return; // 주석 (keep-alive 등)

    const colon = line.indexOf(':');
    const field = colon === -1 ? line : line.slice(0, colon);
    let value = colon === -1 ? '' : line.slice(colon + 1);
    if (value.startsWith(' ')) value = value.slice(1);

    switch (field) {
      case 'event':
        eventName = value;
        break;
      case 'data':
        dataLines.push(value);
        break;
      case 'id':
        lastId = value;
        break;
      default:
        break; // 알 수 없는 필드는 무시
    }
  };

  return {
    push(chunk) {
      buffer += chunk;
      const out: SseEvent[] = [];
      // 줄 단위로 소비. 버퍼 끝의 '\r' 은 다음 청크의 '\n' 과 짝일 수 있으므로 남겨 둔다
      for (;;) {
        const match = /\r\n|\r|\n/.exec(buffer);
        if (!match) break;
        if (match[0] === '\r' && match.index === buffer.length - 1) break;
        processLine(buffer.slice(0, match.index), out);
        buffer = buffer.slice(match.index + match[0].length);
      }
      return out;
    },
    flush() {
      const out: SseEvent[] = [];
      if (buffer.length > 0) {
        processLine(buffer.replace(/\r$/, ''), out);
        buffer = '';
      }
      dispatch(out);
      return out;
    },
  };
}

/** SSE 이벤트 한 개를 문자열로 직렬화 (목 서버 · 테스트용) */
export function formatSseEvent(event: string, data: unknown): string {
  const payload = typeof data === 'string' ? data : JSON.stringify(data);
  const lines = payload.split('\n').map((line) => `data: ${line}`);
  return `event: ${event}\n${lines.join('\n')}\n\n`;
}

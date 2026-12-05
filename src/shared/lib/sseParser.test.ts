import { describe, expect, it } from 'vitest';
import { createSseParser, formatSseEvent } from './sseParser';

describe('createSseParser', () => {
  it('완성된 이벤트를 event/data 로 파싱한다', () => {
    const parser = createSseParser();
    const events = parser.push('event: token\ndata: {"delta":"안녕"}\n\n');
    expect(events).toEqual([{ event: 'token', data: '{"delta":"안녕"}', id: undefined }]);
  });

  it('청크가 이벤트·줄 중간에서 끊겨도 이어 붙인다', () => {
    const parser = createSseParser();
    const full = formatSseEvent('token', { delta: '가' }) + formatSseEvent('done', { sources: [] });
    const out = [];
    // 한 글자씩 흘려보내기
    for (const ch of full) out.push(...parser.push(ch));
    expect(out.map((e) => e.event)).toEqual(['token', 'done']);
    expect(JSON.parse(out[0].data)).toEqual({ delta: '가' });
  });

  it('CRLF 줄바꿈(\\r\\n 이 청크 경계에서 나뉘는 경우 포함)을 처리한다', () => {
    const parser = createSseParser();
    const a = parser.push('event: token\r');
    const b = parser.push('\ndata: x\r\n\r');
    const c = parser.push('\n');
    expect([...a, ...b, ...c]).toEqual([{ event: 'token', data: 'x', id: undefined }]);
  });

  it('여러 줄 data 는 \\n 으로 합치고, 주석과 알 수 없는 필드는 무시한다', () => {
    const parser = createSseParser();
    const events = parser.push(': keep-alive\nretry: 1000\nid: 7\ndata: 첫 줄\ndata: 둘째 줄\n\n');
    expect(events).toEqual([{ event: 'message', data: '첫 줄\n둘째 줄', id: '7' }]);
  });

  it('data 없는 이벤트 블록은 내보내지 않는다', () => {
    const parser = createSseParser();
    expect(parser.push('event: ping\n\n')).toEqual([]);
  });

  it('flush 는 빈 줄 없이 끝난 마지막 이벤트를 내보낸다', () => {
    const parser = createSseParser();
    expect(parser.push('event: done\ndata: {}')).toEqual([]);
    expect(parser.flush()).toEqual([{ event: 'done', data: '{}', id: undefined }]);
  });

  it('formatSseEvent 는 여러 줄 문자열을 data 줄 여러 개로 나눈다', () => {
    expect(formatSseEvent('token', 'a\nb')).toBe('event: token\ndata: a\ndata: b\n\n');
    const parser = createSseParser();
    expect(parser.push(formatSseEvent('token', 'a\nb'))[0].data).toBe('a\nb');
  });
});

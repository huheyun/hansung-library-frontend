import { describe, expect, it } from 'vitest';
import { db } from '../db';
import { DEMO_NOTICE, resolveChatScenario, tokenizeAnswer } from './chatScenarios';
import { SUGGESTION_PROMPTS } from '@/features/chat/constants';

const books = () => db.getBooks();

describe('resolveChatScenario', () => {
  it.each([
    ['hours', 'hours'],
    ['return', 'return'],
    ['extend', 'extend'],
    ['precautions', 'precautions'],
    ['graduate', 'graduate'],
    ['member', 'member'],
    ['disability', 'disability'],
  ] as const)('추천 질문 버튼(%s)은 %s 시나리오로 답한다', (type, expected) => {
    expect(resolveChatScenario(SUGGESTION_PROMPTS[type], books()).scenarioId).toBe(expected);
  });

  it.each([
    ['대출 권수가 몇 권이야?', 'loan'],
    ['열람실 좌석 예약 어떻게 해?', 'seats'],
    ['도서관 몇 시에 마감해?', 'hours'],
    ['안녕', 'greeting'],
  ])('"%s" → %s', (question, expected) => {
    expect(resolveChatScenario(question, books()).scenarioId).toBe(expected);
  });

  it('안내 답변에는 데모 문구와 출처가 붙는다', () => {
    const res = resolveChatScenario('운영시간 알려줘', books());
    expect(res.answer).toContain(DEMO_NOTICE);
    expect(res.sources[0]).toMatchObject({ url: expect.stringContaining('hansung') });
  });

  it('도서 추천은 목 DB 도서로 답하고 도서 출처(바코드·위치)를 준다', () => {
    const q = '3학년 컴퓨터공학부 전공 학생이 문학 분야에서 1학기에 읽을만한 책을 추천해줘';
    const res = resolveChatScenario(q, books());
    const barcodes = new Set(books().map((b) => b.barcode));

    expect(res.scenarioId).toBe('recommend');
    expect(res.sources).toHaveLength(3);
    for (const s of res.sources) {
      expect(barcodes.has(s.barcode!)).toBe(true);
      expect(s.location).toMatch(/^1F-a-\d$/);
      expect(res.answer).toContain(`『${s.title}』`);
    }
    // 같은 조건이면 같은 추천
    expect(resolveChatScenario(q, books()).sources).toEqual(res.sources);
  });

  it('데모 장서에 없는 분야는 그 사실을 밝히고 대체 도서를 추천한다', () => {
    const res = resolveChatScenario('1학년 1학기 학생이 기술과학 분야에서 추천할 도서는?', books());
    expect(res.answer).toContain('기술과학 분야 도서는 아직 없어요');
    expect(res.sources.length).toBeGreaterThan(0);
  });

  it('도서 이름이 들어 있으면 위치를 알려 준다', () => {
    const res = resolveChatScenario('풍고집 어디 있어?', books());
    expect(res.scenarioId).toBe('lookup');
    expect(res.answer).toContain('『풍고집 1』');
    expect(res.answer).toContain('1F-a-1');
  });

  it('모르는 질문은 정중한 안내로 답한다', () => {
    const res = resolveChatScenario('오늘 점심 메뉴 뭐야?', books());
    expect(res.scenarioId).toBe('fallback');
    expect(res.answer).toContain('죄송해요');
    expect(res.sources).toEqual([]);
  });
});

describe('tokenizeAnswer', () => {
  it('조각을 이어 붙이면 원문과 같다', () => {
    const text = '  첫 줄입니다.\n\n- 둘째 줄  끝  ';
    const tokens = tokenizeAnswer(text);
    expect(tokens.join('')).toBe(text);
    expect(tokens.length).toBeGreaterThan(3);
  });
});

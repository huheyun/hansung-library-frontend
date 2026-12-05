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

  it('도서 추천은 일반 서가(확장 데이터)에서 고르고, 구조화된 도서 카드(books)를 함께 준다', () => {
    const q = '3학년 컴퓨터공학부 전공 학생이 문학 분야에서 1학기에 읽을만한 책을 추천해줘';
    const res = resolveChatScenario(q, books());
    const general = new Map(
      books()
        .filter((b) => !/^1F-a-/.test(b.location))
        .map((b) => [b.barcode, b]),
    );

    expect(res.scenarioId).toBe('recommend');
    expect(res.books).toHaveLength(3);
    for (const ref of res.books!) {
      const book = general.get(ref.barcode);
      expect(book).toBeDefined();
      // 문학 = KDC 8
      expect(ref.kdc?.charAt(0)).toBe('8');
      expect(ref.location).toBe(book!.location);
      expect(ref.reason).toBeTruthy();
      expect(res.answer).toContain(`『${ref.title}』`);
    }
    expect(res.sources.map((s) => s.barcode)).toEqual(res.books!.map((b) => b.barcode));
    // 같은 조건이면 같은 추천
    expect(resolveChatScenario(q, books()).books).toEqual(res.books);
    // 답변에 이모지 대신 마크다운 굵게를 쓴다
    expect(res.answer).not.toMatch(/📍|📚/u);
  });

  it('분야 도서가 모자라면 그 사실을 밝히고 인기 도서로 채운다', () => {
    const res = resolveChatScenario('1학년 1학기 학생이 종교 분야에서 추천할 도서는?', books());
    expect(res.answer).toContain('분야 도서가 많지 않아');
    expect(res.books).toHaveLength(3);
    expect(res.books!.some((b) => b.kdc?.startsWith('2'))).toBe(true);
  });

  it('일반 서가 도서도 이름으로 위치를 찾고 카드를 준다', () => {
    const res = resolveChatScenario('클린 코드 어디 있어?', books());
    expect(res.scenarioId).toBe('lookup');
    expect(res.books?.[0]).toMatchObject({
      title: '클린 코드',
      location: expect.stringMatching(/^2F-A-/),
    });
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

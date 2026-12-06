import { describe, expect, it } from 'vitest';
import {
  INITIAL_STICK_STATE,
  isNearBottom,
  shouldAutoScroll,
  showNewMessagePill,
  stickReducer,
  type StickAction,
  type StickState,
} from './stickToBottom';

const run = (actions: StickAction[], from: StickState = INITIAL_STICK_STATE) =>
  actions.reduce(stickReducer, from);

describe('isNearBottom', () => {
  it('여유 거리 안이면 맨 아래로 본다', () => {
    expect(isNearBottom({ scrollTop: 600, scrollHeight: 1000, clientHeight: 400 })).toBe(true);
    expect(isNearBottom({ scrollTop: 540, scrollHeight: 1000, clientHeight: 400 })).toBe(true);
    expect(isNearBottom({ scrollTop: 400, scrollHeight: 1000, clientHeight: 400 })).toBe(false);
  });
});

describe('stickReducer (새 메시지 버튼)', () => {
  it('처음에는 맨 아래를 따라가고 버튼이 없다', () => {
    const s = run([{ type: 'content' }, { type: 'content' }]);
    expect(shouldAutoScroll(s)).toBe(true);
    expect(showNewMessagePill(s)).toBe(false);
  });

  it('위로 스크롤하면 따라가기를 멈추고, 새 내용이 오면 버튼을 띄운다', () => {
    const scrolledUp = run([{ type: 'scroll', nearBottom: false }]);
    expect(shouldAutoScroll(scrolledUp)).toBe(false);
    expect(showNewMessagePill(scrolledUp)).toBe(false); // 아직 새 내용 없음

    const withNew = run([{ type: 'content' }], scrolledUp);
    expect(shouldAutoScroll(withNew)).toBe(false);
    expect(showNewMessagePill(withNew)).toBe(true);
  });

  it('직접 맨 아래까지 내리면 버튼이 사라지고 다시 따라간다', () => {
    const s = run([
      { type: 'scroll', nearBottom: false },
      { type: 'content' },
      { type: 'scroll', nearBottom: true },
    ]);
    expect(shouldAutoScroll(s)).toBe(true);
    expect(showNewMessagePill(s)).toBe(false);
  });

  it('버튼을 누르거나 질문을 보내면(jump) 다시 따라간다', () => {
    const s = run([{ type: 'scroll', nearBottom: false }, { type: 'content' }, { type: 'jump' }]);
    expect(s).toEqual({ stuck: true, hasUnread: false });
  });

  it('바뀐 것이 없으면 같은 상태 객체를 돌려준다 (불필요한 렌더 방지)', () => {
    expect(stickReducer(INITIAL_STICK_STATE, { type: 'scroll', nearBottom: true })).toBe(
      INITIAL_STICK_STATE,
    );
    expect(stickReducer(INITIAL_STICK_STATE, { type: 'content' })).toBe(INITIAL_STICK_STATE);
  });
});

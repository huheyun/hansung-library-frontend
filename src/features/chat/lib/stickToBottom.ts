/**
 * 대화 목록 "맨 아래 따라가기" 판단 (순수 함수, 단위 테스트 대상)
 *
 * - 사용자가 맨 아래 근처에 있으면 새 내용이 올 때마다 아래로 따라간다.
 * - 위로 올려 읽는 중이면 위치를 그대로 두고 "새 메시지" 버튼을 띄운다.
 */

/** 맨 아래로 보는 여유 (px). 마지막 줄이 살짝 가려진 정도는 맨 아래로 본다 */
export const BOTTOM_THRESHOLD_PX = 72;

export interface ScrollMetrics {
  scrollTop: number;
  scrollHeight: number;
  clientHeight: number;
}

export function isNearBottom(
  { scrollTop, scrollHeight, clientHeight }: ScrollMetrics,
  threshold = BOTTOM_THRESHOLD_PX,
): boolean {
  return scrollHeight - scrollTop - clientHeight <= threshold;
}

export interface StickState {
  /** 맨 아래를 따라가는 중 */
  stuck: boolean;
  /** 따라가지 않는 동안 새 내용이 왔음 → "새 메시지" 버튼 */
  hasUnread: boolean;
}

export const INITIAL_STICK_STATE: StickState = { stuck: true, hasUnread: false };

export type StickAction =
  /** 사용자가 스크롤함 (맨 아래 근처인지) */
  | { type: 'scroll'; nearBottom: boolean }
  /** 메시지가 추가되거나 내용이 늘어남 */
  | { type: 'content' }
  /** 사용자가 직접 질문을 보냄 / "새 메시지" 버튼을 누름 → 다시 따라가기 */
  | { type: 'jump' };

export function stickReducer(state: StickState, action: StickAction): StickState {
  switch (action.type) {
    case 'scroll':
      if (action.nearBottom) {
        return state.stuck && !state.hasUnread ? state : { stuck: true, hasUnread: false };
      }
      return state.stuck ? { ...state, stuck: false } : state;
    case 'content':
      // 따라가는 중이면 그대로(화면이 아래로 스크롤됨), 아니면 새 메시지 표시
      return state.stuck || state.hasUnread ? state : { ...state, hasUnread: true };
    case 'jump':
      return state.stuck && !state.hasUnread ? state : { stuck: true, hasUnread: false };
  }
}

/** 새 내용이 왔을 때 화면을 맨 아래로 내려야 하는지 */
export const shouldAutoScroll = (state: StickState) => state.stuck;

/** "새 메시지" 버튼을 보일지 */
export const showNewMessagePill = (state: StickState) => !state.stuck && state.hasUnread;

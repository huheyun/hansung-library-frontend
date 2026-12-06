import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { shouldSubmitOnKeyDown } from '../lib/composerKeys';
import { Composer } from './Composer';

describe('shouldSubmitOnKeyDown (IME 가드)', () => {
  it.each([
    [{ key: 'Enter' }, false, true],
    [{ key: 'Enter', shiftKey: true }, false, false],
    [{ key: 'Enter', altKey: true }, false, false],
    [{ key: 'a' }, false, false],
    // 조합 중 Enter: 브라우저 플래그 / Safari keyCode 229 / composition 이벤트로 추적한 상태
    [{ key: 'Enter', nativeEvent: { isComposing: true } }, false, false],
    [{ key: 'Enter', keyCode: 229 }, false, false],
    [{ key: 'Enter' }, true, false],
  ])('%o (composing=%s) → %s', (event, composing, expected) => {
    expect(shouldSubmitOnKeyDown(event, composing)).toBe(expected);
  });
});

function setup(props: Partial<Parameters<typeof Composer>[0]> = {}) {
  const onSend = vi.fn();
  const onStop = vi.fn();
  render(<Composer onSend={onSend} onStop={onStop} isStreaming={false} {...props} />);
  return { onSend, onStop, input: screen.getByLabelText('메시지 입력') };
}

describe('Composer', () => {
  it('Enter 로 보내고 Shift+Enter 는 줄바꿈한다', async () => {
    const user = userEvent.setup();
    const { onSend, input } = setup();
    await user.type(input, '첫 줄{Shift>}{Enter}{/Shift}둘째 줄');
    expect(onSend).not.toHaveBeenCalled();
    expect(input).toHaveValue('첫 줄\n둘째 줄');
    await user.keyboard('{Enter}');
    expect(onSend).toHaveBeenCalledWith('첫 줄\n둘째 줄');
    expect(input).toHaveValue('');
  });

  it('한글 조합 중 Enter 는 보내지 않고, 조합이 끝난 뒤 Enter 로 보낸다', () => {
    const { onSend, input } = setup();
    fireEvent.change(input, { target: { value: '안녕' } });
    fireEvent.compositionStart(input);
    fireEvent.keyDown(input, { key: 'Enter' });
    fireEvent.keyDown(input, { key: 'Enter', isComposing: true });
    fireEvent.keyDown(input, { key: 'Enter', keyCode: 229 });
    expect(onSend).not.toHaveBeenCalled();

    fireEvent.compositionEnd(input);
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(onSend).toHaveBeenCalledTimes(1);
    expect(onSend).toHaveBeenCalledWith('안녕');
  });

  it('빈 입력은 보낼 수 없다', () => {
    setup();
    expect(screen.getByRole('button', { name: '전송' })).toBeDisabled();
  });

  it('응답 중에는 보내지 않고 중지 버튼을 보여 준다', async () => {
    const user = userEvent.setup();
    const { onSend, onStop, input } = setup({ isStreaming: true });
    await user.type(input, '다음 질문{Enter}');
    expect(onSend).not.toHaveBeenCalled();
    expect(input).toHaveValue('다음 질문');
    await user.click(screen.getByRole('button', { name: '응답 중지' }));
    expect(onStop).toHaveBeenCalled();
  });
});

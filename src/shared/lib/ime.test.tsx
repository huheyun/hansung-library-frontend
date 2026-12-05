import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { isImeComposing, useComposition } from './ime';

describe('isImeComposing', () => {
  it('isComposing 또는 keyCode 229 면 조합 중', () => {
    expect(isImeComposing({ nativeEvent: { isComposing: true } })).toBe(true);
    expect(isImeComposing({ nativeEvent: { isComposing: false, keyCode: 229 } })).toBe(true);
    expect(isImeComposing({ isComposing: true })).toBe(true);
    expect(isImeComposing({ nativeEvent: { isComposing: false, keyCode: 13 } })).toBe(false);
  });
});

describe('useComposition', () => {
  function Probe({ onEnter }: { onEnter: () => void }) {
    const { isComposing, compositionProps } = useComposition();
    return (
      <>
        <input
          aria-label="입력"
          {...compositionProps}
          onKeyDown={(e) => {
            if (isImeComposing(e)) return;
            if (e.key === 'Enter') onEnter();
          }}
        />
        <output>{isComposing ? '조합 중' : '대기'}</output>
      </>
    );
  }

  it('compositionstart/end 로 상태가 바뀌고, 조합 중 Enter 는 무시한다', () => {
    const onEnter = vi.fn();
    render(<Probe onEnter={onEnter} />);
    const input = screen.getByLabelText('입력');

    fireEvent.compositionStart(input);
    expect(screen.getByText('조합 중')).toBeInTheDocument();
    fireEvent.keyDown(input, { key: 'Enter', isComposing: true });
    expect(onEnter).not.toHaveBeenCalled();

    fireEvent.compositionEnd(input);
    expect(screen.getByText('대기')).toBeInTheDocument();
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(onEnter).toHaveBeenCalledTimes(1);
  });
});

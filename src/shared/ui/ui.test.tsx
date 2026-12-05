import { useState } from 'react';
import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { BookCover, Button, Dialog, SegmentedControl, Sheet } from '.';

function DialogDemo({ kind }: { kind: 'dialog' | 'sheet' }) {
  const [open, setOpen] = useState(false);
  const Modal = kind === 'dialog' ? Dialog : Sheet;
  return (
    <>
      <Button onClick={() => setOpen(true)}>열기</Button>
      <Modal
        open={open}
        onOpenChange={setOpen}
        title="제목"
        description="설명"
        footer={<Button onClick={() => setOpen(false)}>확인</Button>}
      >
        <input aria-label="이름" />
      </Modal>
    </>
  );
}

describe.each(['dialog', 'sheet'] as const)('%s', (kind) => {
  it('열면 안으로 포커스, Tab 은 안에서 돈다, Esc 로 닫고 포커스를 돌려준다, 스크롤 잠금', async () => {
    const user = userEvent.setup();
    render(<DialogDemo kind={kind} />);
    const trigger = screen.getByRole('button', { name: '열기' });
    await user.click(trigger);

    const dialog = screen.getByRole('dialog', { name: '제목' });
    expect(dialog).toHaveAccessibleDescription('설명');
    expect(dialog).toContainElement(document.activeElement as HTMLElement);
    expect(document.body.style.overflow).toBe('hidden');

    for (let i = 0; i < 5; i++) {
      await user.tab();
      expect(dialog).toContainElement(document.activeElement as HTMLElement);
    }

    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
    expect(document.body.style.overflow).toBe('');
  });
});

describe('SegmentedControl', () => {
  function Demo() {
    const [v, setV] = useState<'a' | 'b' | 'c'>('a');
    return (
      <SegmentedControl
        aria-label="필터"
        value={v}
        onChange={setV}
        options={[
          { value: 'a', label: '전체', count: 3 },
          { value: 'b', label: '있음', count: 2 },
          { value: 'c', label: '없음', count: 1 },
        ]}
      />
    );
  }

  it('radiogroup: 화살표로 이동하며 선택, 선택된 항목만 Tab 정지점', async () => {
    const user = userEvent.setup();
    render(<Demo />);
    const radios = screen.getAllByRole('radio');
    expect(radios.map((r) => r.tabIndex)).toEqual([0, -1, -1]);
    await user.tab();
    expect(radios[0]).toHaveFocus();
    await user.keyboard('{ArrowRight}');
    expect(radios[1]).toHaveFocus();
    expect(radios[1]).toBeChecked();
    await user.keyboard('{ArrowLeft}{ArrowLeft}');
    expect(radios[2]).toBeChecked();
    await user.keyboard('{Home}');
    expect(radios[0]).toBeChecked();
  });
});

describe('BookCover', () => {
  it('이미지가 없으면 생성 표지를 "제목 표지"로 읽는다', () => {
    render(<BookCover title="데미안" author="헤르만 헤세" kdc="853" />);
    expect(screen.getByRole('img', { name: '데미안 표지' })).toHaveTextContent('데미안');
  });

  it('decorative 면 접근성 트리에서 숨긴다', () => {
    render(<BookCover title="데미안" decorative />);
    expect(screen.queryByRole('img')).not.toBeInTheDocument();
  });
});

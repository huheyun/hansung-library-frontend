import { describe, expect, it, vi } from 'vitest';
import { screen } from '@testing-library/react';
import type { Book } from '@/shared/api';
import { renderWithProviders } from '@/test/render';
import { BookDetailSheet } from './BookDetailSheet';

const base: Book = {
  barcode: '9990001',
  title: '테스트 책',
  author: '저자',
  location: '1F-a-1',
  position: 1,
  call_number: '',
  available: true,
  misplaced: false,
  'wrong-location': false,
  status: 'available',
};

describe('도서 상세 시트 (이용자)', () => {
  it('서가에 있는 책은 로봇 안내가 주 버튼이고 처음 포커스를 받는다', async () => {
    renderWithProviders(<BookDetailSheet book={base} onClose={vi.fn()} />);
    expect(await screen.findByRole('button', { name: '로봇으로 위치 안내' })).toHaveFocus();
  });

  it('서가에 없는 책은 로봇 안내를 막고 이유를 알리며, 닫기에 포커스를 준다', async () => {
    const onClose = vi.fn();
    // status 필드가 없어도 플래그(available:false)로 상태를 판정한다
    const withoutStatus: Partial<Book> = { ...base, available: false };
    delete withoutStatus.status;
    renderWithProviders(<BookDetailSheet book={withoutStatus as Book} onClose={onClose} />);

    expect(await screen.findByText('지금은 서가에 없음')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: '로봇으로 위치 안내' })).not.toBeInTheDocument();
    expect(screen.getByText(/로봇 위치 안내를 할 수 없어요/)).toBeInTheDocument();
    const close = screen.getAllByRole('button', { name: '닫기' }).at(-1)!;
    expect(close).toHaveFocus();
  });
});

import { describe, expect, it } from 'vitest';
import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderWithProviders } from '@/test/render';
import BookShelf from './BookShelf';

describe('서가 상태 페이지', () => {
  it('로봇 구역 4칸을 기대 순서대로 보여 주고, 책을 누르면 상세 시트가 열린다', async () => {
    const user = userEvent.setup();
    renderWithProviders(<BookShelf />);

    const shelf = (await screen.findByRole('heading', { name: '1F-a-1' })).closest('section')!;
    expect(screen.getAllByRole('heading', { level: 2 })).toHaveLength(4);

    const books = within(shelf).getAllByRole('button');
    expect(books).toHaveLength(7);
    expect(books[0]).toHaveAccessibleName(/^1번째 .+, 책 있음$/);

    await user.click(books[0]);
    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByText('1F-a-1')).toBeInTheDocument();
    expect(within(dialog).getByText('1번째')).toBeInTheDocument();

    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(books[0]).toHaveFocus();
  });

  it('상태 필터에 개수가 붙고, 해당 상태가 없으면 빈 상태를 안내한다', async () => {
    const user = userEvent.setup();
    renderWithProviders(<BookShelf />);
    await screen.findByRole('heading', { name: '1F-a-1' });

    const group = screen.getByRole('radiogroup', { name: '도서 상태 필터' });
    expect(within(group).getByRole('radio', { name: /^전체/ })).toHaveAttribute(
      'aria-checked',
      'true',
    );

    // 기준 상태(스캔 전)에는 모두 제자리라 '책 없음'이 0권이다
    await user.click(within(group).getByRole('radio', { name: /^책 없음/ }));
    expect(screen.getByText("'책 없음' 상태인 책이 없습니다.")).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: '전체 보기' }));
    expect(screen.getAllByRole('heading', { level: 2 })).toHaveLength(4);
  });
});

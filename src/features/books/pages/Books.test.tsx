import { describe, expect, it } from 'vitest';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderWithProviders } from '@/test/render';
import Books from './Books';

const bodyRows = () => screen.getAllByRole('row').slice(1);

describe('관리자 도서 목록', () => {
  it('정렬 열은 aria-sort 를 갖고, 누르면 방향이 바뀐다', async () => {
    const user = userEvent.setup();
    renderWithProviders(<Books />, { route: '/admin/books' });
    await screen.findByText(/154권 중/);

    const location = screen.getByRole('columnheader', { name: /위치/ });
    expect(location).toHaveAttribute('aria-sort', 'ascending');
    expect(screen.getByRole('columnheader', { name: /도서/ })).toHaveAttribute('aria-sort', 'none');
    // 기본: 위치 오름차순 → 로봇 구역(1F-a-1)이 먼저, 첫 페이지는 50권
    expect(bodyRows()).toHaveLength(50);
    expect(within(bodyRows()[0]).getByText('1F-a-1')).toBeInTheDocument();

    await user.click(within(location).getByRole('button'));
    expect(location).toHaveAttribute('aria-sort', 'descending');
    expect(within(bodyRows()[0]).queryByText('로봇 구역')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: '50권 더 보기' }));
    expect(bodyRows()).toHaveLength(100);
  });

  it('텍스트 필터(디바운스)와 구역·상태 필터로 거르고 URL 에 검색어를 남긴다', async () => {
    const user = userEvent.setup();
    renderWithProviders(<Books />, { route: '/admin/books?q=풍고집' });
    await screen.findByText(/154권 중|2권 중/);

    // ?q= 로 들어오면 바로 거른다
    await waitFor(() => expect(bodyRows()).toHaveLength(2));
    expect(screen.getByLabelText('도서 필터')).toHaveValue('풍고집');

    await user.clear(screen.getByLabelText('도서 필터'));
    await waitFor(() => expect(bodyRows()).toHaveLength(50));

    await user.click(screen.getByRole('radio', { name: /^로봇 구역/ }));
    expect(bodyRows()).toHaveLength(28);
    expect(screen.getByRole('radio', { name: /^책 있음/ }).lastElementChild).toHaveTextContent(
      '28',
    );

    await user.click(screen.getByRole('radio', { name: /^책 없음/ }));
    expect(screen.getByText('조건에 맞는 도서가 없습니다.')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: '필터 초기화' }));
    expect(bodyRows()).toHaveLength(50);
  });

  it('제목을 누르면 도서 상세 시트가 열린다', async () => {
    const user = userEvent.setup();
    renderWithProviders(<Books />, { route: '/admin/books' });
    await screen.findByText(/154권 중/);

    await user.click(within(bodyRows()[0]).getAllByRole('button')[0]);
    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByText('로봇 스캔 구역')).toBeInTheDocument();
  });
});

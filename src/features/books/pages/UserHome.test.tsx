import { describe, expect, it } from 'vitest';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { renderWithProviders } from '@/test/render';
import { server } from '@/mocks/node';
import { db } from '@/mocks/db';
import UserHome from './UserHome';

const searchInput = () => screen.getByLabelText('책 제목 또는 저자');

describe('UserHome 검색 (TanStack Query + MSW)', () => {
  it('검색어를 제출하면 결과 카드를 보여주고, 지우기로 초기화한다', async () => {
    const user = userEvent.setup();
    renderWithProviders(<UserHome />);

    await user.type(searchInput(), '풍고집');
    await user.click(screen.getByRole('button', { name: '검색' }));

    expect(await screen.findByRole('heading', { name: '검색 결과 (2건)' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: '풍고집 1' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: '풍고집 2' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: '검색 결과 지우기' }));
    expect(screen.queryByText(/검색 결과 \(/)).not.toBeInTheDocument();
  });

  it('Enter 로 검색해도 요청은 한 번만 나간다', async () => {
    const user = userEvent.setup();
    const queries: string[] = [];
    server.events.on('request:start', ({ request }) => {
      const url = new URL(request.url);
      if (url.pathname === '/api/search') queries.push(url.searchParams.get('query') ?? '');
    });
    renderWithProviders(<UserHome />);

    await user.type(searchInput(), '  풍고집  {Enter}');

    expect(await screen.findByText('검색 결과 (2건)')).toBeInTheDocument();
    expect(queries).toEqual(['풍고집']);
    server.events.removeAllListeners();
  });

  it('결과가 없으면 빈 상태 안내를 보여준다', async () => {
    const user = userEvent.setup();
    renderWithProviders(<UserHome />);

    await user.type(searchInput(), '존재하지않는책제목');
    await user.click(screen.getByRole('button', { name: '검색' }));

    expect(await screen.findByText(/에 대한 검색 결과가 없습니다/)).toBeInTheDocument();
  });

  it('빈 검색어는 요청 없이 토스트로 안내한다 (alert 사용 안 함)', async () => {
    const user = userEvent.setup();
    renderWithProviders(<UserHome />);

    await user.click(screen.getByRole('button', { name: '검색' }));

    expect(await screen.findByText('검색어를 입력하세요!')).toBeInTheDocument();
    expect(screen.queryByRole('status', { name: /검색 중/ })).not.toBeInTheDocument();
  });

  it('검색 실패 시 토스트와 오류 상태를 보여주고, 다시 시도할 수 있다', async () => {
    const user = userEvent.setup();
    server.use(
      http.get('*/api/search', () => HttpResponse.json({ error: 'boom' }, { status: 500 }), {
        once: true,
      }),
    );
    renderWithProviders(<UserHome />);

    await user.type(searchInput(), '풍고집');
    await user.click(screen.getByRole('button', { name: '검색' }));

    expect(
      await screen.findByText('검색 중 오류가 발생했습니다. 다시 시도해 주세요.'),
    ).toBeInTheDocument();
    expect(screen.getByText('검색 결과를 불러오지 못했습니다.')).toBeInTheDocument();

    // 두 번째 요청은 기본 핸들러(정상 응답)로 처리된다
    await user.click(screen.getByRole('button', { name: '다시 시도' }));
    expect(await screen.findByText('검색 결과 (2건)')).toBeInTheDocument();
  });
});

describe('UserHome 인기 도서', () => {
  it('대출 수 기준 인기 도서 10권을 순위와 함께 보여준다', async () => {
    renderWithProviders(<UserHome />);

    const list = await screen.findByRole('list', { name: '인기 도서 목록' });
    const items = within(list).getAllByRole('listitem');
    const [popularTop] = db.getPopularBooks(1);
    expect(items).toHaveLength(10);
    expect(within(items[0]).getByTitle(popularTop.title)).toBeInTheDocument();
    expect(within(items[0]).getByText('#1')).toBeInTheDocument();

    // 슬라이더 버튼은 접근 가능한 이름을 가진다
    expect(screen.getByRole('button', { name: '이전 인기 도서 보기' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '다음 인기 도서 보기' })).toBeInTheDocument();
  });

  it('인기 도서 요청이 실패하면 오류 안내를 보여준다', async () => {
    server.use(http.get('*/api/books/popular', () => HttpResponse.json(null, { status: 500 })));
    renderWithProviders(<UserHome />);

    await waitFor(() =>
      expect(screen.getByText('인기 도서를 불러오지 못했습니다.')).toBeInTheDocument(),
    );
  });
});

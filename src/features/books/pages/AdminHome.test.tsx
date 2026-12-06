import { describe, expect, it } from 'vitest';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { renderWithProviders } from '@/test/render';
import { server } from '@/mocks/node';
import { API } from '@/mocks/handlers/utils';
import AdminHome from './AdminHome';

describe('관리자 대시보드', () => {
  it('도서 목록을 못 불러오면 0권 KPI 대신 오류와 다시 시도를 보여 준다', async () => {
    let fail = true;
    server.use(
      http.get(`${API}/books`, ({ request }) => {
        if (new URL(request.url).searchParams.get('sort')) return undefined;
        return fail ? new HttpResponse(null, { status: 500 }) : undefined;
      }),
    );
    const user = userEvent.setup();
    renderWithProviders(<AdminHome />, { route: '/admin' });

    expect(await screen.findByText('도서 현황을 불러오지 못했습니다.')).toBeInTheDocument();
    expect(screen.queryByRole('list', { name: '로봇 구역 도서 현황' })).not.toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: '칸별 상태' })).not.toBeInTheDocument();

    fail = false;
    await user.click(screen.getByRole('button', { name: '다시 시도' }));
    expect(await screen.findByRole('list', { name: '로봇 구역 도서 현황' })).toBeInTheDocument();
    expect(await screen.findByTestId('kpi-available')).toHaveTextContent('28');
  });
});

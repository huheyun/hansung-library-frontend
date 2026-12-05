import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App, { AppRoutes } from './App';
import { renderWithProviders } from '@/test/render';
import { DEMO_ADMIN_CODE } from '@/shared/config';

describe('App (MSW 목 서버)', () => {
  it('사용자 홈을 렌더링하고 목 데이터로 검색한다', async () => {
    const user = userEvent.setup();
    render(<App />);

    // 라우트 컴포넌트는 지연 로딩되므로 비동기로 기다린다
    expect(
      await screen.findByRole('heading', { name: /한성대 학술정보관 검색 시스템/ }),
    ).toBeInTheDocument();

    await user.type(screen.getByPlaceholderText('책 제목 또는 저자를 입력하세요'), '풍고집');
    await user.click(screen.getByRole('button', { name: '검색' }));

    expect(await screen.findByText('검색 결과 (2건)')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: '풍고집 1' })).toBeInTheDocument();
  });

  it('관리자 인증: 데모 코드로 로그인하면 관리자 메인으로 이동한다', async () => {
    const user = userEvent.setup();
    renderWithProviders(<AppRoutes />, { route: '/admin/auth' });

    expect(await screen.findByText(DEMO_ADMIN_CODE)).toBeInTheDocument();

    const input = screen.getByLabelText('관리자 코드 입력');
    await user.type(input, 'wrong');
    await user.click(screen.getByRole('button', { name: '확인' }));
    expect(await screen.findByText('잘못된 관리자 코드입니다.')).toBeInTheDocument();

    await user.type(input, DEMO_ADMIN_CODE);
    await user.click(screen.getByRole('button', { name: '확인' }));
    expect(await screen.findByRole('button', { name: /책 스캔 시작/ })).toBeInTheDocument();
  });

  it('없는 경로는 사용자 홈으로 리다이렉트한다', async () => {
    renderWithProviders(<AppRoutes />, { route: '/no-such-page' });
    expect(
      await screen.findByRole('heading', { name: /한성대 학술정보관 검색 시스템/ }),
    ).toBeInTheDocument();
  });
});

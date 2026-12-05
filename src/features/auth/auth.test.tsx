import { describe, expect, it } from 'vitest';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { useLocation } from 'react-router-dom';
import { AppRoutes } from '@/app/App';
import { renderWithProviders } from '@/test/render';
import { server } from '@/mocks/node';
import { ADMIN_TOKEN_KEY } from '@/shared/api';
import { DEMO_ADMIN_CODE } from '@/shared/config';
import { getRedirectPath } from './redirect';

/** 현재 경로를 화면에 노출해 리다이렉트를 검증한다 */
const LocationProbe = () => {
  const { pathname } = useLocation();
  return <output data-testid="pathname">{pathname}</output>;
};

const renderAt = (route: string) =>
  renderWithProviders(
    <>
      <AppRoutes />
      <LocationProbe />
    </>,
    { route },
  );

const currentPath = () => screen.getByTestId('pathname').textContent;

describe('관리자 인증 흐름', () => {
  it('미인증으로 보호된 경로에 들어가면 인증 페이지로 보내고, 로그인 후 원래 경로로 돌아간다', async () => {
    const user = userEvent.setup();
    renderAt('/admin/books');

    // 인증 UI 는 /admin/auth 한 곳에서만 보여준다 (ProtectedRoute 자체 모달 없음)
    const input = await screen.findByLabelText('관리자 코드 입력');
    expect(currentPath()).toBe('/admin/auth');
    expect(screen.getAllByRole('heading', { name: /관리자 인증/ })).toHaveLength(1);
    // 데모 모드 코드 힌트
    expect(screen.getByText(DEMO_ADMIN_CODE)).toBeInTheDocument();

    await user.type(input, DEMO_ADMIN_CODE);
    await user.click(screen.getByRole('button', { name: '확인' }));

    await waitFor(() => expect(currentPath()).toBe('/admin/books'));

    // 세션에는 'true' 가 아닌 서버가 발급한 토큰이 저장된다
    const token = sessionStorage.getItem(ADMIN_TOKEN_KEY);
    expect(token).toMatch(/^demo-/);
  });

  it('잘못된 코드는 오류를 보여주고 토큰을 저장하지 않는다', async () => {
    const user = userEvent.setup();
    renderAt('/admin');

    const input = await screen.findByLabelText('관리자 코드 입력');
    await user.type(input, '9999-wrong');
    await user.click(screen.getByRole('button', { name: '확인' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('잘못된 관리자 코드입니다.');
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(currentPath()).toBe('/admin/auth');
    expect(sessionStorage.getItem(ADMIN_TOKEN_KEY)).toBeNull();
  });

  it('빈 코드는 서버에 보내지 않고 안내한다', async () => {
    const user = userEvent.setup();
    let called = false;
    server.use(
      http.post('*/api/admin/login', () => {
        called = true;
        return HttpResponse.json({ token: 'x' });
      }),
    );
    renderAt('/admin/auth');

    await screen.findByLabelText('관리자 코드 입력');
    await user.click(screen.getByRole('button', { name: '확인' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('관리자 코드를 입력하세요.');
    expect(called).toBe(false);
  });

  it('인증 서버 오류는 연결 실패 안내를 보여준다', async () => {
    const user = userEvent.setup();
    server.use(http.post('*/api/admin/login', () => HttpResponse.error()));
    renderAt('/admin/auth');

    await user.type(await screen.findByLabelText('관리자 코드 입력'), DEMO_ADMIN_CODE);
    await user.click(screen.getByRole('button', { name: '확인' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('인증 서버에 연결할 수 없습니다');
    expect(sessionStorage.getItem(ADMIN_TOKEN_KEY)).toBeNull();
  });

  it('로그인 엔드포인트가 없는 백엔드(404)면 데모 모드 안내를 보여준다', async () => {
    const user = userEvent.setup();
    server.use(
      http.post('*/api/admin/login', () =>
        HttpResponse.json({ error: 'Not Found' }, { status: 404 }),
      ),
    );
    renderAt('/admin/auth');

    await user.type(await screen.findByLabelText('관리자 코드 입력'), DEMO_ADMIN_CODE);
    await user.click(screen.getByRole('button', { name: '확인' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      '관리자 인증(/api/admin/login)을 지원하지 않습니다',
    );
    expect(sessionStorage.getItem(ADMIN_TOKEN_KEY)).toBeNull();
  });

  it('이미 인증된 상태로 인증 페이지에 오면 관리자 메인으로 이동한다', async () => {
    sessionStorage.setItem(ADMIN_TOKEN_KEY, 'demo-existing');
    renderAt('/admin/auth');

    await waitFor(() => expect(currentPath()).toBe('/admin'));
  });

  it('상단 바의 관리자 링크: 미인증이면 인증 페이지, 인증돼 있으면 관리자 대시보드로 간다', async () => {
    const user = userEvent.setup();
    renderAt('/');
    await user.click(await screen.findByRole('link', { name: '관리자' }));
    expect(await screen.findByLabelText('관리자 코드 입력')).toBeInTheDocument();
    expect(currentPath()).toBe('/admin/auth');
  });

  it('관리자 레이아웃의 로그아웃은 토큰을 지우고 사용자 홈으로 보낸다', async () => {
    const user = userEvent.setup();
    sessionStorage.setItem(ADMIN_TOKEN_KEY, 'demo-existing');
    renderAt('/admin');

    expect(await screen.findByRole('heading', { name: '대시보드' })).toBeInTheDocument();
    // 사이드바(데스크톱)와 상단 바(태블릿)에 모두 있으므로 첫 번째 버튼을 누른다
    await user.click(screen.getAllByRole('button', { name: '로그아웃' })[0]);

    await waitFor(() => expect(currentPath()).toBe('/'));
    expect(sessionStorage.getItem(ADMIN_TOKEN_KEY)).toBeNull();
  });

  it('취소하면 사용자 홈으로 돌아간다', async () => {
    const user = userEvent.setup();
    renderAt('/admin/auth');

    await user.click(await screen.findByRole('button', { name: '취소' }));
    await waitFor(() => expect(currentPath()).toBe('/'));
  });
});

describe('getRedirectPath', () => {
  it('관리자 하위 경로는 쿼리·해시까지 유지한다', () => {
    expect(
      getRedirectPath({ from: { pathname: '/admin/books', search: '?q=1', hash: '#top' } }),
    ).toBe('/admin/books?q=1#top');
  });

  it('state 가 없거나 관리자 영역이 아니면 /admin 으로 보낸다', () => {
    expect(getRedirectPath(null)).toBe('/admin');
    expect(getRedirectPath({ from: { pathname: '/chat' } })).toBe('/admin');
    expect(getRedirectPath({ from: { pathname: '/administrator' } })).toBe('/admin');
    expect(getRedirectPath({ from: { pathname: '/admin/auth' } })).toBe('/admin');
  });
});

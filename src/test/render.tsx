import type { ReactElement, ReactNode } from 'react';
import { render, type RenderOptions } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { AppProviders } from '@/app/providers';
import { createQueryClient } from '@/shared/api/queryClient';

interface RenderWithProvidersOptions extends Omit<RenderOptions, 'wrapper'> {
  /** MemoryRouter 초기 경로 */
  route?: string;
}

/**
 * 전역 Provider(Query · Toast · Auth) + MemoryRouter 로 감싸 렌더링한다.
 * 테스트마다 새 QueryClient(재시도 없음)를 사용한다.
 */
export function renderWithProviders(
  ui: ReactElement,
  { route = '/', ...options }: RenderWithProvidersOptions = {},
) {
  const queryClient = createQueryClient();
  queryClient.setDefaultOptions({ queries: { retry: false, staleTime: 0 } });

  const Wrapper = ({ children }: { children: ReactNode }) => (
    <AppProviders queryClient={queryClient}>
      <MemoryRouter initialEntries={[route]}>{children}</MemoryRouter>
    </AppProviders>
  );

  return { queryClient, ...render(ui, { wrapper: Wrapper, ...options }) };
}

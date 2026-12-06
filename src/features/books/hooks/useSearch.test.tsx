import { describe, expect, it, vi } from 'vitest';
import { renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { http, HttpResponse, delay } from 'msw';
import { QueryClientProvider } from '@tanstack/react-query';
import { createQueryClient } from '@/shared/api/queryClient';
import { server } from '@/mocks/node';
import * as api from '@/shared/api';
import { searchKeys, useSearchResults } from './useSearch';

vi.mock('@/shared/api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/shared/api')>();
  return { ...actual, searchBooks: vi.fn(actual.searchBooks) };
});

function setup() {
  const queryClient = createQueryClient();
  queryClient.setDefaultOptions({ queries: { retry: false } });
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
  return { queryClient, wrapper };
}

describe('useSearchResults', () => {
  it('쿼리 키는 [books, search, 검색어, 필터] 이다', () => {
    expect(searchKeys.results('데미안', { category: '문학' })).toEqual([
      'books',
      'search',
      '데미안',
      { category: '문학' },
    ]);
  });

  it('검색어가 바뀌면 이전 요청을 취소(abort)하고, 새 결과가 올 때까지 이전 결과를 유지한다', async () => {
    const searchBooks = vi.mocked(api.searchBooks);
    searchBooks.mockClear();
    const { wrapper } = setup();
    const { result, rerender } = renderHook(({ q }) => useSearchResults(q, {}), {
      wrapper,
      initialProps: { q: '풍고집' },
    });
    await waitFor(() => expect(result.current.data?.pages[0].total).toBe(2));

    // '데미' 는 응답하지 않도록(진행 중 상태로 남도록) 해 둔다
    server.use(
      http.get('*/api/search', async ({ request }) => {
        const q = new URL(request.url).searchParams.get('query');
        await delay(q === '데미' ? 'infinite' : 50);
        return HttpResponse.json({ items: [], total: 0 });
      }),
    );

    rerender({ q: '데미' });
    await waitFor(() => expect(searchBooks).toHaveBeenCalledTimes(2));
    // placeholderData: 이전 결과 유지
    expect(result.current.isPlaceholderData).toBe(true);
    expect(result.current.data?.pages[0].total).toBe(2);

    const staleSignal = searchBooks.mock.calls[1][1]?.signal;
    expect(staleSignal).toBeInstanceOf(AbortSignal);
    expect(staleSignal?.aborted).toBe(false);

    rerender({ q: '데미안' });
    await waitFor(() => expect(staleSignal?.aborted).toBe(true));
    await waitFor(() => expect(result.current.isPlaceholderData).toBe(false));
    expect(result.current.data?.pages[0].total).toBe(0);
  });

  it('검색어도 분류도 없으면 요청하지 않는다', async () => {
    const searchBooks = vi.mocked(api.searchBooks);
    searchBooks.mockClear();
    const { wrapper } = setup();
    const { result } = renderHook(() => useSearchResults('  ', {}), { wrapper });
    await new Promise((r) => setTimeout(r, 50));
    expect(result.current.fetchStatus).toBe('idle');
    expect(searchBooks).not.toHaveBeenCalled();
  });
});

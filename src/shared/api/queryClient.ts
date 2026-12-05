import { QueryClient } from '@tanstack/react-query';

/** 앱 전역 QueryClient 생성 (테스트에서는 매번 새로 만든다) */
export function createQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 30_000,
        retry: 1,
        refetchOnWindowFocus: false,
      },
      mutations: {
        retry: 0,
      },
    },
  });
}

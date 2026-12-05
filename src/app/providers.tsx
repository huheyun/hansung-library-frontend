import { useState, type ReactNode } from 'react';
import { QueryClientProvider, type QueryClient } from '@tanstack/react-query';
import { createQueryClient } from '@/shared/api/queryClient';
import { ToastProvider } from '@/shared/ui/toast';
import { AuthProvider } from '@/features/auth/AuthProvider';

interface AppProvidersProps {
  children: ReactNode;
  /** 테스트 등에서 주입할 QueryClient. 미지정 시 새로 생성 */
  queryClient?: QueryClient;
}

/**
 * 앱 전역 Provider 묶음
 * QueryClient(TanStack Query) → Toast → Auth 순으로 감싼다.
 */
export function AppProviders({ children, queryClient }: AppProvidersProps) {
  const [client] = useState(() => queryClient ?? createQueryClient());
  return (
    <QueryClientProvider client={client}>
      <ToastProvider>
        <AuthProvider>{children}</AuthProvider>
      </ToastProvider>
    </QueryClientProvider>
  );
}

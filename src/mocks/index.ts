import { isMockEnabled } from '@/shared/config';

/** 브라우저에서 MSW 워커를 시작한다 (목 비활성화 시 아무것도 하지 않음) */
export async function enableMocking(): Promise<void> {
  if (!isMockEnabled) return;
  const { worker } = await import('./browser');
  await worker.start({
    onUnhandledRequest: 'bypass',
    quiet: import.meta.env.PROD,
    serviceWorker: {
      url: `${import.meta.env.BASE_URL}mockServiceWorker.js`,
    },
  });
}

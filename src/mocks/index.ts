import { isMockEnabled } from '@/shared/config';

/** 브라우저에서 MSW 워커를 시작한다 (목 비활성화 시 아무것도 하지 않음) */
export async function enableMocking(): Promise<void> {
  if (!isMockEnabled) return;
  // Service Worker 는 보안 컨텍스트(HTTPS·localhost)에서만 쓸 수 있다 → 조용히 실패하지 않도록 명시적으로 알린다
  if (!window.isSecureContext || !('serviceWorker' in navigator)) {
    throw new Error('보안 컨텍스트가 아니어서 MSW(Service Worker)를 시작할 수 없습니다.');
  }
  const { worker } = await import('./browser');
  await worker.start({
    onUnhandledRequest: 'bypass',
    quiet: import.meta.env.PROD,
    serviceWorker: {
      url: `${import.meta.env.BASE_URL}mockServiceWorker.js`,
    },
  });
}

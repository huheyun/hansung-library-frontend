import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterAll, afterEach, beforeAll } from 'vitest';
import { server } from '@/mocks/node';
import { resetDb } from '@/mocks/db';
import { resetScanSimulator } from '@/mocks/sim/scanSimulator';

// MSW Node 서버: 모든 테스트에서 목 API 사용. 정의되지 않은 요청은 실패 처리
beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));

afterEach(() => {
  cleanup();
  server.resetHandlers();
  resetScanSimulator();
  resetDb();
  sessionStorage.clear();
});

afterAll(() => server.close());

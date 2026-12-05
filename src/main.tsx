import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './app/index.css';
import App from './app/App';
import { enableMocking } from './mocks';

const rootElement = document.getElementById('root');
if (!rootElement) {
  throw new Error('#root 요소를 찾을 수 없습니다.');
}

// 목 서버(MSW)가 준비된 뒤 렌더링해야 첫 요청부터 가로챌 수 있다
enableMocking()
  .catch((error: unknown) => {
    console.error('목 서버(MSW) 시작 실패 — 실제 API로 요청합니다.', error);
  })
  .finally(() => {
    createRoot(rootElement).render(
      <StrictMode>
        <App />
      </StrictMode>,
    );
  });

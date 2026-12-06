import { TriangleAlert } from 'lucide-react';

/**
 * 목 서버(MSW)를 켜지 못했을 때 화면 상단에 띄우는 경고
 * (예: 태블릿에서 http://<LAN-IP> 로 접속 → 보안 컨텍스트가 아니라 Service Worker 를 쓸 수 없음)
 */
const MockUnavailableBanner = ({ insecure }: { insecure: boolean }) => (
  <div
    role="alert"
    className="sticky top-0 z-[70] flex items-center justify-center gap-2 border-b border-warning-solid/40 bg-warning-bg px-4 py-2.5 text-center text-sm text-warning-fg"
  >
    <TriangleAlert aria-hidden="true" className="size-4 shrink-0" />
    {insecure
      ? '데모 목 서버를 시작하지 못했습니다: HTTPS 또는 localhost 에서만 동작합니다. 지금은 API 요청이 실패합니다.'
      : '데모 목 서버를 시작하지 못했습니다. API 요청이 실패할 수 있습니다.'}
  </div>
);

export default MockUnavailableBanner;

import { DEMO_ADMIN_CODE, isMockEnabled } from '@/shared/config';

/** 데모(목) 모드에서만 관리자 코드를 안내한다 */
const DemoCodeHint = () => {
  if (!isMockEnabled) return null;
  return (
    <p className="auth-demo-hint">
      데모 모드 관리자 코드: <strong>{DEMO_ADMIN_CODE}</strong>
    </p>
  );
};

export default DemoCodeHint;

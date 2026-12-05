import { Info } from 'lucide-react';
import { DEMO_ADMIN_CODE, isMockEnabled } from '@/shared/config';
import { Button } from '@/shared/ui';

interface DemoCodeHintProps {
  /** '코드 넣기'를 누르면 호출 (없으면 버튼을 숨긴다) */
  onUse?: (code: string) => void;
}

/** 데모(목) 모드에서만 관리자 코드를 안내하는 콜아웃 */
const DemoCodeHint = ({ onUse }: DemoCodeHintProps) => {
  if (!isMockEnabled || !DEMO_ADMIN_CODE) return null;
  return (
    <div className="flex items-start gap-3 rounded-lg border border-primary-100 bg-info-bg px-4 py-3">
      <Info aria-hidden="true" className="mt-0.5 size-[1.125rem] shrink-0 text-info-solid" />
      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium text-info-fg">데모 모드 관리자 코드</p>
        <p className="mt-0.5 text-xs text-gray-600">
          체험용 화면이라 코드를 공개합니다. 새로고침하면 바뀌어요.
        </p>
        <p className="mt-2 font-mono text-lg font-semibold tracking-[0.3em] text-gray-900">
          <strong>{DEMO_ADMIN_CODE}</strong>
        </p>
      </div>
      {onUse && (
        <Button
          variant="secondary"
          size="sm"
          className="self-center"
          onClick={() => onUse(DEMO_ADMIN_CODE)}
        >
          코드 넣기
        </Button>
      )}
    </div>
  );
};

export default DemoCodeHint;

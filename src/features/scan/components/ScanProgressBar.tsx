import { MapPin } from 'lucide-react';
import type { ScanProgress } from '@/shared/api';
import { cn } from '@/shared/lib/cn';

interface ScanProgressBarProps {
  progress: ScanProgress;
  /** 경과 시간 등 오른쪽 아래 보조 정보 */
  meta?: string;
  className?: string;
}

/**
 * 스캔 진행 상황 (현재 칸, 완료 칸 수 / 전체 칸 수, 진행 막대)
 * 대시보드 로봇 카드와 서가 상태 페이지에서 함께 쓴다.
 */
const ScanProgressBar = ({ progress, meta, className }: ScanProgressBarProps) => {
  const { currentLocation, done, total } = progress;
  const percent = total > 0 ? Math.round((done / total) * 100) : 0;

  return (
    <div className={cn('flex flex-col gap-2', className)}>
      <div className="flex items-baseline justify-between gap-3 text-sm">
        {currentLocation ? (
          <span className="inline-flex min-w-0 items-center gap-1.5 text-gray-600">
            <MapPin aria-hidden="true" className="size-4 shrink-0 text-primary-600" />
            현재 칸 <strong className="font-semibold text-gray-900">{currentLocation}</strong>
          </span>
        ) : (
          <span className="text-gray-500">스캔 대기</span>
        )}
        <span className="shrink-0 font-medium tabular-nums text-gray-700">
          {done} / {total} 칸 완료
        </span>
      </div>
      <div
        className="h-2 overflow-hidden rounded-full bg-gray-100"
        role="progressbar"
        aria-label="스캔 진행률"
        aria-valuemin={0}
        aria-valuemax={total}
        aria-valuenow={done}
        aria-valuetext={`${total}칸 중 ${done}칸 완료 (${percent}%)`}
      >
        <div
          className="h-full rounded-full bg-primary-700 transition-[width] duration-500 ease-out"
          style={{ width: `${Math.max(percent, 2)}%` }}
        />
      </div>
      {meta && <p className="text-right text-xs tabular-nums text-gray-500">{meta}</p>}
    </div>
  );
};

export default ScanProgressBar;

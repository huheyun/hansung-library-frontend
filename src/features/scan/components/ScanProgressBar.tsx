import type { ScanProgress } from '@/shared/api';
import './ScanProgressBar.css';

interface ScanProgressBarProps {
  progress: ScanProgress;
}

/**
 * 스캔 진행 상황 표시 (현재 칸, 완료 칸 수 / 전체 칸 수)
 * ScanControls 와 책장 상태 페이지에서 함께 쓴다.
 */
const ScanProgressBar = ({ progress }: ScanProgressBarProps) => {
  const { currentLocation, done, total } = progress;
  const percent = total > 0 ? Math.round((done / total) * 100) : 0;

  return (
    <div className="scan-progress">
      <div className="scan-progress-text">
        {currentLocation ? (
          <span>
            현재 칸: <strong>{currentLocation}</strong>
          </span>
        ) : (
          <span>스캔 대기</span>
        )}
        <span>
          {done} / {total} 칸 완료
        </span>
      </div>
      <div
        className="scan-progress-track"
        role="progressbar"
        aria-label="스캔 진행률"
        aria-valuemin={0}
        aria-valuemax={total}
        aria-valuenow={done}
      >
        <div className="scan-progress-fill" style={{ width: `${percent}%` }} />
      </div>
    </div>
  );
};

export default ScanProgressBar;

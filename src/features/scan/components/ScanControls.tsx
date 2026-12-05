import { useRef } from 'react';
import { useToast } from '@/shared/ui/toast';
import { useRobotStatusQuery, useStartScanMutation, useStopScanMutation } from '../api/queries';
import { useScanBookSync } from '../hooks/useScanBookSync';
import ScanProgressBar from './ScanProgressBar';
import './ScanControls.css';

/**
 * 스캔 제어 컴포넌트
 * 도서 스캔 시작/종료 기능과 스캔 상태를 관리
 *  - 로봇 상태는 TanStack Query 로 폴링 (스캔 중 1초, 평상시 5초)
 *  - 칸을 하나 마칠 때마다 / 스캔이 끝나면 도서 목록 쿼리를 무효화한다
 */
const ScanControls = () => {
  const toast = useToast();
  const { data: robot } = useRobotStatusQuery();
  const startMutation = useStartScanMutation();
  const stopMutation = useStopScanMutation();
  // 직접 종료한 경우에는 '스캔 완료' 토스트를 띄우지 않는다
  const stoppedManually = useRef(false);

  const robotStatus = robot?.status ?? 'normal';
  const progress = robot?.progress;
  const isScanning = robotStatus === 'scanning' || startMutation.isPending;

  useScanBookSync(robot, {
    onComplete: () => {
      if (!stoppedManually.current) {
        toast.success('스캔 완료! 도서 상태가 갱신되었습니다.');
      }
      stoppedManually.current = false;
    },
  });

  /**
   * 스캔 시작 함수
   */
  const handleStartScan = () => {
    stoppedManually.current = false;
    startMutation.mutate(undefined, {
      onSuccess: (response) => {
        if (response.success) {
          toast.info('책 스캔을 시작했습니다.');
        } else {
          toast.error(`스캔 시작 실패! ${response.error ?? response.message}`);
        }
      },
      onError: (error) => {
        console.error('스캔 시작 오류:', error);
        toast.error('스캔 시작 중 오류가 발생했습니다.');
      },
    });
  };

  /**
   * 스캔 종료 함수
   */
  const handleStopScan = () => {
    stopMutation.mutate(undefined, {
      onSuccess: (response) => {
        if (response.success) {
          stoppedManually.current = true;
          toast.info('스캔을 종료했습니다.');
        } else {
          toast.error(`스캔 종료 실패! ${response.error ?? response.message}`);
        }
      },
      onError: (error) => {
        console.error('스캔 종료 오류:', error);
        toast.error('스캔 종료 중 오류가 발생했습니다.');
      },
    });
  };

  // 진행 중 상태 메시지 (완료/실패 알림은 토스트로 표시)
  const scanStatus = startMutation.isPending
    ? '스캔 시작 중...'
    : stopMutation.isPending
      ? '종료 중...'
      : robotStatus === 'scanning'
        ? '책 스캔 중...'
        : '';

  return (
    <div className="scan-controls">
      {/* 스캔 제어 버튼들 */}
      <div className="scan-buttons">
        <button
          className={`scan-button start-scan ${isScanning ? 'disabled' : ''}`}
          onClick={handleStartScan}
          disabled={isScanning}
        >
          📖 책 스캔 시작
        </button>

        <button
          className={`scan-button stop-scan ${!isScanning || stopMutation.isPending ? 'disabled' : ''}`}
          onClick={handleStopScan}
          disabled={!isScanning || stopMutation.isPending}
        >
          ⏹️ 스캔 종료
        </button>
      </div>

      {/* 스캔 상태 표시 */}
      {scanStatus && (
        <div className="scan-status">
          <span className="status-text">{scanStatus}</span>
          {robotStatus === 'scanning' && (
            <div className="scanning-indicator">
              <div className="spinner"></div>
            </div>
          )}
          {robotStatus === 'scanning' && progress && <ScanProgressBar progress={progress} />}
        </div>
      )}

      {/* 로봇 상태 표시 */}
      <div className="robot-status">
        <span className="status-label">로봇 상태:</span>
        <span className={`status-value status-${robotStatus}`}>
          {robotStatus === 'normal' && '정상'}
          {robotStatus === 'scanning' && '스캔 중'}
          {robotStatus === 'complete' && '완료'}
        </span>
        {robotStatus === 'complete' && progress && (
          <span className="status-label">
            ({progress.done} / {progress.total} 칸 스캔)
          </span>
        )}
      </div>
    </div>
  );
};

export default ScanControls;

import { useMemo, useRef } from 'react';
import { Link } from 'react-router-dom';
import { Bot, Check, ChevronRight, Play, Square } from 'lucide-react';
import type { RobotStatus } from '@/shared/api';
import { cn } from '@/shared/lib/cn';
import { Badge, Button, Card, CardHeader, type BadgeTone } from '@/shared/ui';
import { useToast } from '@/shared/ui/toast';
import { useBooksQuery } from '@/features/books/api/queries';
import { countByStatus, groupByLocation, robotZoneBooks } from '@/features/shelf/lib/shelfStatus';
import { useRobotStatusQuery, useStartScanMutation, useStopScanMutation } from '../api/queries';
import { useScanBookSync } from '../hooks/useScanBookSync';
import { formatClock, formatDuration, useNow, useScanTimeline } from '../hooks/useScanTimeline';
import ScanProgressBar from './ScanProgressBar';

const ROBOT_STATUS_META: Record<RobotStatus, { label: string; tone: BadgeTone }> = {
  normal: { label: '대기', tone: 'neutral' },
  scanning: { label: '스캔 중', tone: 'primary' },
  complete: { label: '완료', tone: 'available' },
};

interface ScanControlsProps {
  className?: string;
}

/**
 * 로봇 스캔 카드 (대시보드)
 *  - 로봇 상태 배지, 스캔 시작/중지, 진행률(현재 칸 · 완료 칸 · 경과 시간), 마지막 스캔 요약
 *  - 로봇 상태는 TanStack Query 로 폴링 (스캔 중 1초, 평상시 5초)
 *  - 칸을 하나 마칠 때마다 / 스캔이 끝나면 도서 목록 쿼리를 무효화한다
 */
const ScanControls = ({ className }: ScanControlsProps) => {
  const toast = useToast();
  const { data: robot } = useRobotStatusQuery();
  const { data: books } = useBooksQuery();
  const startMutation = useStartScanMutation();
  const stopMutation = useStopScanMutation();
  // 직접 종료한 경우에는 '스캔 완료' 토스트를 띄우지 않는다
  const stoppedManually = useRef(false);

  const robotStatus = robot?.status ?? 'normal';
  const progress = robot?.progress;
  const isScanning = robotStatus === 'scanning' || startMutation.isPending;
  const timeline = useScanTimeline(robot?.status);
  const now = useNow(robotStatus === 'scanning');

  const { issues, locations } = useMemo(() => {
    const zone = robotZoneBooks(books ?? []);
    const counts = countByStatus(zone);
    return {
      issues: counts['not-available'] + counts.misplaced + counts['wrong-location'],
      locations: groupByLocation(zone).map((shelf) => shelf.location),
    };
  }, [books]);

  useScanBookSync(robot, {
    onComplete: () => {
      if (!stoppedManually.current) {
        toast.success('스캔 완료! 도서 상태가 갱신되었습니다.');
      }
      stoppedManually.current = false;
    },
  });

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

  const meta = ROBOT_STATUS_META[robotStatus];
  const elapsed =
    robotStatus === 'scanning' && timeline.startedAt !== null
      ? `경과 ${formatDuration(now - timeline.startedAt)}`
      : undefined;
  const hasLastScan = robotStatus === 'complete' && progress;

  return (
    <Card className={cn('flex flex-col', className)}>
      <CardHeader
        as="h2"
        icon={<Bot />}
        title="로봇 스캔"
        description="1층 a서가 로봇 구역을 칸 순서대로 스캔합니다."
        action={
          <Badge tone={meta.tone} dot>
            <span className="sr-only">로봇 상태: </span>
            {meta.label}
          </Badge>
        }
      />

      <div className="flex flex-1 flex-col gap-4">
        {robotStatus === 'scanning' && progress ? (
          <div className="rounded-lg border border-primary-100 bg-primary-50/50 p-4">
            <ScanProgressBar progress={progress} meta={elapsed} />
          </div>
        ) : (
          <div className="rounded-lg bg-gray-50 p-4" data-testid="last-scan">
            <p className="text-xs font-medium text-gray-500">마지막 스캔</p>
            {hasLastScan ? (
              <dl className="mt-2 grid grid-cols-3 gap-3 text-sm">
                <div>
                  <dt className="text-xs text-gray-500">스캔한 칸</dt>
                  <dd className="mt-0.5 font-semibold tabular-nums text-gray-900">
                    {progress.done} / {progress.total} 칸
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-gray-500">소요 시간</dt>
                  <dd className="mt-0.5 font-semibold tabular-nums text-gray-900">
                    {timeline.startedAt !== null && timeline.finishedAt !== null
                      ? formatDuration(timeline.finishedAt - timeline.startedAt)
                      : '—'}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-gray-500">문제 도서</dt>
                  <dd className="mt-0.5 font-semibold tabular-nums text-gray-900">
                    <Link
                      to="/admin/book-shelf"
                      className="inline-flex items-center gap-0.5 rounded-sm text-primary-700 underline-offset-2 hover:underline"
                    >
                      {issues}권
                      <ChevronRight aria-hidden="true" className="size-3.5" />
                    </Link>
                  </dd>
                </div>
              </dl>
            ) : (
              <p className="mt-1 text-sm text-gray-600">
                아직 이번 세션에서 스캔하지 않았습니다. 스캔을 시작하면 칸별로 결과가 반영됩니다.
              </p>
            )}
            {hasLastScan && timeline.finishedAt !== null && (
              <p className="mt-3 text-xs text-gray-500">{formatClock(timeline.finishedAt)} 완료</p>
            )}
          </div>
        )}

        {/* 스캔 경로: 칸별 완료 · 진행 중 · 대기 */}
        {locations.length > 0 && (
          <ol aria-label="스캔 경로" className="flex flex-wrap items-center gap-1.5">
            {locations.map((location, index) => {
              const done = progress !== undefined && index < progress.done;
              const current = robotStatus === 'scanning' && progress?.currentLocation === location;
              return (
                <li key={location} className="flex items-center gap-1.5">
                  {index > 0 && <span aria-hidden="true" className="h-px w-3 bg-gray-300 sm:w-5" />}
                  <span
                    className={cn(
                      'inline-flex h-7 items-center gap-1 rounded-full border px-2.5 text-xs font-medium tabular-nums',
                      current
                        ? 'border-primary-300 bg-primary-50 text-primary-800'
                        : done
                          ? 'border-available-border bg-available-bg text-available-fg'
                          : 'border-gray-200 bg-white text-gray-500',
                    )}
                  >
                    {done && <Check aria-hidden="true" className="size-3.5" />}
                    {current && (
                      <span
                        aria-hidden="true"
                        className="size-1.5 animate-pulse rounded-full bg-primary-600 motion-reduce:animate-none"
                      />
                    )}
                    {location}
                    <span className="sr-only">
                      {current ? ' 스캔 중' : done ? ' 완료' : ' 대기'}
                    </span>
                  </span>
                </li>
              );
            })}
          </ol>
        )}

        <div className="mt-auto flex flex-wrap items-center gap-2">
          <Button
            leftIcon={<Play />}
            onClick={handleStartScan}
            disabled={isScanning}
            loading={startMutation.isPending}
            loadingLabel="스캔 시작 중"
          >
            스캔 시작
          </Button>
          <Button
            variant="secondary"
            leftIcon={<Square fill="currentColor" />}
            onClick={handleStopScan}
            disabled={!isScanning || stopMutation.isPending}
          >
            스캔 중지
          </Button>
          <p aria-live="polite" className="ml-auto text-sm text-gray-500">
            {scanStatus}
          </p>
        </div>
      </div>
    </Card>
  );
};

export default ScanControls;

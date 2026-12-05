import { Library } from 'lucide-react';
import { BOOK_STATUS_META } from '@/shared/lib/bookStatus';
import { cn } from '@/shared/lib/cn';
import { Card, Skeleton, badgeDotClass } from '@/shared/ui';
import { STATUS_ORDER, percent, type StatusCounts } from '@/features/shelf/lib/shelfStatus';

interface KpiCardsProps {
  counts: StatusCounts;
  /** 로봇 구역 도서 수 */
  total: number;
  /** 전체 소장 도서 수 */
  catalogTotal: number;
  loading?: boolean;
}

/** 대시보드 KPI: 로봇 구역 전체 + 상태별 권수·비율 */
export function KpiCards({ counts, total, catalogTotal, loading = false }: KpiCardsProps) {
  return (
    <ul
      aria-label="로봇 구역 도서 현황"
      aria-busy={loading || undefined}
      className="grid grid-cols-2 gap-3 md:grid-cols-4 lg:gap-4 xl:grid-cols-5"
    >
      <li className="col-span-2 md:col-span-4 xl:col-span-1">
        <Card className="flex h-full flex-col gap-3">
          <p className="flex items-center gap-1.5 text-sm font-medium text-gray-600">
            <Library aria-hidden="true" className="size-4 text-gray-400" />
            로봇 구역 전체
          </p>
          {loading ? (
            <Skeleton className="h-8 w-20" />
          ) : (
            <p className="text-3xl font-bold tracking-tight tabular-nums text-gray-900">
              {total}
              <span className="ml-1 text-base font-medium text-gray-500">권</span>
            </p>
          )}
          {/* 상태 분포 막대 (장식, 수치는 옆 카드에 있음) */}
          <div
            aria-hidden="true"
            className="mt-auto flex h-1.5 overflow-hidden rounded-full bg-gray-100"
          >
            {!loading &&
              STATUS_ORDER.map((status) => (
                <span
                  key={status}
                  className={badgeDotClass(BOOK_STATUS_META[status].tone)}
                  style={{ width: `${(counts[status] / Math.max(total, 1)) * 100}%` }}
                />
              ))}
          </div>
          <p className="text-xs text-gray-500">
            전체 소장 {catalogTotal.toLocaleString('ko-KR')}권 중 스캔 대상
          </p>
        </Card>
      </li>
      {STATUS_ORDER.map((status) => {
        const meta = BOOK_STATUS_META[status];
        const value = counts[status];
        const pct = percent(value, total);
        return (
          <li key={status}>
            <Card className="flex h-full flex-col gap-3">
              <p className="flex items-center gap-2 text-sm font-medium text-gray-600">
                <span
                  aria-hidden="true"
                  className={cn('size-2 rounded-full', badgeDotClass(meta.tone))}
                />
                {meta.label}
              </p>
              {loading ? (
                <Skeleton className="h-8 w-16" />
              ) : (
                <p className="flex items-baseline gap-2">
                  <span
                    className="text-3xl font-bold tracking-tight tabular-nums text-gray-900"
                    data-testid={`kpi-${status}`}
                  >
                    {value}
                  </span>
                  <span className="text-sm font-medium tabular-nums text-gray-500">{pct}%</span>
                </p>
              )}
              <div
                aria-hidden="true"
                className="mt-auto h-1.5 overflow-hidden rounded-full bg-gray-100"
              >
                <span
                  className={cn('block h-full rounded-full', badgeDotClass(meta.tone))}
                  style={{ width: `${loading ? 0 : pct}%` }}
                />
              </div>
              <p className="text-xs text-gray-500">{meta.description}</p>
            </Card>
          </li>
        );
      })}
    </ul>
  );
}

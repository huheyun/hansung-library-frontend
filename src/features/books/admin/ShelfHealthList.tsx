import { Link } from 'react-router-dom';
import { ChevronRight, LayoutGrid } from 'lucide-react';
import { BOOK_STATUS_META } from '@/shared/lib/bookStatus';
import { cn } from '@/shared/lib/cn';
import { Card, CardHeader, Skeleton, badgeDotClass } from '@/shared/ui';
import { STATUS_ORDER, percent, type ShelfGroup } from '@/features/shelf/lib/shelfStatus';

interface ShelfHealthListProps {
  shelves: ShelfGroup[];
  /** 지금 스캔 중인 칸 */
  currentLocation: string | null;
  loading?: boolean;
  className?: string;
}

/** 칸별 정상 비율 요약 (대시보드) */
export function ShelfHealthList({
  shelves,
  currentLocation,
  loading = false,
  className,
}: ShelfHealthListProps) {
  return (
    <Card className={className}>
      <CardHeader
        as="h2"
        icon={<LayoutGrid />}
        title="칸별 상태"
        description="막대는 칸의 상태 분포, 숫자는 제자리에 있는 책의 비율"
        action={
          <Link
            to="/admin/book-shelf"
            className="inline-flex items-center gap-0.5 rounded-sm text-sm font-medium text-primary-700 hover:underline"
          >
            서가 보기
            <ChevronRight aria-hidden="true" className="size-4" />
          </Link>
        }
      />
      {loading ? (
        <div className="flex flex-col gap-4" aria-hidden="true">
          {Array.from({ length: 4 }, (_, i) => (
            <Skeleton key={i} className="h-9" />
          ))}
        </div>
      ) : (
        <ul className="flex flex-col divide-y divide-gray-100">
          {shelves.map(({ location, books, counts }) => {
            const ok = percent(counts.available, books.length);
            const issues = books.length - counts.available;
            const scanning = currentLocation === location;
            return (
              <li key={location} className="flex flex-col gap-2 py-3 first:pt-0 last:pb-0">
                <div className="flex items-baseline justify-between gap-3 text-sm">
                  <span className="font-medium text-gray-900">
                    {location}
                    {scanning && (
                      <span className="ml-2 text-xs font-medium text-primary-700">스캔 중</span>
                    )}
                  </span>
                  <span className="tabular-nums text-gray-500">
                    {issues > 0 ? (
                      <span className="mr-2 text-missing-fg">문제 {issues}권</span>
                    ) : null}
                    <span className="text-gray-500">제자리 </span>
                    <span className="font-semibold text-gray-900">{ok}%</span>
                  </span>
                </div>
                <div
                  className={cn(
                    'flex h-2 overflow-hidden rounded-full bg-gray-100',
                    scanning && 'ring-2 ring-primary-200',
                  )}
                  role="img"
                  aria-label={`${location}: ${STATUS_ORDER.map((s) => `${BOOK_STATUS_META[s].label} ${counts[s]}권`).join(', ')}`}
                >
                  {STATUS_ORDER.map((status) => (
                    <span
                      key={status}
                      className={cn(
                        'h-full transition-[width] duration-500',
                        badgeDotClass(BOOK_STATUS_META[status].tone),
                      )}
                      style={{ width: `${(counts[status] / Math.max(books.length, 1)) * 100}%` }}
                    />
                  ))}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </Card>
  );
}

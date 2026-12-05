import { useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  ChevronRight,
  Home,
  LayoutGrid,
  Library,
  MessageCircle,
  RotateCw,
  type LucideIcon,
} from 'lucide-react';
import { Button, Card, CardHeader, EmptyState, PageHeader } from '@/shared/ui';
import { useToast } from '@/shared/ui/toast';
import ScanControls from '@/features/scan/components/ScanControls';
import { useRobotStatusQuery, SCANNING_POLL_MS } from '@/features/scan/api/queries';
import { countByStatus, groupByLocation, robotZoneBooks } from '@/features/shelf/lib/shelfStatus';
import { useBooksQuery } from '../api/queries';
import { AdminSearch } from '../admin/AdminSearch';
import { KpiCards } from '../admin/KpiCards';
import { ShelfHealthList } from '../admin/ShelfHealthList';

interface QuickLink {
  to: string;
  label: string;
  description: string;
  icon: LucideIcon;
}

const QUICK_LINKS: readonly QuickLink[] = [
  {
    to: '/admin/book-shelf',
    label: '서가 상태',
    description: '칸별 책 위치와 오류',
    icon: LayoutGrid,
  },
  { to: '/admin/books', label: '도서 목록', description: '전체 소장 도서 표', icon: Library },
  { to: '/chat', label: '상상챗', description: '도서 추천 챗봇', icon: MessageCircle },
  { to: '/', label: '사용자 화면', description: '이용자 검색 홈', icon: Home },
];

/**
 * 관리자 대시보드
 * - KPI: 로봇 구역 도서 상태별 권수·비율
 * - 로봇 스캔 카드(시작/중지, 진행률, 마지막 스캔 요약) + 칸별 상태
 * - 도서 검색(입력 즉시) + 바로가기
 * 인증은 ProtectedRoute 가 처리한다.
 */
const AdminHome = () => {
  const toast = useToast();
  const { data: robot } = useRobotStatusQuery();
  const isScanning = robot?.status === 'scanning';
  const {
    data: books,
    isPending,
    isError,
    isFetching,
    refetch,
  } = useBooksQuery({
    refetchInterval: isScanning ? SCANNING_POLL_MS * 2 : false,
  });

  const zone = useMemo(() => robotZoneBooks(books ?? []), [books]);
  const counts = useMemo(() => countByStatus(zone), [zone]);
  const shelves = useMemo(() => groupByLocation(zone), [zone]);

  useEffect(() => {
    if (isError) toast.error('도서 목록을 불러오는데 실패했습니다.');
  }, [isError, toast]);

  // 불러오기 실패를 '로봇 구역이 비어 있음(0권)'처럼 보이지 않게, 데이터가 없으면 KPI·칸별 상태 대신 오류를 보여준다
  const loadFailed = isError && !books;
  const loadError = (
    <Card>
      <EmptyState
        tone="error"
        icon={<LayoutGrid />}
        title="도서 현황을 불러오지 못했습니다."
        description="네트워크 상태를 확인한 뒤 다시 시도해 주세요."
        action={
          <Button
            variant="secondary"
            leftIcon={<RotateCw />}
            loading={isFetching}
            onClick={() => void refetch()}
          >
            다시 시도
          </Button>
        }
      />
    </Card>
  );

  return (
    <div className="flex flex-col gap-6 lg:gap-8">
      <PageHeader
        className="mb-0 lg:mb-0"
        title="대시보드"
        description="로봇 스캔 구역의 도서 상태와 스캔 진행을 한눈에 확인합니다."
      />

      {loadFailed ? (
        loadError
      ) : (
        <KpiCards
          counts={counts}
          total={zone.length}
          catalogTotal={books?.length ?? 0}
          loading={isPending}
        />
      )}

      <div className="grid items-start gap-4 lg:gap-6 xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        {/* 1280px 미만은 한 열(로봇 → 칸별 상태 → 검색 → 바로가기), 이상은 두 열 */}
        <div className="contents min-w-0 xl:flex xl:flex-col xl:gap-6">
          <ScanControls className="order-1" />
          <AdminSearch className="order-3" />
        </div>
        <div className="contents min-w-0 xl:flex xl:flex-col xl:gap-6">
          {!loadFailed && (
            <ShelfHealthList
              className="order-2"
              shelves={shelves}
              currentLocation={isScanning ? (robot?.progress?.currentLocation ?? null) : null}
              loading={isPending}
            />
          )}
          <Card className="order-4">
            <CardHeader as="h2" title="바로가기" />
            <ul className="-mx-2 grid gap-1 md:grid-cols-2 xl:grid-cols-1">
              {QUICK_LINKS.map(({ to, label, description, icon: Icon }) => (
                <li key={to}>
                  <Link
                    to={to}
                    className="group flex items-center gap-3 rounded-lg px-2 py-2.5 transition-colors hover:bg-gray-50"
                  >
                    <span
                      aria-hidden="true"
                      className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-gray-100 text-gray-600 group-hover:bg-primary-50 group-hover:text-primary-700"
                    >
                      <Icon className="size-[1.125rem]" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-medium text-gray-900">{label}</span>
                      <span className="block truncate text-xs text-gray-500">{description}</span>
                    </span>
                    <ChevronRight aria-hidden="true" className="size-4 text-gray-400" />
                  </Link>
                </li>
              ))}
            </ul>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default AdminHome;

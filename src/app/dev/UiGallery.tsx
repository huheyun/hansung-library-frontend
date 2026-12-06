import { useState } from 'react';
import { BookOpen, Inbox, Plus, Search as SearchIcon, Trash2 } from 'lucide-react';
import { BOOK_STATUSES, type BookStatus } from '@/shared/api/types';
import { generalBooks } from '@/mocks/fixtures/books.general';
import {
  Badge,
  BookCover,
  BookStatusBadge,
  Button,
  Card,
  CardHeader,
  Dialog,
  EmptyState,
  IconButton,
  Input,
  Kbd,
  PageHeader,
  SearchInput,
  SegmentedControl,
  Sheet,
  Skeleton,
  SkeletonText,
  Spinner,
  Textarea,
  Tooltip,
  useToast,
} from '@/shared/ui';

/**
 * 개발 전용 UI 갤러리 (/dev/ui, 개발 서버에서만 라우트가 생긴다)
 * 공용 컴포넌트의 모양·상태를 한 화면에서 확인한다.
 */
export default function UiGallery() {
  const toast = useToast();
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<'all' | BookStatus>('all');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [memo, setMemo] = useState('');
  const covers = [0, 25, 41, 55, 70, 86, 101, 111, 120].map((i) => generalBooks[i]);

  return (
    <div className="container-page py-10">
      <PageHeader
        eyebrow="디자인 시스템"
        title="UI 갤러리"
        description="공용 컴포넌트 모음 (개발 전용)"
        actions={
          <>
            <Button variant="secondary" onClick={() => setSheetOpen(true)}>
              시트 열기
            </Button>
            <Button onClick={() => setDialogOpen(true)}>대화상자 열기</Button>
          </>
        }
      />

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader title="Button" description="primary · secondary · ghost · danger" />
          <div className="flex flex-wrap items-center gap-2">
            <Button leftIcon={<Plus />}>추가</Button>
            <Button variant="secondary">취소</Button>
            <Button variant="ghost">더 보기</Button>
            <Button variant="danger" leftIcon={<Trash2 />}>
              삭제
            </Button>
            <Button loading>저장</Button>
            <Button size="sm">작게</Button>
            <Button size="lg">크게</Button>
            <Button disabled>비활성</Button>
          </div>
          <div className="mt-4 flex items-center gap-1">
            <IconButton aria-label="검색" icon={<SearchIcon />} showTooltip />
            <IconButton aria-label="추가" icon={<Plus />} variant="secondary" showTooltip />
            <IconButton aria-label="삭제" icon={<Trash2 />} variant="danger" />
            <Tooltip content="키보드로 포커스해도 보여요">
              <Button variant="ghost" size="sm">
                툴팁
              </Button>
            </Tooltip>
            <span className="ml-2 text-sm text-gray-500">
              단축키 <Kbd>/</Kbd> <Kbd>Enter</Kbd>
            </span>
          </div>
        </Card>

        <Card>
          <CardHeader title="Badge" description="도서 상태 · 톤" />
          <div className="flex flex-wrap gap-2">
            {BOOK_STATUSES.map((s) => (
              <BookStatusBadge key={s} status={s} />
            ))}
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            {BOOK_STATUSES.map((s) => (
              <BookStatusBadge key={s} status={s} variant="dot" size="sm" />
            ))}
            <Badge tone="primary">신착</Badge>
            <Badge>일반</Badge>
          </div>
        </Card>

        <Card>
          <CardHeader title="Input" />
          <div className="flex flex-col gap-4">
            <SearchInput
              aria-label="도서 검색"
              placeholder="제목, 저자, 초성(ㄷㅁㅇ)으로 검색"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onClear={() => setQuery('')}
              loading={query.length > 0}
            />
            <Input
              label="관리자 코드"
              placeholder="4자리 숫자"
              hint="데모 코드는 화면에 표시됩니다."
            />
            <Input label="오류 예시" defaultValue="12" error="잘못된 관리자 코드입니다." />
            <Textarea
              label="자동 높이"
              autoResize
              value={memo}
              onChange={(e) => setMemo(e.target.value)}
              placeholder="여러 줄을 입력해 보세요"
            />
          </div>
        </Card>

        <Card>
          <CardHeader title="SegmentedControl" />
          <SegmentedControl
            aria-label="상태 필터"
            value={filter}
            onChange={setFilter}
            options={[
              { value: 'all', label: '전체', count: 154 },
              { value: 'available', label: '책 있음', count: 120, tone: 'available' },
              { value: 'not-available', label: '책 없음', count: 22, tone: 'missing' },
              { value: 'misplaced', label: '순서 바뀜', count: 8, tone: 'misplaced' },
              { value: 'wrong-location', label: '위치 잘못됨', count: 4, tone: 'wrong-location' },
            ]}
          />
          <div className="mt-6 flex items-center gap-4">
            <Skeleton shape="circle" className="size-10" />
            <SkeletonText lines={2} className="flex-1" />
            <Spinner label="불러오는 중" className="text-primary-700" />
          </div>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader title="BookCover" description="KDC 분류 색 · 크기 xs/sm/md/lg" />
          <div className="flex flex-wrap items-end gap-4">
            {covers.map((b) => (
              <BookCover key={b.barcode} title={b.title} author={b.author} kdc={b.kdc} size="md" />
            ))}
          </div>
          <div className="mt-4 flex items-end gap-3">
            <BookCover title="데미안" author="헤르만 헤세" kdc="853" size="lg" />
            <BookCover title="데미안" kdc="853" size="sm" />
            <BookCover title="데미안" kdc="853" size="xs" />
            <BookCover title="분류 없음" size="sm" />
          </div>
        </Card>

        <Card padding="none">
          <EmptyState
            icon={<Inbox />}
            title="검색 결과가 없어요"
            description="다른 검색어나 초성으로 찾아보세요."
            action={<Button variant="secondary">검색어 지우기</Button>}
          />
        </Card>
        <Card padding="none">
          <EmptyState
            tone="error"
            icon={<BookOpen />}
            title="불러오지 못했어요"
            action={
              <Button onClick={() => toast.error('다시 시도했지만 실패했습니다.')}>
                다시 시도
              </Button>
            }
          />
        </Card>
      </div>

      <div className="mt-6 flex flex-wrap gap-2">
        <Button variant="secondary" onClick={() => toast.success('저장했습니다.')}>
          성공 토스트
        </Button>
        <Button variant="secondary" onClick={() => toast.info('스캔을 시작했습니다.')}>
          안내 토스트
        </Button>
        <Button variant="secondary" onClick={() => toast.warning('검색어를 입력하세요.')}>
          경고 토스트
        </Button>
      </div>

      <Dialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        title="안내를 취소할까요?"
        description="로봇이 이동 중인 안내가 중단됩니다."
        footer={
          <>
            <Button variant="secondary" onClick={() => setDialogOpen(false)}>
              계속 안내
            </Button>
            <Button variant="danger" onClick={() => setDialogOpen(false)}>
              안내 취소
            </Button>
          </>
        }
      />
      <Sheet
        open={sheetOpen}
        onOpenChange={setSheetOpen}
        title="데미안"
        description="헤르만 헤세 · 민음사 · 2000"
        footer={<Button onClick={() => setSheetOpen(false)}>로봇 안내 요청</Button>}
      >
        <div className="flex gap-4">
          <BookCover title="데미안" author="헤르만 헤세" kdc="853" size="md" />
          <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
            <dt className="text-gray-500">위치</dt>
            <dd>3F-C-4</dd>
            <dt className="text-gray-500">청구기호</dt>
            <dd>853 헤12ㄷ</dd>
            <dt className="text-gray-500">상태</dt>
            <dd>
              <BookStatusBadge status="available" />
            </dd>
          </dl>
        </div>
      </Sheet>
    </div>
  );
}

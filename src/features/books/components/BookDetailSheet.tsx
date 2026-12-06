import { useRef, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Bot, MapPin, Navigation, Search, X } from 'lucide-react';
import type { Book, BookStatus, ChatBookRef } from '@/shared/api';
import { BOOK_STATUS_META, resolveBookStatus } from '@/shared/lib/bookStatus';
import { KDC_CLASS_NAMES, kdcMainClass } from '@/shared/lib/categories';
import { formatLocation, isRobotZoneLocation } from '@/shared/lib/zones';
import {
  Badge,
  BookCover,
  BookStatusBadge,
  Button,
  Sheet,
  Spinner,
  buttonVariants,
} from '@/shared/ui';
import { useRobotGuide } from '../hooks/useRobotGuide';

/** 상세 시트가 받는 도서 정보: 검색·서가의 Book 과 챗봇 추천의 ChatBookRef 를 모두 받는다 */
export type BookDetailData = ChatBookRef &
  Partial<Pick<Book, 'position' | 'loanCount' | 'available' | 'misplaced' | 'wrong-location'>>;

/**
 * - user: 이용자 화면(홈 검색·상상챗). 이용자 관점 상태 문구 + '로봇으로 위치 안내'
 * - admin: 관리자 화면(대시보드·서가·도서 목록). 관리 상태 라벨 + 칸 안 순서·로봇 구역 표시
 */
export type BookDetailMode = 'user' | 'admin';

interface BookDetailSheetProps {
  book: BookDetailData | null;
  onClose: () => void;
  mode?: BookDetailMode;
  /** 하단에 '검색에서 보기' 링크(/?q=제목)를 함께 둔다 (검색 화면 밖에서 열 때) */
  searchLink?: boolean;
}

/** 이용자 관점 상태 문구 (일반 서가에서 '책 없음'은 대출 중이라는 뜻) */
const USER_STATUS: Record<BookStatus, { label: string; description: string }> = {
  available: { label: '서가에 있음', description: '지금 서가에서 찾을 수 있어요' },
  'not-available': { label: '지금은 서가에 없음', description: '대출 중이거나 정리 중이에요' },
  misplaced: { label: '정리 중', description: '같은 칸 안에서 정리 중이에요' },
  'wrong-location': { label: '정리 중', description: '제자리로 옮기는 중이에요' },
};

function MetaRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-4 py-2.5">
      <dt className="shrink-0 text-sm text-gray-500">{label}</dt>
      <dd className="min-w-0 text-right text-sm font-medium break-keep text-gray-900">
        {children}
      </dd>
    </div>
  );
}

function BookDetailBody({
  book,
  mode,
  children,
}: {
  book: BookDetailData;
  mode: BookDetailMode;
  children?: ReactNode;
}) {
  const status = resolveBookStatus(book);
  const statusText = status && (mode === 'user' ? USER_STATUS[status] : BOOK_STATUS_META[status]);
  const mainClass = kdcMainClass(book.kdc);
  const categoryLabel = book.category ?? (mainClass ? KDC_CLASS_NAMES[mainClass] : undefined);
  const robotZone = isRobotZoneLocation(book.location);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-end gap-5 rounded-xl bg-gray-50 p-5">
        <BookCover
          title={book.title}
          author={book.author}
          kdc={book.kdc}
          imageUrl={book.image_url}
          size="lg"
          decorative
          className="shadow-md max-sm:w-28"
        />
        <div className="flex min-w-0 flex-col gap-3 pb-1">
          {status && (
            <BookStatusBadge
              status={status}
              label={mode === 'user' ? USER_STATUS[status].label : undefined}
              className="self-start"
            />
          )}
          {statusText && <p className="text-sm text-gray-600">{statusText.description}</p>}
          {mode === 'admin' && robotZone && (
            <Badge tone="primary" icon={<Bot />} className="self-start">
              로봇 스캔 구역
            </Badge>
          )}
          <div>
            <p className="text-xs font-medium text-gray-500">서가 위치</p>
            <p className="mt-0.5 flex items-center gap-1.5 text-2xl font-bold tracking-tight text-primary-800">
              <MapPin aria-hidden="true" className="size-5" />
              {book.location}
            </p>
            <p className="mt-0.5 text-xs text-gray-500">{formatLocation(book.location)}</p>
          </div>
        </div>
      </div>

      {children}

      {book.reason && (
        <div className="rounded-xl bg-primary-50 px-4 py-3 text-sm text-primary-900">
          <p className="font-semibold">상상부기의 추천 이유</p>
          <p className="mt-1">{book.reason}</p>
        </div>
      )}

      <section aria-labelledby="book-meta-title">
        <h3 id="book-meta-title" className="text-sm font-semibold text-gray-900">
          도서 정보
        </h3>
        <dl className="mt-1 divide-y divide-gray-100">
          <MetaRow label="저자">{book.author}</MetaRow>
          {book.publisher && <MetaRow label="출판사">{book.publisher}</MetaRow>}
          {book.year && <MetaRow label="출판 연도">{book.year}년</MetaRow>}
          {categoryLabel && (
            <MetaRow label="분류">
              {categoryLabel}
              {book.kdc && <span className="ml-1.5 text-gray-500">KDC {book.kdc}</span>}
            </MetaRow>
          )}
          {mode === 'admin' && book.position !== undefined && (
            <MetaRow label="칸 안 순서">{book.position}번째</MetaRow>
          )}
          {book.call_number && <MetaRow label="청구기호">{book.call_number}</MetaRow>}
          <MetaRow label={mode === 'admin' ? '바코드' : '등록번호'}>
            <span className="font-mono">{book.barcode}</span>
          </MetaRow>
          {book.loanCount !== undefined && (
            <MetaRow label="누적 대출">{book.loanCount.toLocaleString('ko-KR')}회</MetaRow>
          )}
        </dl>
      </section>
    </div>
  );
}

function SearchLink({ title }: { title: string }) {
  return (
    <Link
      to={`/?q=${encodeURIComponent(title)}`}
      className={buttonVariants({ variant: 'secondary', size: 'lg', fullWidth: true })}
    >
      <Search aria-hidden="true" />
      검색에서 보기
    </Link>
  );
}

/** 이용자용: 로봇 위치 안내 포함. 마운트된 동안만 안내가 유지되고 닫히면(언마운트) 취소된다 */
function UserBookDetailSheet({
  book,
  onClose,
  searchLink,
}: {
  book: BookDetailData;
  onClose: () => void;
  searchLink: boolean;
}) {
  const guide = useRobotGuide(book);
  const guideButtonRef = useRef<HTMLButtonElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const guiding = guide.state === 'guiding' || guide.state === 'cancelling';
  // 서가에 없는 책은 로봇이 빈 칸으로 안내하게 되므로 안내를 막는다 (진행 중인 안내는 취소할 수 있게 둔다)
  const notOnShelf = resolveBookStatus(book) === 'not-available' && !guiding;

  return (
    <Sheet
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      title={book.title}
      description={book.author}
      initialFocusRef={notOnShelf ? closeButtonRef : guideButtonRef}
      footer={
        <div className="flex w-full flex-col gap-2">
          {notOnShelf ? (
            <>
              <p className="flex items-start gap-2 rounded-lg bg-gray-50 px-3 py-2.5 text-sm text-gray-600">
                <Navigation aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-gray-400" />
                지금은 서가에 없는 책이라 로봇 위치 안내를 할 수 없어요.
              </p>
              {searchLink && <SearchLink title={book.title} />}
              <Button
                ref={closeButtonRef}
                variant="secondary"
                size="lg"
                fullWidth
                onClick={onClose}
              >
                닫기
              </Button>
            </>
          ) : guiding ? (
            <Button
              ref={guideButtonRef}
              variant="secondary"
              size="lg"
              fullWidth
              leftIcon={<X />}
              loading={guide.state === 'cancelling'}
              loadingLabel="안내 취소 중"
              onClick={() => void guide.cancel()}
            >
              안내 취소
            </Button>
          ) : (
            <Button
              ref={guideButtonRef}
              size="lg"
              fullWidth
              leftIcon={<Navigation />}
              loading={guide.state === 'requesting'}
              loadingLabel="안내 요청 중"
              onClick={() => void guide.start()}
            >
              로봇으로 위치 안내
            </Button>
          )}
          {searchLink && !notOnShelf && <SearchLink title={book.title} />}
        </div>
      }
    >
      <BookDetailBody book={book} mode="user">
        <div aria-live="polite" className="empty:hidden">
          {guiding && (
            <div className="flex items-start gap-3 rounded-xl border border-primary-100 bg-primary-50 p-4 text-primary-900">
              <span className="relative mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-full bg-primary-800 text-white">
                <Bot aria-hidden="true" className="size-4" />
              </span>
              <div className="min-w-0">
                <p className="font-semibold">로봇이 안내하고 있어요</p>
                <p className="mt-0.5 text-sm text-primary-700">
                  {book.location} 서가로 이동 중입니다. 로봇을 따라가 주세요.
                </p>
              </div>
            </div>
          )}
          {guide.state === 'requesting' && (
            <p className="flex items-center gap-2 text-sm text-gray-600">
              <Spinner size="sm" />
              로봇을 부르는 중…
            </p>
          )}
        </div>
      </BookDetailBody>
    </Sheet>
  );
}

/**
 * 공용 도서 상세 시트 (홈 검색 · 상상챗 추천 · 관리자 대시보드/서가/도서 목록)
 * book 이 null 이면 닫힌다. 다른 책으로 바뀌면 key 로 다시 마운트해 진행 중인 안내를 정리한다.
 */
export function BookDetailSheet({
  book,
  onClose,
  mode = 'user',
  searchLink = false,
}: BookDetailSheetProps) {
  if (!book) return <Sheet open={false} onOpenChange={onClose} title="" />;

  if (mode === 'user') {
    return (
      <UserBookDetailSheet
        key={book.barcode}
        book={book}
        onClose={onClose}
        searchLink={searchLink}
      />
    );
  }

  return (
    <Sheet
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      title={book.title}
      description={book.author}
      footer={
        <div className="flex w-full flex-col gap-2">
          {searchLink && <SearchLink title={book.title} />}
          <Button variant="secondary" size="lg" fullWidth onClick={onClose}>
            닫기
          </Button>
        </div>
      }
    >
      <BookDetailBody book={book} mode="admin" />
    </Sheet>
  );
}

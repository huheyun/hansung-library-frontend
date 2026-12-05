import { useRef, type ReactNode } from 'react';
import { Bot, MapPin, Navigation, X } from 'lucide-react';
import type { Book } from '@/shared/api';
import { getBookStatus, BOOK_STATUS_META } from '@/shared/lib/bookStatus';
import { KDC_CLASS_NAMES, kdcMainClass } from '@/shared/lib/categories';
import { BookCover, BookStatusBadge, Button, Sheet, Spinner } from '@/shared/ui';
import { useRobotGuide } from '../hooks/useRobotGuide';

interface BookDetailSheetProps {
  book: Book;
  onClose: () => void;
}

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

/**
 * 도서 상세 시트: 표지 · 서지 정보 · 서가 위치 · 상태 · 로봇 위치 안내
 * 선택된 책이 있을 때만 마운트한다. 시트를 닫으면(언마운트) 진행 중인 안내는 취소된다.
 */
export function BookDetailSheet({ book, onClose }: BookDetailSheetProps) {
  const guide = useRobotGuide(book);
  const guideButtonRef = useRef<HTMLButtonElement>(null);
  const status = book.status ?? getBookStatus(book);
  const meta = BOOK_STATUS_META[status];
  const mainClass = kdcMainClass(book.kdc);
  const guiding = guide.state === 'guiding' || guide.state === 'cancelling';

  return (
    <Sheet
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      title={book.title}
      description={book.author}
      initialFocusRef={guideButtonRef}
      footer={
        guiding ? (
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
        )
      }
    >
      <div className="flex flex-col gap-6">
        <div className="flex items-end gap-5 rounded-xl bg-gray-50 p-5">
          <BookCover
            title={book.title}
            author={book.author}
            kdc={book.kdc}
            imageUrl={book.image_url}
            size="lg"
            decorative
            className="shadow-md max-sm:w-32"
          />
          <div className="flex min-w-0 flex-col gap-3 pb-1">
            <BookStatusBadge status={status} className="self-start" />
            <p className="text-sm text-gray-600">{meta.description}</p>
            <div>
              <p className="text-xs font-medium text-gray-500">서가 위치</p>
              <p className="mt-0.5 flex items-center gap-1.5 text-2xl font-bold tracking-tight text-primary-800">
                <MapPin aria-hidden="true" className="size-5" />
                {book.location}
              </p>
            </div>
          </div>
        </div>

        <div aria-live="polite">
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

        <section aria-labelledby="book-meta-title">
          <h3 id="book-meta-title" className="text-sm font-semibold text-gray-900">
            도서 정보
          </h3>
          <dl className="mt-1 divide-y divide-gray-100">
            {book.publisher && <MetaRow label="출판사">{book.publisher}</MetaRow>}
            {book.year && <MetaRow label="출판 연도">{book.year}년</MetaRow>}
            {(book.category || mainClass) && (
              <MetaRow label="분류">
                {book.category ?? KDC_CLASS_NAMES[mainClass ?? ''] ?? ''}
                {book.kdc && <span className="ml-1.5 text-gray-500">KDC {book.kdc}</span>}
              </MetaRow>
            )}
            {book.call_number && <MetaRow label="청구기호">{book.call_number}</MetaRow>}
            <MetaRow label="등록번호">
              <span className="font-mono">{book.barcode}</span>
            </MetaRow>
            {book.loanCount !== undefined && (
              <MetaRow label="누적 대출">{book.loanCount.toLocaleString('ko-KR')}회</MetaRow>
            )}
          </dl>
        </section>
      </div>
    </Sheet>
  );
}

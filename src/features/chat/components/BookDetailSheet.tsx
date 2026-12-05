import { Link } from 'react-router-dom';
import { MapPin, Search } from 'lucide-react';
import type { BookStatus, ChatBookRef } from '@/shared/api/types';
import { BookCover, BookStatusBadge, Sheet, buttonVariants } from '@/shared/ui';

/** 이용자 관점 상태 문구 (일반 서가에서 '책 없음'은 대출 중이라는 뜻) */
const STATUS_LABELS: Partial<Record<BookStatus, string>> = {
  available: '서가에 있음',
  'not-available': '지금은 서가에 없음',
  misplaced: '정리 중',
  'wrong-location': '정리 중',
};

interface BookDetailSheetProps {
  book: ChatBookRef | null;
  onClose: () => void;
}

/** 챗봇이 추천한 도서의 간단한 상세 (공용 Sheet 사용) */
export function BookDetailSheet({ book, onClose }: BookDetailSheetProps) {
  const meta = book
    ? [
        ['저자', book.author],
        ['출판', [book.publisher, book.year].filter(Boolean).join(' · ')],
        ['분류', [book.category, book.kdc && `KDC ${book.kdc}`].filter(Boolean).join(' · ')],
        ['청구기호', book.call_number],
      ].filter((row): row is [string, string] => Boolean(row[1]))
    : [];

  return (
    <Sheet
      open={book !== null}
      onOpenChange={(open) => !open && onClose()}
      title={book?.title ?? ''}
      description="상상부기가 추천한 도서"
      footer={
        book && (
          <Link
            to={`/?q=${encodeURIComponent(book.title)}`}
            className={buttonVariants({ variant: 'secondary' })}
          >
            <Search aria-hidden="true" />
            검색에서 보기
          </Link>
        )
      }
    >
      {book && (
        <div className="flex flex-col gap-6">
          <div className="flex items-start gap-5">
            <BookCover
              title={book.title}
              author={book.author}
              kdc={book.kdc}
              imageUrl={book.image_url}
              size="md"
            />
            <div className="flex min-w-0 flex-col gap-3 pt-1">
              <div className="flex flex-col gap-1">
                <span className="text-xs font-medium text-gray-500">서가 위치</span>
                <span className="inline-flex items-center gap-1.5 text-lg font-semibold text-gray-900">
                  <MapPin aria-hidden="true" className="size-5 text-primary-700" />
                  {book.location}
                </span>
              </div>
              {book.status && (
                <BookStatusBadge
                  status={book.status}
                  label={STATUS_LABELS[book.status]}
                  className="self-start"
                />
              )}
            </div>
          </div>

          {book.reason && (
            <p className="rounded-xl bg-primary-50 px-4 py-3 text-sm text-primary-900">
              {book.reason}
            </p>
          )}

          <dl className="grid grid-cols-[5rem_1fr] gap-x-4 gap-y-2.5 text-sm">
            {meta.map(([label, value]) => (
              <div key={label} className="contents">
                <dt className="text-gray-500">{label}</dt>
                <dd className="min-w-0 text-gray-800">{value}</dd>
              </div>
            ))}
          </dl>
        </div>
      )}
    </Sheet>
  );
}

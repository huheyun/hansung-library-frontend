import type { ReactNode } from 'react';
import { Bot } from 'lucide-react';
import type { Book } from '@/shared/api';
import { BOOK_STATUS_META, getBookStatus } from '@/shared/lib/bookStatus';
import { formatLocation, isRobotZoneLocation } from '@/shared/lib/zones';
import { Badge, BookCover, BookStatusBadge, Button, Sheet } from '@/shared/ui';

interface BookDetailSheetProps {
  book: Book | null;
  onClose: () => void;
}

const Row = ({ label, children }: { label: string; children: ReactNode }) => (
  <div className="flex items-baseline justify-between gap-4 py-2.5">
    <dt className="shrink-0 text-sm text-gray-500">{label}</dt>
    <dd className="min-w-0 text-right text-sm font-medium break-all text-gray-900">{children}</dd>
  </div>
);

/** 관리자 도서 상세 시트 (서가 상태 · 도서 목록 · 대시보드 검색 공용) */
export function BookDetailSheet({ book, onClose }: BookDetailSheetProps) {
  // 닫히는 동안에도 마지막 도서를 유지할 필요는 없다 (Sheet 는 open=false 면 바로 사라짐)
  if (!book) return <Sheet open={false} onOpenChange={onClose} title="" />;

  const status = getBookStatus(book);
  const robotZone = isRobotZoneLocation(book.location);

  return (
    <Sheet
      open
      onOpenChange={(open) => !open && onClose()}
      title={book.title}
      description={book.author}
      footer={
        <Button variant="secondary" onClick={onClose}>
          닫기
        </Button>
      }
    >
      <div className="flex gap-5">
        <BookCover
          title={book.title}
          author={book.author}
          kdc={book.kdc}
          imageUrl={book.image_url}
          size="md"
          decorative
        />
        <div className="flex min-w-0 flex-col gap-2">
          <BookStatusBadge status={status} className="self-start" />
          <p className="text-sm text-gray-600">{BOOK_STATUS_META[status].description}</p>
          {robotZone && (
            <Badge tone="primary" icon={<Bot />} className="self-start">
              로봇 스캔 구역
            </Badge>
          )}
          {(book.publisher || book.year) && (
            <p className="text-sm text-gray-500">
              {[book.publisher, book.year].filter(Boolean).join(' · ')}
            </p>
          )}
        </div>
      </div>

      <dl className="mt-6 divide-y divide-gray-100 border-y border-gray-100">
        <Row label="위치">
          {book.location}
          <span className="ml-1.5 font-normal text-gray-500">
            ({formatLocation(book.location)})
          </span>
        </Row>
        <Row label="칸 안 순서">{book.position}번째</Row>
        <Row label="청구기호">{book.call_number || '없음'}</Row>
        <Row label="바코드">
          <span className="font-mono">{book.barcode}</span>
        </Row>
        {book.category && <Row label="분류">{book.category}</Row>}
        {book.loanCount !== undefined && (
          <Row label="누적 대출">{book.loanCount.toLocaleString('ko-KR')}회</Row>
        )}
      </dl>
    </Sheet>
  );
}

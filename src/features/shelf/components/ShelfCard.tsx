import type { Barcode, Book, BookStatus } from '@/shared/api';
import { BOOK_STATUS_META, getBookStatus } from '@/shared/lib/bookStatus';
import { cn } from '@/shared/lib/cn';
import { formatLocation } from '@/shared/lib/zones';
import { Badge } from '@/shared/ui';
import type { ShelfGroup } from '../lib/shelfStatus';
import { STATUS_ICON, STATUS_TILE } from './statusStyles';

interface ShelfCardProps {
  shelf: ShelfGroup;
  /** 상태 필터 (null 이면 전체). 맞지 않는 책은 흐리게 둔다 (칸 안 순서는 그대로 보인다) */
  filter: BookStatus | null;
  /** 로봇이 지금 이 칸을 스캔 중 */
  scanning: boolean;
  /** 방금 상태가 바뀐 도서 */
  changed: ReadonlySet<Barcode>;
  onSelect: (book: Book) => void;
}

/** 제목별로 약간 다른 책 높이 (결정적) */
const spineHeight = (barcode: string) => {
  let h = 0;
  for (let i = 0; i < barcode.length; i++) h = (h * 31 + barcode.charCodeAt(i)) >>> 0;
  return 84 + (h % 17); // 84~100%
};

/**
 * 책등 제목을 본 제목과 권 번호로 나눈다 ('정관재집 6' → { base: '정관재집', volume: '6' })
 * 같은 칸에 같은 전집이 여러 권 꽂혀 있어 권 번호가 책을 구분하는 유일한 단서이므로,
 * 제목이 길어 말줄임되더라도 권 번호는 따로 보이게 한다.
 */
function splitVolume(title: string): { base: string; volume: string | null } {
  const match = /^(.+?)\s+(\d{1,3})$/.exec(title.trim());
  return match ? { base: match[1], volume: match[2] } : { base: title, volume: null };
}

/**
 * 서가 칸 카드: 칸 안의 책을 기대 순서(position)대로 책등 모양 타일로 보여 준다.
 * 타일은 버튼이며 누르면 상세 시트가 열린다.
 */
export function ShelfCard({ shelf, filter, scanning, changed, onSelect }: ShelfCardProps) {
  const { location, books, counts } = shelf;
  const headingId = `shelf-${location}`;

  return (
    <section
      aria-labelledby={headingId}
      aria-busy={scanning || undefined}
      className={cn(
        'rounded-xl border bg-white transition-[border-color,box-shadow] duration-300',
        scanning ? 'border-primary-300 shadow-md ring-4 ring-primary-50' : 'border-gray-200',
      )}
    >
      <header className="flex items-start justify-between gap-3 px-5 pt-4">
        <div className="min-w-0">
          <h2 id={headingId} className="text-base font-semibold text-gray-900">
            {location}
          </h2>
          <p className="text-xs text-gray-500">{formatLocation(location)}</p>
        </div>
        {scanning ? (
          <Badge tone="primary" className="gap-1.5">
            <span aria-hidden="true" className="relative flex size-2">
              <span className="absolute inline-flex size-full animate-ping rounded-full bg-primary-500 opacity-60 motion-reduce:animate-none" />
              <span className="relative inline-flex size-2 rounded-full bg-primary-600" />
            </span>
            스캔 중
          </Badge>
        ) : (
          <p className="shrink-0 text-sm text-gray-500">
            <span className="font-semibold tabular-nums text-gray-900">{counts.available}</span>/
            {books.length} 정상
          </p>
        )}
      </header>

      <ol
        aria-label={`${location} 칸 도서 (꽂힌 순서)`}
        className="mx-4 mt-3 mb-4 flex h-44 items-end gap-1.5 border-b-4 border-gray-200 px-1 sm:gap-2"
      >
        {books.map((book) => {
          const status = getBookStatus(book);
          const style = STATUS_TILE[status];
          const dimmed = filter !== null && status !== filter;
          const isChanged = changed.has(book.barcode);
          const spine = splitVolume(book.title);
          return (
            <li
              key={book.barcode}
              className="flex h-full min-w-0 flex-1 items-end"
              style={{ maxWidth: '5.5rem' }}
            >
              <button
                type="button"
                onClick={() => onSelect(book)}
                aria-label={`${book.position}번째 ${book.title}, ${BOOK_STATUS_META[status].label}`}
                title={book.title}
                data-status={status}
                data-changed={isChanged || undefined}
                style={{ height: `${spineHeight(book.barcode)}%` }}
                className={cn(
                  'group relative flex w-full flex-col items-center overflow-hidden rounded-t-md border border-b-0 pb-2 text-left transition-[opacity,box-shadow,transform] duration-200',
                  'hover:-translate-y-1 hover:shadow-md focus-visible:-translate-y-1 motion-reduce:hover:translate-y-0',
                  style.tile,
                  dimmed && 'opacity-30 saturate-0',
                  isChanged &&
                    'animate-scale-in ring-2 ring-primary-500 ring-offset-1 motion-reduce:animate-none',
                )}
              >
                <span aria-hidden="true" className={cn('h-1.5 w-full shrink-0', style.bar)} />
                <span
                  aria-hidden="true"
                  className="mt-1.5 text-2xs font-semibold tabular-nums text-gray-500"
                >
                  {book.position}
                </span>
                <span
                  aria-hidden="true"
                  className="mt-1 min-h-0 flex-1 overflow-hidden text-xs leading-tight font-medium text-ellipsis whitespace-nowrap text-gray-800 [text-orientation:upright] [writing-mode:vertical-rl]"
                >
                  {spine.base}
                </span>
                {spine.volume && (
                  <span
                    aria-hidden="true"
                    className="mt-1 text-2xs font-semibold tabular-nums text-gray-700"
                  >
                    {spine.volume}
                  </span>
                )}
                <span aria-hidden="true" className={cn('mt-1.5 [&_svg]:size-3.5', style.text)}>
                  {STATUS_ICON[status]}
                </span>
              </button>
            </li>
          );
        })}
      </ol>
    </section>
  );
}

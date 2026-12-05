import { ChevronRight, MapPin } from 'lucide-react';
import type { ChatBookRef } from '@/shared/api/types';
import { BookCover } from '@/shared/ui';

interface BookRefCardsProps {
  books: ChatBookRef[];
  onOpen: (book: ChatBookRef) => void;
}

/** 답변 속 추천 도서 카드. 누르면 상세 시트를 연다 */
export function BookRefCards({ books, onOpen }: BookRefCardsProps) {
  return (
    <ul
      aria-label="추천 도서"
      className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-[repeat(auto-fill,minmax(15rem,1fr))]"
    >
      {books.map((book) => (
        <li key={book.barcode} className="min-w-0">
          <button
            type="button"
            onClick={() => onOpen(book)}
            aria-haspopup="dialog"
            className="group flex h-full w-full items-center gap-3 rounded-xl border border-gray-200 bg-white p-2.5 pr-2 text-left shadow-xs transition-[border-color,box-shadow] hover:border-gray-300 hover:shadow-sm"
          >
            <BookCover
              title={book.title}
              author={book.author}
              kdc={book.kdc}
              imageUrl={book.image_url}
              size="sm"
              decorative
            />
            <span className="flex min-w-0 flex-1 flex-col gap-0.5">
              <span className="line-clamp-2 text-sm font-semibold leading-snug text-gray-900">
                {book.title}
              </span>
              <span className="truncate text-xs text-gray-500">{book.author}</span>
              <span className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-gray-600">
                <MapPin aria-hidden="true" className="size-3.5 text-gray-400" />
                {book.location}
              </span>
            </span>
            <ChevronRight
              aria-hidden="true"
              className="size-4 shrink-0 text-gray-300 transition-colors group-hover:text-gray-500"
            />
            <span className="sr-only">상세 보기</span>
          </button>
        </li>
      ))}
    </ul>
  );
}

import { useEffect, useId, useRef, useState, type FocusEvent, type KeyboardEvent } from 'react';
import {
  Accessibility,
  BookOpen,
  CalendarClock,
  ChevronDown,
  Clock,
  ExternalLink,
  GraduationCap,
  type LucideIcon,
  MessageCircleQuestion,
  ShieldAlert,
  Undo2,
  Users,
} from 'lucide-react';
import { cn } from '@/shared/lib/cn';
import { LIBRARY_HOMEPAGE_URL, LOAN_MENU_ITEMS, type SuggestionType } from '../constants';

const SUGGESTION_ICONS: Record<SuggestionType, LucideIcon> = {
  hours: Clock,
  return: Undo2,
  extend: CalendarClock,
  precautions: ShieldAlert,
  graduate: GraduationCap,
  member: Users,
  disability: Accessibility,
};

interface SuggestedQuestionsProps {
  onRecommend: () => void;
  onSuggest: (type: SuggestionType) => void;
  /** 응답 중에는 버튼을 잠근다 */
  disabled?: boolean;
}

const chipClass =
  'inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border border-gray-200 bg-white px-3.5 text-sm font-medium text-gray-700 shadow-xs transition-colors ' +
  'hover:border-gray-300 hover:bg-gray-50 hover:text-gray-900 disabled:pointer-events-none disabled:opacity-45 [&_svg]:size-4 [&_svg]:text-gray-500';

/* ------------------------------------------------------------------ */
/* 첫 화면: 큰 카드 + 자주 묻는 질문 칩                                     */
/* ------------------------------------------------------------------ */

export function IntroSuggestions({ onRecommend, onSuggest, disabled }: SuggestedQuestionsProps) {
  const cardClass =
    'group flex items-start gap-3 rounded-2xl border border-gray-200 bg-white p-4 text-left shadow-xs transition-[border-color,box-shadow] ' +
    'hover:border-primary-200 hover:shadow-sm disabled:pointer-events-none disabled:opacity-45';
  const iconBox =
    'flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary-50 text-primary-700 [&_svg]:size-5';

  return (
    <div className="flex flex-col gap-8">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <button type="button" onClick={onRecommend} disabled={disabled} className={cardClass}>
          <span aria-hidden="true" className={iconBox}>
            <BookOpen />
          </span>
          <span className="flex flex-col gap-0.5">
            <span className="text-sm font-semibold text-gray-900">책 추천받기</span>
            <span className="text-xs text-gray-500">학년·학과·분야에 맞는 책</span>
          </span>
        </button>
        <button
          type="button"
          onClick={() => onSuggest('hours')}
          disabled={disabled}
          className={cardClass}
        >
          <span aria-hidden="true" className={iconBox}>
            <Clock />
          </span>
          <span className="flex flex-col gap-0.5">
            <span className="text-sm font-semibold text-gray-900">운영시간</span>
            <span className="text-xs text-gray-500">자료실·열람실 오픈과 마감</span>
          </span>
        </button>
        <a
          href={LIBRARY_HOMEPAGE_URL}
          target="_blank"
          rel="noopener noreferrer"
          className={cardClass}
        >
          <span aria-hidden="true" className={iconBox}>
            <ExternalLink />
          </span>
          <span className="flex flex-col gap-0.5">
            <span className="text-sm font-semibold text-gray-900">
              학술정보관 홈페이지<span className="sr-only"> (새 창)</span>
            </span>
            <span className="text-xs text-gray-500">공식 공지와 안내</span>
          </span>
        </a>
      </div>

      <section aria-labelledby="faq-heading" className="flex flex-col gap-3">
        <h2
          id="faq-heading"
          className="flex items-center gap-1.5 text-sm font-semibold text-gray-700"
        >
          <MessageCircleQuestion aria-hidden="true" className="size-4 text-gray-400" />
          도서 이용 안내
        </h2>
        <ul className="flex flex-wrap gap-2">
          {LOAN_MENU_ITEMS.map(({ type, label }) => {
            const Icon = SUGGESTION_ICONS[type];
            return (
              <li key={type}>
                <button
                  type="button"
                  onClick={() => onSuggest(type)}
                  disabled={disabled}
                  className={chipClass}
                >
                  <Icon aria-hidden="true" />
                  {label}
                </button>
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* 대화 중: 입력창 위 한 줄 칩                                              */
/* ------------------------------------------------------------------ */

function LoanMenu({
  onSuggest,
  disabled,
}: Pick<SuggestedQuestionsProps, 'onSuggest' | 'disabled'>) {
  const [open, setOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLUListElement>(null);
  const menuId = useId();

  useEffect(() => {
    if (open) menuRef.current?.querySelector('button')?.focus();
  }, [open]);

  const close = (restore: boolean) => {
    setOpen(false);
    if (restore) triggerRef.current?.focus();
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLUListElement>) => {
    const items = [...(menuRef.current?.querySelectorAll('button') ?? [])];
    const index = items.indexOf(document.activeElement as HTMLButtonElement);
    if (e.key === 'Escape') {
      e.preventDefault();
      close(true);
    } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      const delta = e.key === 'ArrowDown' ? 1 : -1;
      items[(index + delta + items.length) % items.length]?.focus();
    } else if (e.key === 'Home' || e.key === 'End') {
      e.preventDefault();
      items[e.key === 'Home' ? 0 : items.length - 1]?.focus();
    }
  };

  const handleBlur = (e: FocusEvent<HTMLDivElement>) => {
    if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setOpen(false);
  };

  return (
    <div className="relative" onBlur={handleBlur}>
      <button
        ref={triggerRef}
        type="button"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        onClick={() => setOpen((v) => !v)}
        disabled={disabled}
        className={cn(chipClass, open && 'border-primary-200 bg-primary-50 text-primary-800')}
      >
        <MessageCircleQuestion aria-hidden="true" />
        도서 이용 안내
        <ChevronDown
          aria-hidden="true"
          className={cn('-mr-1 transition-transform', open && 'rotate-180')}
        />
      </button>
      {open && (
        <ul
          ref={menuRef}
          id={menuId}
          aria-label="도서 이용 안내 질문"
          onKeyDown={handleKeyDown}
          className="absolute bottom-full left-0 z-20 mb-2 flex w-64 animate-fade-in flex-col rounded-xl border border-gray-200 bg-white p-1.5 shadow-lg"
        >
          {LOAN_MENU_ITEMS.map(({ type, label }) => {
            const Icon = SUGGESTION_ICONS[type];
            return (
              <li key={type}>
                <button
                  type="button"
                  onClick={() => {
                    close(true);
                    onSuggest(type);
                  }}
                  className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm text-gray-700 hover:bg-gray-100 hover:text-gray-900 focus-visible:bg-gray-100"
                >
                  <Icon aria-hidden="true" className="size-4 text-gray-400" />
                  {label}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

export function CompactSuggestions({ onRecommend, onSuggest, disabled }: SuggestedQuestionsProps) {
  return (
    <div role="group" aria-label="추천 질문" className="flex flex-wrap items-center gap-2">
      <button type="button" onClick={onRecommend} disabled={disabled} className={chipClass}>
        <BookOpen aria-hidden="true" />책 추천
      </button>
      <button
        type="button"
        onClick={() => onSuggest('hours')}
        disabled={disabled}
        className={chipClass}
      >
        <Clock aria-hidden="true" />
        운영시간
      </button>
      <LoanMenu onSuggest={onSuggest} disabled={disabled} />
      <a
        href={LIBRARY_HOMEPAGE_URL}
        target="_blank"
        rel="noopener noreferrer"
        className={chipClass}
      >
        <ExternalLink aria-hidden="true" />
        홈페이지<span className="sr-only"> (새 창)</span>
      </a>
    </div>
  );
}

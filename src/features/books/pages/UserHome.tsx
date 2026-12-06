import { useCallback, useEffect, useEffectEvent, useId, useMemo, useRef, useState } from 'react';
import { Link, useNavigationType, useSearchParams } from 'react-router-dom';
import { ArrowRight, Clock, MessageCircle, X } from 'lucide-react';
import type { Book, SearchSuggestion } from '@/shared/api';
import { BOOK_CATEGORIES } from '@/shared/lib/categories';
import { cn } from '@/shared/lib/cn';
import { shouldHoldComposingValue, useComposition } from '@/shared/lib/ime';
import { useDebouncedValue } from '@/shared/lib/useDebouncedValue';
import { buttonVariants } from '@/shared/ui';
import ChatButton from '@/features/chat/components/ChatButton';
import { BookDetailSheet } from '../components/BookDetailSheet';
import { CategoryFilter } from '../components/CategoryFilter';
import { PopularRail } from '../components/PopularRail';
import { SearchCombobox } from '../components/SearchCombobox';
import { BookGridCard, SearchResults, type ResultView } from '../components/SearchResults';
import { usePopularBooks } from '../hooks/usePopularBooks';
import { useRecentSearches } from '../hooks/useRecentSearches';
import { useSearchResults, useSearchSuggestions } from '../hooks/useSearch';
import { CATEGORY_META } from '../lib/categoryIcons';
import { SEARCH_DEBOUNCE_MS, isSearchableQuery } from '../lib/searchQuery';

/** 인기 도서 표시 개수 */
const POPULAR_LIMIT = 10;

/** 최근 검색어가 없을 때 보여 줄 추천 검색어 (초성 검색 예시 포함) */
const SUGGESTED_KEYWORDS = ['사피엔스', '클린 코드', '파이썬', 'ㄷㅁㅇ'];

const EMPTY: SearchSuggestion[] = [];

const VIEW_KEY = 'searchResultView';

function readView(): ResultView {
  try {
    return localStorage.getItem(VIEW_KEY) === 'grid' ? 'grid' : 'list';
  } catch {
    return 'list';
  }
}

const chipClass =
  'inline-flex h-10 items-center gap-1.5 rounded-full border lg:h-8 border-gray-200 bg-white px-3 text-sm text-gray-700 transition-colors hover:border-gray-300 hover:bg-gray-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-500';

/**
 * 사용자 홈 (도서 검색)
 *
 * 상태의 단일 출처는 URL 이다: ?q=검색어&category=분류
 * - 입력 즉시 검색: 입력값을 250ms 디바운스한 뒤 URL 에 쓴다. 한글 조합 중에는 끝 글자가 낱자모인
 *   덜 만들어진 값('데ㅁ')만 건너뛴다(IME 는 멈춰도 마지막 음절을 조합 중으로 두기 때문).
 *   처음 검색은 기록을 쌓고(push), 이어서 고쳐 쓰는 동안은 교체(replace)해 뒤로 가기가 자연스럽다.
 * - Enter·후보 선택·분류 변경은 디바운스를 기다리지 않고 바로 URL 에 쓴다(push).
 * - 뒤로/앞으로 가기나 다른 링크로 URL 의 q 가 바뀌면 입력창도 그 값으로 맞춘다.
 */
const UserHome = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigationType = useNavigationType();
  const urlQ = searchParams.get('q') ?? '';
  const category = searchParams.get('category') || undefined;

  const [input, setInput] = useState(urlQ);
  const { isComposing, compositionProps } = useComposition();
  const debounced = useDebouncedValue(input, SEARCH_DEBOUNCE_MS, {
    paused: shouldHoldComposingValue(input, isComposing),
  });

  // URL → 입력창 (렌더 중 파생 상태 갱신)
  // - 뒤로/앞으로 가기(POP)는 항상 따른다.
  // - 그 밖의 이동(상단 '검색'·로고 링크로 '/' PUSH 등)은 이 화면이 쓴 값(디바운스 값)과 다를 때만 따른다.
  //   이 화면이 직접 쓴 q 는 디바운스 값과 같으므로, 입력 중인 글자를 덮어쓰지 않는다.
  const [prevUrlQ, setPrevUrlQ] = useState(urlQ);
  if (prevUrlQ !== urlQ) {
    setPrevUrlQ(urlQ);
    if (navigationType === 'POP' || urlQ.trim() !== debounced.trim()) setInput(urlQ);
  }

  const recent = useRecentSearches();
  const [view, setView] = useState<ResultView>(readView);
  const [selected, setSelected] = useState<Book | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const popularTitleId = useId();

  /** URL 쓰기 (빈 값은 지운다) */
  const writeParams = useCallback(
    (next: { q?: string; category?: string | undefined }, replace: boolean) => {
      setSearchParams(
        (prev) => {
          const params = new URLSearchParams(prev);
          if ('q' in next) {
            const q = next.q?.trim() ?? '';
            if (q) params.set('q', q);
            else params.delete('q');
          }
          if ('category' in next) {
            if (next.category) params.set('category', next.category);
            else params.delete('category');
          }
          return params;
        },
        { replace },
      );
    },
    [setSearchParams],
  );

  // 입력 즉시 검색: 디바운스된 값을 URL 에 반영한다 (검색어가 너무 짧으면 쓰지 않는다)
  // (디바운스 값이 바뀔 때만 실행한다. URL·writeParams 가 바뀌었다고 다시 쓰면 뒤로 가기나
  //  Enter 로 바꾼 URL 을 이전 입력값으로 덮어쓰게 된다)
  const syncQueryToUrl = useEffectEvent((value: string) => {
    const next = value.trim();
    const current = urlQ.trim();
    if (next === current) return;
    if (next && !isSearchableQuery(next)) return;
    // 홈에서 처음 검색하면 기록을 쌓고(push), 이어서 고쳐 쓰거나 지울 때는 교체한다
    writeParams({ q: next }, current !== '' || next === '');
  });
  useEffect(() => {
    syncQueryToUrl(debounced);
  }, [debounced]);

  const results = useSearchResults(urlQ, { category });
  const suggestionsQuery = useSearchSuggestions(debounced, true);
  const popular = usePopularBooks(POPULAR_LIMIT);

  const searching = urlQ.trim() !== '' || Boolean(category);
  const books = useMemo(() => results.data?.pages.flatMap((p) => p.items) ?? [], [results.data]);
  const total = results.data?.pages[0]?.total ?? 0;
  const showSuggestions = isSearchableQuery(input) ? (suggestionsQuery.data ?? EMPTY) : EMPTY;

  /** 바로 검색 (Enter·검색 버튼·추천 검색어) */
  const runSearch = (raw: string) => {
    const q = raw.trim();
    if (!q) {
      inputRef.current?.focus();
      return;
    }
    setInput(q);
    recent.add(q);
    if (q === urlQ.trim()) {
      void results.refetch();
      return;
    }
    writeParams({ q }, false);
  };

  const handleSelectSuggestion = (s: SearchSuggestion) => runSearch(s.title);

  const handleCategory = (next: string | undefined) => {
    writeParams({ category: next }, false);
  };

  const handleView = (next: ResultView) => {
    setView(next);
    try {
      localStorage.setItem(VIEW_KEY, next);
    } catch {
      // 저장소를 쓸 수 없으면 이번 방문에서만 유지한다
    }
  };

  const openBook = (book: Book) => {
    if (urlQ.trim()) recent.add(urlQ.trim());
    setSelected(book);
  };

  const suggestedForEmpty = useMemo(() => {
    const titles = (popular.data ?? []).slice(0, 4).map((b) => b.title);
    return titles.length > 0 ? titles : SUGGESTED_KEYWORDS;
  }, [popular.data]);

  const isUpdating = results.isFetching && results.isPlaceholderData;

  // 지금 보이는 결과가 어느 검색어의 결과인지 (이전 결과를 유지하는 동안 제목·하이라이트를 그 검색어로 둔다)
  const [shownQ, setShownQ] = useState(urlQ);
  if (results.data && !results.isPlaceholderData && shownQ !== urlQ) setShownQ(urlQ);

  // 결과가 적으면 아래 빈 공간에 인기 도서를 몇 권 보여 준다
  const related = useMemo(() => {
    if (results.isPending || isUpdating || books.length === 0 || books.length > 4) return [];
    const shown = new Set(books.map((b) => b.barcode));
    return (popular.data ?? []).filter((b) => !shown.has(b.barcode)).slice(0, 5);
  }, [results.isPending, isUpdating, books, popular.data]);

  return (
    <div className="pb-8">
      {/* 히어로 + 검색 */}
      <section
        aria-labelledby="home-title"
        className={cn(
          'border-b border-gray-100 bg-gradient-to-b from-primary-50/70 to-white',
          searching ? 'py-8 lg:py-10' : 'py-14 md:py-16 lg:py-20',
        )}
      >
        <div className="container-page">
          {/* 검색 중에는 결과 열(분류 필터 오른쪽)에 맞춰 정렬한다. 입력창이 다시 마운트되지 않도록 같은 자리를 유지한다 */}
          <div className={searching ? 'lg:ml-[15rem]' : 'mx-auto max-w-2xl'}>
            {searching ? (
              <h1 id="home-title" className="sr-only">
                도서 검색
              </h1>
            ) : (
              <div className="mb-8 text-center">
                <p className="text-sm font-semibold text-primary-700">한성대학교 학술정보관</p>
                <h1
                  id="home-title"
                  className="mt-3 text-3xl font-bold tracking-tight break-keep text-gray-900 lg:text-4xl"
                >
                  찾는 책, 서가 위치까지 바로
                </h1>
                <p className="mt-3 text-base break-keep text-gray-600">
                  제목·저자·출판사는 물론 초성으로도 찾을 수 있어요. 로봇이 서가 앞까지 안내해
                  드려요.
                </p>
              </div>
            )}

            <SearchCombobox
              value={input}
              onValueChange={setInput}
              onSubmit={runSearch}
              onSelectSuggestion={handleSelectSuggestion}
              suggestions={showSuggestions}
              suggestionQuery={debounced}
              loading={isUpdating}
              compositionProps={compositionProps}
              inputRef={inputRef}
            />

            {!searching && (
              <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
                {recent.items.length > 0 ? (
                  <>
                    <h2 className="mr-1 inline-flex items-center gap-1 text-xs font-medium text-gray-500">
                      <Clock aria-hidden="true" className="size-3.5" />
                      최근 검색
                    </h2>
                    <ul aria-label="최근 검색어" className="contents">
                      {recent.items.map((q) => (
                        <li
                          key={q}
                          className="inline-flex h-10 items-center rounded-full border border-gray-200 bg-white text-sm text-gray-700 lg:h-8"
                        >
                          <button
                            type="button"
                            onClick={() => runSearch(q)}
                            className="h-full rounded-l-full pr-1 pl-3 hover:text-gray-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-500"
                          >
                            {q}
                          </button>
                          <button
                            type="button"
                            aria-label={`최근 검색어 ${q} 삭제`}
                            onClick={() => recent.remove(q)}
                            className="mr-1 inline-flex size-8 items-center justify-center rounded-full lg:size-6 text-gray-400 hover:bg-gray-100 hover:text-gray-700 focus-visible:outline-2 focus-visible:outline-primary-500"
                          >
                            <X aria-hidden="true" className="size-3.5" />
                          </button>
                        </li>
                      ))}
                    </ul>
                    <button
                      type="button"
                      onClick={recent.clear}
                      className="ml-1 inline-flex h-10 items-center rounded-sm px-1 text-xs text-gray-500 underline-offset-2 lg:h-auto hover:text-gray-800 hover:underline focus-visible:outline-2 focus-visible:outline-primary-500"
                    >
                      전체 삭제
                    </button>
                  </>
                ) : (
                  <>
                    <h2 className="mr-1 text-xs font-medium text-gray-500">추천 검색어</h2>
                    <ul aria-label="추천 검색어" className="contents">
                      {SUGGESTED_KEYWORDS.map((k) => (
                        <li key={k}>
                          <button type="button" className={chipClass} onClick={() => runSearch(k)}>
                            {k}
                          </button>
                        </li>
                      ))}
                    </ul>
                  </>
                )}
              </div>
            )}
          </div>
        </div>
      </section>

      {searching ? (
        <section
          aria-label="검색 결과"
          className="container-page grid gap-6 pt-6 lg:grid-cols-[12.5rem_minmax(0,1fr)] lg:gap-10 lg:pt-10"
        >
          <CategoryFilter
            value={category}
            onChange={handleCategory}
            className="lg:sticky lg:top-24 lg:self-start"
          />
          <div className="min-w-0">
            <SearchResults
              query={results.isPlaceholderData ? shownQ : urlQ}
              category={category}
              books={books}
              total={total}
              isPending={results.isPending}
              isUpdating={isUpdating}
              isError={results.isError && !results.isFetchNextPageError}
              hasNextPage={results.hasNextPage}
              isFetchingNextPage={results.isFetchingNextPage}
              isNextPageError={results.isFetchNextPageError}
              onLoadMore={() => void results.fetchNextPage()}
              onRetry={() => void results.refetch()}
              onSelect={openBook}
              view={view}
              onViewChange={handleView}
              suggestedKeywords={suggestedForEmpty}
              onPickKeyword={runSearch}
              onClearCategory={() => handleCategory(undefined)}
            />
            {related.length > 0 && (
              <section aria-labelledby="related-title" className="mt-12">
                {/* 검색 결과보다 눈에 띄지 않게 작은 제목·작은 표지로 둔다 */}
                <h2 id="related-title" className="text-sm font-medium text-gray-500">
                  이런 책도 많이 찾아요
                </h2>
                <ul className="-mx-2 mt-3 grid grid-cols-4 gap-x-2 gap-y-4 md:grid-cols-6 xl:grid-cols-7">
                  {related.map((book) => (
                    <li key={book.barcode}>
                      <BookGridCard book={book} query="" onSelect={() => openBook(book)} />
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </div>
        </section>
      ) : (
        <div className="container-page flex flex-col gap-14 pt-12 lg:gap-16 lg:pt-14">
          <section aria-labelledby={popularTitleId}>
            <PopularRail
              titleId={popularTitleId}
              limit={POPULAR_LIMIT}
              books={popular.data}
              isPending={popular.isPending}
              isError={popular.isError}
              onRetry={() => void popular.refetch()}
              onSelect={setSelected}
            />
          </section>

          <section aria-labelledby="browse-title">
            <h2 id="browse-title" className="text-xl font-bold tracking-tight text-gray-900">
              분야별로 둘러보기
            </h2>
            <p className="mt-1 text-sm text-gray-500">분야를 고르면 인기 순으로 보여 드려요</p>
            <ul className="mt-5 grid grid-cols-2 gap-3 md:grid-cols-4 xl:grid-cols-7">
              {BOOK_CATEGORIES.map((c) => {
                const { icon: Icon, hint } = CATEGORY_META[c];
                return (
                  <li key={c}>
                    <button
                      type="button"
                      onClick={() => handleCategory(c)}
                      className="group flex h-full w-full flex-col items-start gap-3 rounded-xl border border-gray-200 bg-white p-4 text-left transition-[border-color,box-shadow] hover:border-primary-200 hover:shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-500"
                    >
                      <span className="flex size-9 items-center justify-center rounded-lg bg-primary-50 text-primary-700 transition-colors group-hover:bg-primary-800 group-hover:text-white">
                        <Icon aria-hidden="true" className="size-[1.125rem]" />
                      </span>
                      <span>
                        <span className="block text-sm font-semibold text-gray-900">{c}</span>
                        <span className="mt-0.5 block text-xs break-keep text-gray-500">
                          {hint}
                        </span>
                      </span>
                    </button>
                  </li>
                );
              })}
              <li className="md:col-span-1 xl:hidden">
                <Link
                  to="/chat"
                  className="group flex h-full w-full flex-col items-start gap-3 rounded-xl bg-primary-800 p-4 text-left text-white transition-colors hover:bg-primary-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-500"
                >
                  <span className="flex size-9 items-center justify-center rounded-lg bg-white/10">
                    <MessageCircle aria-hidden="true" className="size-[1.125rem]" />
                  </span>
                  <span>
                    <span className="block text-sm font-semibold">무엇을 읽을지 모르겠다면</span>
                    <span className="mt-0.5 inline-flex items-center gap-1 text-xs text-primary-100">
                      상상챗에게 추천받기
                      <ArrowRight aria-hidden="true" className="size-3" />
                    </span>
                  </span>
                </Link>
              </li>
            </ul>
          </section>

          <section
            aria-labelledby="chat-promo-title"
            className="hidden items-center justify-between gap-6 rounded-2xl bg-gray-50 px-8 py-7 xl:flex"
          >
            <div className="flex items-center gap-4">
              <span className="flex size-11 items-center justify-center rounded-xl bg-primary-800 text-white">
                <MessageCircle aria-hidden="true" className="size-5" />
              </span>
              <div>
                <h2 id="chat-promo-title" className="text-base font-semibold text-gray-900">
                  무엇을 읽을지 모르겠다면, 상상챗에게 물어보세요
                </h2>
                <p className="mt-0.5 text-sm text-gray-500">
                  관심사와 수준을 알려 주면 소장 도서 중에서 골라 추천하고 위치도 알려 드려요.
                </p>
              </div>
            </div>
            <Link to="/chat" className={buttonVariants({ variant: 'secondary' })}>
              상상챗 열기
              <ArrowRight aria-hidden="true" />
            </Link>
          </section>
        </div>
      )}

      <ChatButton />
      {selected && (
        <BookDetailSheet key={selected.barcode} book={selected} onClose={() => setSelected(null)} />
      )}
    </div>
  );
};

export default UserHome;

import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import SearchBar from '../components/SearchBar';
import BookCard from '../components/BookCard';
import { useBookSearch, usePopularBooks } from '../hooks/useBookSearch';
import { DEFAULT_BOOK_COVER, handleCoverError } from '../lib/cover';
import { useToast } from '@/shared/ui/toast';
import './UserHome.css';
import ChatButton from '@/features/chat/components/ChatButton';
import { useAuth } from '@/features/auth/AuthContext';

/** 인기 도서 표시 개수 */
const POPULAR_LIMIT = 10;

/**
 * 사용자 메인 페이지 컴포넌트
 * 간단한 도서 검색 기능과 관리자 페이지로의 링크를 제공
 * - 검색: TanStack Query (검색어를 키로 캐시, 검색을 제출했을 때만 요청)
 * - 인기 도서: /api/books?sort=popular 로 받아 온 TOP 10
 */
const UserHome = () => {
  const navigate = useNavigate();
  const { adminLogout } = useAuth();
  const toast = useToast();
  // 제출된 검색어 (null 이면 아직 검색하지 않음)
  const [submittedQuery, setSubmittedQuery] = useState<string | null>(null);
  const sliderRef = useRef<HTMLUListElement>(null);

  const search = useBookSearch(submittedQuery);
  const popular = usePopularBooks(POPULAR_LIMIT);

  const hasSearched = submittedQuery !== null;
  const isSearching = search.isFetching;
  const searchResults = search.data?.items ?? [];
  const searchTotal = search.data?.total ?? 0;

  // 검색 실패 시 토스트 안내 (요청이 실패할 때마다 한 번)
  const { isError: isSearchError, errorUpdatedAt } = search;
  useEffect(() => {
    if (isSearchError) {
      toast.error('검색 중 오류가 발생했습니다. 다시 시도해 주세요.');
    }
  }, [isSearchError, errorUpdatedAt, toast]);

  /**
   * 도서 검색 실행 함수
   * 같은 검색어를 다시 제출하면 캐시 대신 새로 요청한다.
   * @param {string} query - 검색어
   */
  const handleSearch = (query: string) => {
    if (query === submittedQuery) {
      void search.refetch();
      return;
    }
    setSubmittedQuery(query);
  };

  /**
   * 검색 결과 초기화 함수
   */
  const handleClearSearch = () => {
    setSubmittedQuery(null);
  };

  /**
   * 관리자 페이지로 이동하는 함수
   */
  const handleGoToAdmin = () => {
    adminLogout(); // 기존 인증 상태 제거
    navigate('/admin/auth'); // 인증 페이지로 이동
  };

  const scrollSlider = (direction: 'left' | 'right') => {
    const scrollAmount = 200;
    sliderRef.current?.scrollBy({
      left: direction === 'left' ? -scrollAmount : scrollAmount,
      behavior: 'smooth',
    });
  };

  const renderSearchResults = () => {
    if (!hasSearched) return null;

    if (isSearching) {
      return (
        <div className="loading-container" role="status" aria-live="polite">
          <div className="loading-spinner" aria-hidden="true"></div>
          <p>검색 중...</p>
        </div>
      );
    }

    if (search.isError) {
      return (
        <div className="results-container search-error" role="alert">
          <p>검색 결과를 불러오지 못했습니다.</p>
          <button type="button" className="retry-button" onClick={() => void search.refetch()}>
            다시 시도
          </button>
        </div>
      );
    }

    return (
      <div className="results-container">
        {searchResults.length > 0 ? (
          <>
            <h3 className="results-title" aria-live="polite">
              검색 결과 ({searchTotal}건)
            </h3>
            <div className="book-cards-grid">
              {searchResults.map((book, index) => (
                <BookCard key={`${book.barcode}-${index}`} book={book} />
              ))}
            </div>
          </>
        ) : (
          <div className="no-results" role="status">
            <p>&lsquo;{submittedQuery}&rsquo;에 대한 검색 결과가 없습니다.</p>
            <p>다른 검색어를 시도해보세요.</p>
          </div>
        )}
      </div>
    );
  };

  const renderPopularBooks = () => {
    if (popular.isPending) {
      return (
        <p className="popular-books-status" role="status">
          인기 도서를 불러오는 중...
        </p>
      );
    }

    if (popular.isError) {
      return (
        <div className="popular-books-status" role="alert">
          <p>인기 도서를 불러오지 못했습니다.</p>
          <button type="button" className="retry-button" onClick={() => void popular.refetch()}>
            다시 시도
          </button>
        </div>
      );
    }

    if (popular.data.length === 0) {
      return <p className="popular-books-status">표시할 인기 도서가 없습니다.</p>;
    }

    return (
      <div className="slider-wrapper">
        <button
          type="button"
          className="scroll-button left"
          onClick={() => scrollSlider('left')}
          aria-label="이전 인기 도서 보기"
          aria-controls="popular-slider"
        >
          <span aria-hidden="true">◀</span>
        </button>

        <ul
          className="popular-books-slider"
          id="popular-slider"
          ref={sliderRef}
          aria-label="인기 도서 목록"
        >
          {popular.data.map((book, index) => (
            <li className="book-rank-item" key={book.barcode}>
              <div className="rank-number" aria-hidden="true">
                #{index + 1}
              </div>
              <div
                className="book-image-wrapper"
                role="img"
                tabIndex={0}
                aria-label={`${index + 1}위 ${book.title}, ${book.author}, 위치 ${book.location}`}
              >
                <img
                  src={book.image_url || DEFAULT_BOOK_COVER}
                  alt=""
                  className="book-cover"
                  loading="lazy"
                  onError={handleCoverError}
                />
                <div className="book-hover-description" aria-hidden="true">
                  <p>
                    <strong>{book.title}</strong>
                    <br />
                    {book.author}
                  </p>
                  <p className="desc">위치: {book.location}</p>
                </div>
              </div>
              <div className="book-title" title={book.title}>
                {book.title}
              </div>
            </li>
          ))}
        </ul>

        <button
          type="button"
          className="scroll-button right"
          onClick={() => scrollSlider('right')}
          aria-label="다음 인기 도서 보기"
          aria-controls="popular-slider"
        >
          <span aria-hidden="true">▶</span>
        </button>
      </div>
    );
  };

  return (
    <div className="user-home-page">
      {/* 관리자 페이지 링크 */}
      <div className="admin-link-container">
        <button
          type="button"
          className="admin-link-button"
          onClick={handleGoToAdmin}
          title="관리자 페이지로 이동"
        >
          <span aria-hidden="true">🔧 </span>관리자 페이지
        </button>
      </div>

      {/* 메인 헤더 */}
      <header className="user-header">
        <div className="header-content">
          <h1 className="main-title">
            <span aria-hidden="true">📚 </span>한성대 학술정보관 검색 시스템
          </h1>
        </div>
      </header>

      <main className="user-main-content">
        {/* 검색 섹션 */}
        <section className="search-section" aria-label="도서 검색">
          <SearchBar
            onSearch={handleSearch}
            disabled={isSearching}
            placeholder="책 제목 또는 저자를 입력하세요"
            label="책 제목 또는 저자"
          />

          {/* 검색 결과 초기화 버튼 */}
          {hasSearched && (
            <button type="button" className="clear-results-button" onClick={handleClearSearch}>
              검색 결과 지우기
            </button>
          )}
        </section>

        {/* 검색 결과 표시 섹션 */}
        <section className="search-results-section" aria-label="검색 결과">
          {renderSearchResults()}
        </section>

        <section className="popular-books" aria-labelledby="popular-books-title">
          <div className="popular-books-section">
            <h3 id="popular-books-title">
              <span aria-hidden="true">📘 </span>한성대 인기도서 TOP {POPULAR_LIMIT}
            </h3>
            {renderPopularBooks()}
          </div>
        </section>
      </main>

      {/* 푸터 */}
      <footer className="user-footer">
        <div className="footer-content">
          <p>&copy; 2025 한성대학교 도서관 검색 시스템</p>
        </div>
      </footer>
      <ChatButton />
    </div>
  );
};

export default UserHome;

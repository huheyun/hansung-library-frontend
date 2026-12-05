import { useEffect, useState } from 'react';
import Header from '@/shared/ui/Header';
import SearchBar from '../components/SearchBar';
import ScanControls from '@/features/scan/components/ScanControls';
import BookCard from '../components/BookCard';
import { useBookSearch } from '../hooks/useBookSearch';
import { useToast } from '@/shared/ui/toast';
import './AdminHome.css';

/**
 * 관리자 메인 페이지 컴포넌트
 * ProtectedRoute에서 인증을 처리하므로, 이 컴포넌트는 별도 인증 로직이 없습니다.
 * 검색은 사용자 홈과 같은 useBookSearch(TanStack Query)를 쓴다.
 */
const AdminHome = () => {
  const toast = useToast();
  // 제출된 검색어 (null 이면 아직 검색하지 않음)
  const [submittedQuery, setSubmittedQuery] = useState<string | null>(null);

  const search = useBookSearch(submittedQuery);
  const hasSearched = submittedQuery !== null;
  // 첫 로드에만 스피너를 보인다. 스캔 중 ['books'] 무효화로 생기는 백그라운드 재요청 때는
  // 기존 결과를 유지해야 BookCard(안내 모달 포함)가 언마운트되지 않는다.
  const isSearching = search.isPending && search.isFetching;
  const searchResults = search.data?.items ?? [];
  const searchTotal = search.data?.total ?? 0;

  // 검색 실패 시 토스트 안내 (요청이 실패할 때마다 한 번)
  const { isError: isSearchError, errorUpdatedAt } = search;
  useEffect(() => {
    if (isSearchError) {
      toast.error('검색 중 오류가 발생했습니다. 다시 시도해 주세요.');
    }
  }, [isSearchError, errorUpdatedAt, toast]);

  // 도서 검색 (같은 검색어를 다시 제출하면 새로 요청)
  const handleSearch = (query: string) => {
    if (query === submittedQuery) {
      void search.refetch();
      return;
    }
    setSubmittedQuery(query);
  };

  // 검색 결과 초기화
  const handleClearSearch = () => {
    setSubmittedQuery(null);
  };

  return (
    <div className="admin-home-page">
      <Header />

      <main className="admin-main-content" style={{ padding: '1.5rem' }}>
        {/* 검색 섹션 */}
        <section className="search-section">
          <SearchBar onSearch={handleSearch} disabled={isSearching} />

          {hasSearched && (
            <button className="clear-results-button" onClick={handleClearSearch}>
              검색 결과 지우기
            </button>
          )}
        </section>

        {/* 검색 결과 표시 섹션 */}
        <section className="search-results-section">
          {isSearching && (
            <div className="loading-container">
              <div className="loading-spinner"></div>
              <p>검색 중...</p>
            </div>
          )}

          {!isSearching && hasSearched && search.isError && (
            <div className="results-container search-error" role="alert">
              <p>검색 결과를 불러오지 못했습니다.</p>
              <button type="button" className="retry-button" onClick={() => void search.refetch()}>
                다시 시도
              </button>
            </div>
          )}

          {!isSearching && hasSearched && !search.isError && (
            <div className="results-container">
              {searchResults.length > 0 ? (
                <>
                  <h3 className="results-title">검색 결과 ({searchTotal}건)</h3>
                  <div className="book-cards-grid">
                    {searchResults.map((book, index) => (
                      <BookCard key={`${book.barcode}-${index}`} book={book} />
                    ))}
                  </div>
                </>
              ) : (
                <div className="no-results">
                  <p>책을 찾을 수 없습니다.</p>
                  <p>다른 검색어를 시도해보세요.</p>
                </div>
              )}
            </div>
          )}
        </section>

        {/* 스캔 제어 섹션 */}
        <section className="scan-section">
          <ScanControls />
        </section>
      </main>
      {/* 푸터 */}
      <footer className="user-footer">
        <div className="footer-content">
          <p>&copy; 2025 한성대학교 도서관 검색 시스템</p>
        </div>
      </footer>
    </div>
  );
};

export default AdminHome;

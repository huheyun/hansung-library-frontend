import { useId, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { useToast } from '@/shared/ui/toast';
import './SearchBar.css';

interface SearchBarProps {
  onSearch?: (query: string) => void;
  placeholder?: string;
  disabled?: boolean;
  /** 입력창 레이블 (화면에는 숨기고 스크린 리더에만 읽힌다) */
  label?: string;
}

/**
 * 검색바 컴포넌트
 * 도서 검색 기능을 제공하는 재사용 가능한 컴포넌트
 *
 * 검색은 form submit 한 경로로만 실행된다(버튼 클릭·Enter 모두 submit).
 * 예전에는 버튼 onClick, form onSubmit, onKeyPress 가 모두 검색을 호출해 요청이 중복됐다.
 *
 * @param {Function} onSearch - 검색 실행 시 호출될 콜백 함수 (앞뒤 공백 제거된 검색어)
 * @param {string} placeholder - 검색창에 표시될 플레이스홀더 텍스트
 * @param {boolean} disabled - 검색 기능 비활성화 여부
 */
const SearchBar = ({
  onSearch,
  placeholder = '책 이름 또는 저자를 입력하세요',
  disabled = false,
  label = '도서 검색어',
}: SearchBarProps) => {
  const toast = useToast();
  const inputId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  // 검색어 상태 관리
  const [searchQuery, setSearchQuery] = useState('');

  /** 검색어 입력 처리 */
  const handleInputChange = (e: ChangeEvent<HTMLInputElement>) => {
    setSearchQuery(e.target.value);
  };

  /** 검색 실행 (검색어가 비어있으면 안내만 표시) */
  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (disabled) return;
    const trimmedQuery = searchQuery.trim();
    if (!trimmedQuery) {
      toast.warning('검색어를 입력하세요!');
      inputRef.current?.focus();
      return;
    }
    onSearch?.(trimmedQuery);
  };

  /** 검색어 초기화 */
  const handleClear = () => {
    setSearchQuery('');
    inputRef.current?.focus();
  };

  return (
    <div className="search-container">
      <form className="search-bar-form" role="search" onSubmit={handleSubmit}>
        <label htmlFor={inputId} className="sr-only">
          {label}
        </label>
        <span className="search-icon" aria-hidden="true">
          🔍
        </span>
        {/* 검색 입력 필드 */}
        <input
          ref={inputRef}
          type="text"
          id={inputId}
          className="search-input"
          value={searchQuery}
          onChange={handleInputChange}
          placeholder={placeholder}
          disabled={disabled}
          enterKeyHint="search"
          autoComplete="off"
        />

        {/* 검색어 초기화 버튼 */}
        {searchQuery && (
          <button
            type="button"
            className="clear-button"
            onClick={handleClear}
            disabled={disabled}
            title="검색어 지우기"
            aria-label="검색어 지우기"
          >
            <span aria-hidden="true">✕</span>
          </button>
        )}

        {/* 검색 버튼 */}
        <button type="submit" className="search-button" disabled={disabled}>
          검색
        </button>
      </form>
    </div>
  );
};

export default SearchBar;

import { useState } from 'react';
import { LOAN_MENU_ITEMS, type SuggestionType } from '../constants';

interface SuggestedQuestionsProps {
  onRecommend: () => void;
  onSuggest: (type: SuggestionType) => void;
  onHomepage: () => void;
}

/** 👇 추천 질문 버튼 묶음 (📚 책 추천 / ⏰ 오픈·마감 / 📦 도서 이용 안내 / 🌐 홈페이지) */
const SuggestedQuestions = ({ onRecommend, onSuggest, onHomepage }: SuggestedQuestionsProps) => {
  const [showLoanDropdown, setShowLoanDropdown] = useState(false);

  const handleLoanItem = (type: SuggestionType) => {
    setShowLoanDropdown(false);
    onSuggest(type);
  };

  return (
    <div className="suggested-questions">
      <p>👇 아래 질문 중 하나를 선택해보세요</p>
      <div className="button-group">
        <button type="button" onClick={onRecommend}>
          📚 책 추천
        </button>
        <button type="button" onClick={() => onSuggest('hours')}>
          ⏰ 오픈 / 마감
        </button>

        {/* 도서 이용 안내 드롭다운 */}
        <div className="loan-dropdown-container">
          <button
            type="button"
            onClick={() => setShowLoanDropdown((v) => !v)}
            className={`loan-dropdown-button ${showLoanDropdown ? 'active' : ''}`}
            aria-expanded={showLoanDropdown}
          >
            📦 도서 이용 안내
          </button>
          {showLoanDropdown && (
            <div className="loan-dropdown-menu">
              {LOAN_MENU_ITEMS.map(({ type, label }) => (
                <button type="button" key={type} onClick={() => handleLoanItem(type)}>
                  {label}
                </button>
              ))}
            </div>
          )}
        </div>
        <button type="button" onClick={onHomepage}>
          🌐 홈페이지
        </button>
      </div>
    </div>
  );
};

export default SuggestedQuestions;

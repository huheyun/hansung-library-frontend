import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import './Chat.css';
import ChatInput from '../components/ChatInput';
import MessageList from '../components/MessageList';
import RecommendFlow from '../components/RecommendFlow';
import SuggestedQuestions from '../components/SuggestedQuestions';
import {
  ASSISTANT_ICON,
  LIBRARY_HOMEPAGE_URL,
  SUGGESTION_PROMPTS,
  type SuggestionType,
} from '../constants';
import { useChat } from '../hooks/useChat';
import { buildRecommendPrompt, type RecommendFormValues } from '../hooks/useRecommendForm';

const Chat = () => {
  const navigate = useNavigate();
  const { messages, isStreaming, send, retry, stop, addNotice } = useChat();
  const [recommendFlow, setRecommendFlow] = useState(false);

  const handleSuggest = (type: SuggestionType) => {
    void send(SUGGESTION_PROMPTS[type]);
  };

  const handleRecommendSubmit = (values: RecommendFormValues) => {
    if (isStreaming) return;
    const result = buildRecommendPrompt(values);
    if (!result.ok) {
      addNotice(result.message);
      return;
    }
    setRecommendFlow(false);
    void send(result.prompt);
  };

  // 응답이 오는 동안에는 추천 질문을 숨기고, 끝나면 다시 표시
  const showSuggestions = !isStreaming && !recommendFlow;

  return (
    <div className="chat-page">
      <header className="chat-header">
        <button className="chat-back-button" onClick={() => navigate(-1)} aria-label="뒤로 가기">
          ←
        </button>
        <div className="chat-header-content">
          <h1>상상 Chat</h1>
          <img src={ASSISTANT_ICON} alt="HSU 마스코트" className="mascot-icon" />
        </div>
        <p>AI와 대화하며 도서를 추천받으세요</p>
      </header>

      <main className="chat-main">
        <MessageList
          messages={messages}
          onRetry={(id) => void retry(id)}
          isStreaming={isStreaming}
        />

        {showSuggestions && (
          <SuggestedQuestions
            onRecommend={() => setRecommendFlow(true)}
            onSuggest={handleSuggest}
            onHomepage={() => window.open(LIBRARY_HOMEPAGE_URL, '_blank', 'noopener')}
          />
        )}

        {recommendFlow && (
          <RecommendFlow
            onSubmit={handleRecommendSubmit}
            onCancel={() => setRecommendFlow(false)}
            submitDisabled={isStreaming}
          />
        )}
      </main>

      <ChatInput onSend={(text) => void send(text)} onStop={stop} isStreaming={isStreaming} />

      <footer className="chat-footer">
        <p>&copy; 2025 한성대학교 도서관 검색 시스템</p>
      </footer>
    </div>
  );
};

export default Chat;

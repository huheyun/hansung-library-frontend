import { useState, type FormEvent } from 'react';

interface ChatInputProps {
  onSend: (text: string) => void;
  onStop: () => void;
  isStreaming: boolean;
}

/** 하단 입력창. 응답 수신 중에는 전송 버튼이 "중지" 버튼으로 바뀐다 */
const ChatInput = ({ onSend, onStop, isStreaming }: ChatInputProps) => {
  const [input, setInput] = useState('');

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (isStreaming) return;
    const text = input.trim();
    if (!text) return;
    onSend(text);
    setInput('');
  };

  return (
    <form className="chat-form" onSubmit={handleSubmit}>
      {/* 응답 수신 중에도 다음 질문 입력은 허용(연속 질문 UX) */}
      <input
        type="text"
        className="chat-input"
        value={input}
        onChange={(e) => setInput(e.target.value)}
        placeholder="메시지를 입력하세요..."
        aria-label="메시지 입력"
      />
      {isStreaming ? (
        <button type="button" className="chat-send-button chat-stop-button" onClick={onStop}>
          중지
        </button>
      ) : (
        <button type="submit" className="chat-send-button" disabled={!input.trim()}>
          전송
        </button>
      )}
    </form>
  );
};

export default ChatInput;

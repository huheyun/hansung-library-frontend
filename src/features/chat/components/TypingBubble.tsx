import { ASSISTANT_ICON } from '../constants';

interface TypingBubbleProps {
  timestamp: string;
}

/** 응답 첫 토큰을 기다리는 동안 표시하는 타이핑 버블 */
const TypingBubble = ({ timestamp }: TypingBubbleProps) => (
  <li className="message assistant">
    <img src={ASSISTANT_ICON} alt="assistant icon" className="message-icon" />
    <div className="message-bubble typing">
      <span className="typing-dots" aria-live="polite" aria-label="응답 작성 중"></span>
      <span className="timestamp">{timestamp}</span>
    </div>
  </li>
);

export default TypingBubble;

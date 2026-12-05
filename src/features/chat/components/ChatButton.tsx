// ChatButton.tsx
import { useNavigate } from 'react-router-dom';
import './ChatButton.css';
import chatIcon from '../assets/sangsang_chatLast.png';

const ChatButton = () => {
  const navigate = useNavigate();

  const handleClick = () => {
    navigate('/chat');
  };

  return (
    <button
      type="button"
      className="chat-float-button"
      onClick={handleClick}
      title="상상챗으로 이동"
      aria-label="상상챗으로 이동"
    >
      <img src={chatIcon} alt="" className="chat-float-icon" />
    </button>
  );
};

export default ChatButton;

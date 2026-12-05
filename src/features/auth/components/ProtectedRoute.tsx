import { useState, useEffect, useRef, type FormEvent, type ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../AuthContext';
import DemoCodeHint from './DemoCodeHint';
import './ProtectedRoute.css';

const ProtectedRoute = ({ children }: { children: ReactNode }) => {
  const { isAdminAuthenticated, adminLogin } = useAuth();
  const [showPasswordPrompt, setShowPasswordPrompt] = useState(!isAdminAuthenticated);
  const [adminCodeInput, setAdminCodeInput] = useState('');
  const [authError, setAuthError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const location = useLocation();

  useEffect(() => {
    if (showPasswordPrompt && inputRef.current) {
      inputRef.current.focus();
    }
  }, [showPasswordPrompt]);

  const handleAdminSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setAuthError('');
    setIsSubmitting(true);

    try {
      if (await adminLogin(adminCodeInput)) {
        setShowPasswordPrompt(false);
        setAdminCodeInput('');
        return;
      }
      setAuthError('잘못된 관리자 코드입니다.');
    } catch (error) {
      console.error('관리자 인증 실패:', error);
      setAuthError('인증 서버에 연결할 수 없습니다. 잠시 후 다시 시도해 주세요.');
    } finally {
      setIsSubmitting(false);
    }
    setAdminCodeInput('');
    inputRef.current?.focus();
  };

  if (showPasswordPrompt) {
    return (
      <div className="admin-auth-overlay">
        <div className="admin-auth-modal">
          <h2>🔐 관리자 인증</h2>
          <p>관리자 페이지에 접근하려면 인증 코드를 입력하세요.</p>

          <form onSubmit={handleAdminSubmit}>
            <input
              ref={inputRef}
              type="password"
              value={adminCodeInput}
              onChange={(e) => setAdminCodeInput(e.target.value)}
              placeholder="관리자 코드 입력"
              className="admin-code-input"
              aria-label="관리자 코드 입력"
            />

            {authError && <p className="auth-error">{authError}</p>}

            <div className="auth-buttons">
              <button type="submit" className="auth-submit-btn" disabled={isSubmitting}>
                확인
              </button>
              <button
                type="button"
                className="auth-cancel-btn"
                onClick={() => window.history.back()}
              >
                취소
              </button>
            </div>
          </form>
          <DemoCodeHint />
        </div>
      </div>
    );
  }

  if (!isAdminAuthenticated) {
    return <Navigate to="/admin/auth" replace state={{ from: location }} />;
  }

  return children;
};

export default ProtectedRoute;

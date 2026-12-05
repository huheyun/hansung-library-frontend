import { useEffect, useId, useRef, useState, type FormEvent } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { AdminAuthUnavailableError, useAuth } from '../AuthContext';
import DemoCodeHint from '../components/DemoCodeHint';
import { getRedirectPath } from '../redirect';
import './AdminAuth.css';

/**
 * 관리자 인증 페이지 (관리자 인증 UI 는 이곳 하나뿐)
 * - POST /api/admin/login 으로 코드를 검증하고 토큰을 세션에 저장한다(AuthProvider).
 * - ProtectedRoute 가 넘긴 location.state.from 이 있으면 인증 후 그 경로로 돌아간다.
 */
const AdminAuth = () => {
  const { isAdminAuthenticated, adminLogin } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = getRedirectPath(location.state);

  const [adminCodeInput, setAdminCodeInput] = useState('');
  const [authError, setAuthError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const inputId = useId();
  const errorId = useId();
  const titleId = useId();

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  // 이미 인증된 상태로 들어오면 바로 이동
  if (isAdminAuthenticated) {
    return <Navigate to={redirectTo} replace />;
  }

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (isSubmitting) return;

    if (!adminCodeInput.trim()) {
      setAuthError('관리자 코드를 입력하세요.');
      inputRef.current?.focus();
      return;
    }

    setAuthError('');
    setIsSubmitting(true);
    try {
      if (await adminLogin(adminCodeInput)) {
        navigate(redirectTo, { replace: true });
        return;
      }
      setAuthError('잘못된 관리자 코드입니다.');
    } catch (error) {
      console.error('관리자 인증 실패:', error);
      setAuthError(
        error instanceof AdminAuthUnavailableError
          ? '이 백엔드는 관리자 인증(/api/admin/login)을 지원하지 않습니다. 관리자 화면은 데모 모드(VITE_USE_MOCK=true)에서 사용할 수 있습니다.'
          : '인증 서버에 연결할 수 없습니다. 잠시 후 다시 시도해 주세요.',
      );
    } finally {
      setIsSubmitting(false);
    }
    setAdminCodeInput('');
    inputRef.current?.focus();
  };

  return (
    <div className="admin-auth-overlay">
      <div className="admin-auth-modal" role="dialog" aria-modal="true" aria-labelledby={titleId}>
        <h2 id={titleId}>
          <span aria-hidden="true">🔐 </span>관리자 인증
        </h2>
        <p>관리자 페이지에 접근하려면 인증 코드를 입력하세요.</p>

        <form onSubmit={handleSubmit} noValidate>
          <label htmlFor={inputId} className="sr-only">
            관리자 코드 입력
          </label>
          <input
            id={inputId}
            ref={inputRef}
            type="password"
            autoComplete="current-password"
            value={adminCodeInput}
            onChange={(e) => setAdminCodeInput(e.target.value)}
            placeholder="관리자 코드 입력"
            className="admin-code-input"
            aria-invalid={authError ? true : undefined}
            aria-describedby={authError ? errorId : undefined}
          />
          {authError && (
            <p id={errorId} className="auth-error" role="alert">
              {authError}
            </p>
          )}

          <div className="auth-buttons">
            <button
              type="submit"
              className="auth-submit-btn"
              disabled={isSubmitting}
              aria-busy={isSubmitting}
            >
              {isSubmitting ? '확인 중...' : '확인'}
            </button>
            <button
              type="button"
              className="auth-cancel-btn"
              onClick={() => navigate('/', { replace: true })}
            >
              취소
            </button>
          </div>
        </form>
        <DemoCodeHint />
      </div>
    </div>
  );
};

export default AdminAuth;

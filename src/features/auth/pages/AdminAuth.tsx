import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, LockKeyhole } from 'lucide-react';
import { Button, Card, Input } from '@/shared/ui';
import { AdminAuthUnavailableError, useAuth } from '../AuthContext';
import DemoCodeHint from '../components/DemoCodeHint';
import { getRedirectPath } from '../redirect';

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

  const [code, setCode] = useState('');
  const [authError, setAuthError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [revealed, setRevealed] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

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

    if (!code.trim()) {
      setAuthError('관리자 코드를 입력하세요.');
      inputRef.current?.focus();
      return;
    }

    setAuthError('');
    setIsSubmitting(true);
    try {
      if (await adminLogin(code)) {
        navigate(redirectTo, { replace: true });
        return;
      }
      setAuthError('잘못된 관리자 코드입니다. 다시 확인해 주세요.');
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
    setCode('');
    inputRef.current?.focus();
  };

  return (
    <div className="container-page flex justify-center py-12 md:py-20">
      <Card variant="elevated" padding="lg" className="w-full max-w-md">
        <div className="mb-6 flex flex-col items-center text-center">
          <span
            aria-hidden="true"
            className="mb-4 flex size-12 items-center justify-center rounded-full bg-primary-50 text-primary-700"
          >
            <LockKeyhole className="size-6" />
          </span>
          <h1 className="text-2xl font-bold tracking-tight text-gray-900">관리자 인증</h1>
          <p className="mt-1.5 text-sm text-gray-500">
            관리자 화면에 들어가려면 인증 코드를 입력하세요.
          </p>
        </div>

        <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
          <DemoCodeHint
            onUse={(demo) => {
              setCode(demo);
              setAuthError('');
              inputRef.current?.focus();
            }}
          />

          <Input
            ref={inputRef}
            label="관리자 코드"
            type={revealed ? 'text' : 'password'}
            inputMode="numeric"
            autoComplete="current-password"
            size="lg"
            value={code}
            onChange={(e) => {
              setCode(e.target.value);
              if (authError) setAuthError('');
            }}
            placeholder="코드 4자리"
            className="font-mono tracking-[0.3em] placeholder:font-sans placeholder:tracking-normal"
            error={authError || undefined}
            readOnly={isSubmitting}
            rightSlot={
              <button
                type="button"
                onClick={() => setRevealed((v) => !v)}
                aria-label={revealed ? '코드 숨기기' : '코드 보기'}
                aria-pressed={revealed}
                className="-mr-1 inline-flex size-8 items-center justify-center rounded-md text-gray-500 transition-colors hover:bg-gray-100 hover:text-gray-800"
              >
                {revealed ? (
                  <EyeOff aria-hidden="true" className="size-4" />
                ) : (
                  <Eye aria-hidden="true" className="size-4" />
                )}
              </button>
            }
          />

          <div className="mt-2 flex flex-col gap-2">
            <Button type="submit" size="lg" fullWidth loading={isSubmitting} loadingLabel="확인 중">
              확인
            </Button>
            <Button
              variant="ghost"
              size="lg"
              fullWidth
              onClick={() => navigate('/', { replace: true })}
            >
              취소
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
};

export default AdminAuth;

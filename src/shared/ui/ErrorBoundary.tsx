import { Component, type ErrorInfo, type ReactNode } from 'react';
import { TriangleAlert } from 'lucide-react';
import { Button } from './Button';
import { EmptyState } from './EmptyState';

export interface ErrorBoundaryFallbackProps {
  error: Error;
  reset: () => void;
}

interface ErrorBoundaryProps {
  children: ReactNode;
  /** 커스텀 폴백 UI. 미지정 시 기본 안내 화면 */
  fallback?: (props: ErrorBoundaryFallbackProps) => ReactNode;
  /** 값이 바뀌면 에러 상태를 초기화한다 (예: location.pathname) */
  resetKey?: unknown;
  onError?: (error: Error, info: ErrorInfo) => void;
  onReset?: () => void;
}

interface ErrorBoundaryState {
  error: Error | null;
  resetKey: unknown;
}

/**
 * 라우트 단위 에러 경계
 * 하위 컴포넌트 렌더링 중 발생한 예외를 잡아 폴백 UI를 보여준다.
 */
export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { error: null, resetKey: this.props.resetKey };

  static getDerivedStateFromError(error: Error): Partial<ErrorBoundaryState> {
    return { error };
  }

  static getDerivedStateFromProps(
    props: ErrorBoundaryProps,
    state: ErrorBoundaryState,
  ): Partial<ErrorBoundaryState> | null {
    // resetKey 가 바뀌면(다른 라우트로 이동 등) 에러 상태 초기화
    if (props.resetKey !== state.resetKey) {
      return { error: null, resetKey: props.resetKey };
    }
    return null;
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('ErrorBoundary caught an error:', error, info);
    this.props.onError?.(error, info);
  }

  reset = (): void => {
    this.props.onReset?.();
    this.setState({ error: null });
  };

  render(): ReactNode {
    const { error } = this.state;
    if (!error) return this.props.children;

    if (this.props.fallback) {
      return this.props.fallback({ error, reset: this.reset });
    }

    return (
      <div className="mx-auto w-full max-w-lg px-4 py-12">
        <EmptyState
          tone="error"
          icon={<TriangleAlert />}
          headingLevel="h2"
          title="문제가 발생했습니다"
          description="화면을 표시하는 중 오류가 발생했습니다. 잠시 후 다시 시도해 주세요."
          action={
            <>
              <Button onClick={this.reset}>다시 시도</Button>
              <Button variant="secondary" onClick={() => window.location.assign('/')}>
                홈으로
              </Button>
            </>
          }
        />
        {import.meta.env.DEV && (
          <pre className="mt-2 overflow-x-auto rounded-lg bg-gray-50 p-3 text-xs whitespace-pre-wrap text-danger-fg">
            {error.message}
          </pre>
        )}
      </div>
    );
  }
}

export default ErrorBoundary;

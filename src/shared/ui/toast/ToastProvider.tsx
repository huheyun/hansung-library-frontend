import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { CircleAlert, CircleCheck, Info, TriangleAlert, X } from 'lucide-react';
import { cn } from '@/shared/lib/cn';
import { ToastContext, type ToastApi, type ToastItem, type ToastOptions } from './context';

const DEFAULT_DURATION = 3000;
const MAX_TOASTS = 4;

const ICONS: Record<ToastItem['type'], ReactNode> = {
  success: <CircleCheck className="text-success-solid" />,
  error: <CircleAlert className="text-danger-solid" />,
  info: <Info className="text-info-solid" />,
  warning: <TriangleAlert className="text-warning-solid" />,
};

/**
 * 경량 토스트 시스템 (외부 의존성 없음)
 * 화면 하단 중앙에 쌓이며, duration 이후 자동으로 사라진다.
 */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const nextId = useRef(1);
  const timers = useRef(new Map<number, ReturnType<typeof setTimeout>>());

  const dismiss = useCallback((id: number) => {
    const timer = timers.current.get(id);
    if (timer) {
      clearTimeout(timer);
      timers.current.delete(id);
    }
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const show = useCallback(
    (message: string, options: ToastOptions = {}) => {
      const id = nextId.current++;
      const toast: ToastItem = {
        id,
        message,
        type: options.type ?? 'info',
        duration: options.duration ?? DEFAULT_DURATION,
      };
      setToasts((prev) => [...prev, toast].slice(-MAX_TOASTS));
      if (toast.duration > 0) {
        timers.current.set(
          id,
          setTimeout(() => dismiss(id), toast.duration),
        );
      }
      return id;
    },
    [dismiss],
  );

  // 언마운트 시 타이머 정리
  useEffect(() => {
    const map = timers.current;
    return () => {
      map.forEach(clearTimeout);
      map.clear();
    };
  }, []);

  const api = useMemo<ToastApi>(
    () => ({
      show,
      dismiss,
      success: (message, options) => show(message, { ...options, type: 'success' }),
      error: (message, options) => show(message, { ...options, type: 'error' }),
      info: (message, options) => show(message, { ...options, type: 'info' }),
      warning: (message, options) => show(message, { ...options, type: 'warning' }),
    }),
    [show, dismiss],
  );

  return (
    <ToastContext.Provider value={api}>
      {children}
      <div
        className="pointer-events-none fixed inset-x-0 bottom-6 z-[60] flex flex-col items-center gap-2 px-4"
        aria-live="polite"
        aria-atomic="false"
      >
        {toasts.map((t) => (
          <div
            key={t.id}
            className={cn(
              'pointer-events-auto flex w-full max-w-md animate-toast-in items-start gap-3 rounded-xl bg-gray-900 py-3 pr-2 pl-4 text-sm text-white shadow-lg',
            )}
            role={t.type === 'error' ? 'alert' : 'status'}
            data-type={t.type}
          >
            <span aria-hidden="true" className="mt-px flex shrink-0 [&_svg]:size-5">
              {ICONS[t.type]}
            </span>
            <span className="min-w-0 flex-1 py-px leading-5 break-keep">{t.message}</span>
            <button
              type="button"
              onClick={() => dismiss(t.id)}
              aria-label="알림 닫기"
              className="-my-1 inline-flex size-7 shrink-0 items-center justify-center rounded-md text-gray-400 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-white"
            >
              <X aria-hidden="true" className="size-4" />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

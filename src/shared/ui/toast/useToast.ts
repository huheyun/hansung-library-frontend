import { useContext } from 'react';
import { ToastContext, type ToastApi } from './context';

/**
 * 토스트 훅
 * @example
 * const toast = useToast();
 * toast.error('검색 중 오류가 발생했습니다.');
 */
export function useToast(): ToastApi {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error('useToast must be used within a ToastProvider');
  }
  return ctx;
}

import { createContext } from 'react';

export type ToastType = 'success' | 'error' | 'info' | 'warning';

export interface ToastOptions {
  type?: ToastType;
  /** 자동으로 사라지기까지의 시간(ms). 0 이면 수동으로 닫을 때까지 유지 */
  duration?: number;
}

export interface ToastItem {
  id: number;
  type: ToastType;
  message: string;
  duration: number;
}

export interface ToastApi {
  /** 토스트 표시. 생성된 토스트 id 반환 */
  show: (message: string, options?: ToastOptions) => number;
  success: (message: string, options?: Omit<ToastOptions, 'type'>) => number;
  error: (message: string, options?: Omit<ToastOptions, 'type'>) => number;
  info: (message: string, options?: Omit<ToastOptions, 'type'>) => number;
  warning: (message: string, options?: Omit<ToastOptions, 'type'>) => number;
  dismiss: (id: number) => void;
}

export const ToastContext = createContext<ToastApi | null>(null);

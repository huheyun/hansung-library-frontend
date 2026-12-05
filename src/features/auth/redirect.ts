import type { Location } from 'react-router-dom';

/** 인증 성공 후 기본 이동 경로 */
export const ADMIN_HOME_PATH = '/admin';

/** /admin/auth 로 이동할 때 넘기는 location.state */
export interface AdminAuthLocationState {
  /** 인증 전에 접근하려던 위치 */
  from?: Pick<Location, 'pathname' | 'search' | 'hash'>;
}

/**
 * 인증 후 돌아갈 경로를 계산한다.
 * 관리자 영역(/admin 하위)만 허용하고, 인증 페이지 자신이나 외부 경로는 기본 경로로 대체한다.
 */
export function getRedirectPath(state: unknown): string {
  const from = (state as AdminAuthLocationState | null)?.from;
  const pathname = typeof from?.pathname === 'string' ? from.pathname : '';
  const isAdminPath = pathname === ADMIN_HOME_PATH || pathname.startsWith(`${ADMIN_HOME_PATH}/`);
  if (!isAdminPath || pathname === '/admin/auth') {
    return ADMIN_HOME_PATH;
  }
  return `${pathname}${from?.search ?? ''}${from?.hash ?? ''}`;
}

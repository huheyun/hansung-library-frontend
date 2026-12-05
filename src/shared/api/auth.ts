import { apiClient } from './client';
import type { AdminLoginResponse } from './types';

/** 관리자 로그인 (POST /api/admin/login). 코드가 틀리면 401 */
export async function adminLogin(code: string): Promise<AdminLoginResponse> {
  const { data } = await apiClient.post<AdminLoginResponse>('/api/admin/login', { code });
  return data;
}

import { http, HttpResponse } from 'msw';
import type { AdminLoginResponse, ApiErrorResponse } from '@/shared/api/types';
import { DEMO_ADMIN_CODE, db } from '../db';
import { API, networkDelay } from './utils';

export const authHandlers = [
  // 관리자 로그인: 데모 코드(VITE_DEMO_ADMIN_CODE, 미설정 시 로드마다 난수)와 일치하면 토큰 발급
  http.post<never, { code?: unknown } | null, AdminLoginResponse | ApiErrorResponse>(
    `${API}/admin/login`,
    async ({ request }) => {
      await networkDelay(300);
      const body = await request.json();
      if (typeof body?.code !== 'string' || body.code !== DEMO_ADMIN_CODE) {
        return HttpResponse.json<ApiErrorResponse>(
          { error: '잘못된 관리자 코드입니다.' },
          { status: 401 },
        );
      }
      return HttpResponse.json<AdminLoginResponse>({ token: db.issueAdminToken() });
    },
  ),
];

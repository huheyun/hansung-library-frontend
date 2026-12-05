import { describe, expect, it } from 'vitest';
import {
  adminLogin,
  getBooks,
  getRobotStatus,
  postBookCancel,
  postBookLocation,
  searchBooks,
  setRobotStatus,
} from '@/shared/api';
import { DEMO_ADMIN_CODE } from '@/shared/config';

describe('MSW 목 핸들러', () => {
  it('GET /api/books: fixture 28권을 반환한다', async () => {
    const books = await getBooks();
    expect(books).toHaveLength(28);
    expect(books[0]).toMatchObject({ barcode: '0266912', location: '1F-a-1' });
  });

  it('GET /api/search: 제목/저자 포함 여부(대소문자 무시)', async () => {
    expect((await searchBooks('풍고집')).map((b) => b.title)).toEqual(['풍고집 1', '풍고집 2']);
    expect(await searchBooks('김택영')).not.toHaveLength(0);
    expect(await searchBooks('존재하지않는책')).toEqual([]);
  });

  it('robot_status: 상태 설정/조회, 잘못된 상태는 400', async () => {
    expect(await getRobotStatus()).toEqual({ status: 'normal' });
    expect(await setRobotStatus('scanning')).toEqual({ success: true, status: 'scanning' });
    expect(await getRobotStatus()).toEqual({ status: 'scanning' });
    // @ts-expect-error 잘못된 상태 값 전송
    await expect(setRobotStatus('broken')).rejects.toMatchObject({ response: { status: 400 } });
  });

  it('POST /api/admin/login: 데모 코드만 토큰 발급, 그 외 401', async () => {
    const { token } = await adminLogin(DEMO_ADMIN_CODE);
    expect(token).toMatch(/^demo-/);
    await expect(adminLogin('1234')).rejects.toMatchObject({ response: { status: 401 } });
  });

  it('book-click / book-cancel: 안내 요청 ID 발급 후 취소', async () => {
    const res = await postBookLocation({ id: '0266912', title: '풍고집 1', timestamp: '' });
    expect(res.success).toBe(true);
    expect(res.requestId).toBeTruthy();
    const cancel = await postBookCancel({ id: '0266912', requestId: res.requestId, timestamp: '' });
    expect(cancel).toMatchObject({ success: true, message: '안내가 취소되었습니다.' });
  });
});

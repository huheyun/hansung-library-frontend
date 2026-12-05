import { describe, expect, it } from 'vitest';
import {
  adminLogin,
  getBooks,
  getPopularBooks,
  getRobotStatus,
  getSearchSuggestions,
  postBookCancel,
  postBookLocation,
  searchBooks,
  setRobotStatus,
} from '@/shared/api';
import { DEMO_ADMIN_CODE } from '@/shared/config';
import { isRobotZoneLocation } from '@/shared/lib/zones';
import booksFixture from '@/mocks/fixtures/books.json';

describe('MSW 목 핸들러', () => {
  it('GET /api/books: 원본 28권(로봇 구역) + 일반 서가 도서를 반환한다', async () => {
    const books = await getBooks();
    // 서지 정보는 원본 그대로, 상태는 기준 상태(모두 제자리)로 시작한다
    expect(books.slice(0, 28)).toEqual(
      booksFixture.map((b) => ({
        barcode: b.barcode,
        title: b.title,
        author: b.author,
        location: b.location,
        position: b.position,
        call_number: b.call_number,
        image_url: b.image_url,
        available: true,
        misplaced: false,
        'wrong-location': false,
        status: 'available',
      })),
    );
    expect(books.length).toBeGreaterThanOrEqual(28 + 100);
    expect(books.length).toBeLessThanOrEqual(28 + 150);
    expect(books[0]).toMatchObject({ barcode: '0266912', location: '1F-a-1' });
    // 바코드는 모두 고유하고, 일반 도서는 로봇 구역에 없다
    expect(new Set(books.map((b) => b.barcode)).size).toBe(books.length);
    const general = books.slice(28);
    expect(general.every((b) => !isRobotZoneLocation(b.location))).toBe(true);
    expect(general.every((b) => b.kdc && b.category && b.publisher && b.year)).toBe(true);
    expect(general.every((b) => b.image_url === undefined)).toBe(true);
  });

  it('GET /api/search: 제목/저자 포함 여부 → { items, total }', async () => {
    const res = await searchBooks('풍고집');
    expect(res.items.map((b) => b.title)).toEqual(['풍고집 1', '풍고집 2']);
    expect(res.total).toBe(2);
    expect((await searchBooks('김택영')).total).toBeGreaterThan(0);
    expect(await searchBooks('존재하지않는책')).toEqual({ items: [], total: 0 });
  });

  it('GET /api/search: 초성 검색과 순위(완전 > 앞부분 > 포함 > 초성)', async () => {
    expect((await searchBooks('ㄷㅁㅇ')).items[0].title).toBe('데미안');
    // 공백 무시
    expect((await searchBooks('클린코드')).items[0].title).toBe('클린 코드');
    // '오브젝트'는 완전 일치, '객체지향의 사실과 오해'는 저자(조영호)로만 일치하지 않음
    const obj = await searchBooks('오브젝트');
    expect(obj.items[0].title).toBe('오브젝트');
    // 앞부분 일치가 포함보다 위: '파이썬' → '파이썬 라이브러리…'가 '점프 투 파이썬'보다 먼저
    const py = (await searchBooks('파이썬')).items.map((b) => b.title);
    expect(py.indexOf('파이썬 라이브러리를 활용한 데이터 분석')).toBeLessThan(
      py.indexOf('점프 투 파이썬'),
    );
    // 저자·출판사로도 찾는다
    expect((await searchBooks('한강')).items.map((b) => b.title)).toContain('소년이 온다');
    expect((await searchBooks('안그라픽스')).total).toBeGreaterThanOrEqual(3);
  });

  it('GET /api/search: limit/offset/category', async () => {
    const all = await searchBooks('', { category: '문학' });
    expect(all.total).toBeGreaterThan(10);
    expect(all.items.every((b) => b.category === '문학')).toBe(true);
    const page2 = await searchBooks('', { category: '문학', limit: 5, offset: 5 });
    expect(page2.items).toHaveLength(5);
    expect(page2.items[0]).toEqual(all.items[5]);
    expect(page2.total).toBe(all.total);
  });

  it('GET /api/search/suggest: 최대 8개 { id, title, author }', async () => {
    const list = await getSearchSuggestions('ㅅ');
    expect(list.length).toBeLessThanOrEqual(8);
    expect(list.length).toBeGreaterThan(0);
    expect(Object.keys(list[0]).sort()).toEqual(['author', 'id', 'title']);
    expect(await getSearchSuggestions('')).toEqual([]);
  });

  it('GET /api/books/popular: 대출 수 내림차순 TOP N', async () => {
    const top = await getPopularBooks(10);
    expect(top).toHaveLength(10);
    const counts = top.map((b) => b.loanCount ?? 0);
    expect(counts).toEqual([...counts].sort((a, b) => b - a));
    expect(top[0].title).toBe('소년이 온다');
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

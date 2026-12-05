import { beforeEach, describe, expect, it } from 'vitest';
import { act, fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { useLocation, useNavigate } from 'react-router-dom';
import { renderWithProviders } from '@/test/render';
import { server } from '@/mocks/node';
import { db } from '@/mocks/db';
import { RECENT_SEARCHES_KEY } from '../lib/recentSearches';
import UserHome from './UserHome';

/** '?q=a+b' → '?q=a b' (비교하기 쉽게 디코딩) */
const readable = (search: string) => {
  const pairs = [...new URLSearchParams(search)].map(([k, v]) => `${k}=${v}`);
  return pairs.length ? `?${pairs.join('&')}` : '';
};

/** 현재 URL 을 보여 주고 뒤로/앞으로 가기를 할 수 있는 테스트 도우미 */
function LocationProbe() {
  const location = useLocation();
  const navigate = useNavigate();
  return (
    <div>
      <output data-testid="location">{readable(location.search)}</output>
      <button type="button" onClick={() => navigate(-1)}>
        뒤로
      </button>
      <button type="button" onClick={() => navigate(1)}>
        앞으로
      </button>
      <button type="button" onClick={() => navigate('/')}>
        홈으로
      </button>
    </div>
  );
}

const renderHome = (route = '/') =>
  renderWithProviders(
    <>
      <UserHome />
      <LocationProbe />
    </>,
    { route },
  );

const searchBox = () => screen.getByRole('combobox', { name: '도서 검색어' });
const locationText = () => screen.getByTestId('location').textContent;

/** /api/search · /api/search/suggest 요청 검색어 기록 */
function recordRequests() {
  const search: string[] = [];
  const suggest: string[] = [];
  server.events.on('request:start', ({ request }) => {
    const url = new URL(request.url);
    if (url.pathname === '/api/search') search.push(url.searchParams.get('query') ?? '');
    if (url.pathname === '/api/search/suggest') suggest.push(url.searchParams.get('query') ?? '');
  });
  return { search, suggest };
}

const wait = (ms: number) => act(() => new Promise((r) => setTimeout(r, ms)));

beforeEach(() => {
  localStorage.clear();
  server.events.removeAllListeners();
});

describe('UserHome 입력 즉시 검색 (디바운스 · IME)', () => {
  it('입력을 멈추면 250ms 뒤 한 번만 검색하고 URL ?q= 에 반영한다', async () => {
    const user = userEvent.setup();
    const req = recordRequests();
    renderHome();

    await user.type(searchBox(), '풍고집');

    expect(await screen.findByRole('heading', { name: /‘풍고집’ 검색 결과/ })).toBeInTheDocument();
    expect(await screen.findByText('2건')).toBeInTheDocument();
    expect(locationText()).toBe('?q=풍고집');
    // 글자마다 요청하지 않는다 (디바운스)
    expect(req.search).toEqual(['풍고집']);
  });

  it('Enter 는 디바운스를 기다리지 않고 바로 검색하며, 요청은 한 번만 나간다', async () => {
    const user = userEvent.setup();
    const req = recordRequests();
    renderHome();

    await user.type(searchBox(), '  풍고집  {Enter}');
    expect(locationText()).toBe('?q=풍고집');

    expect(await screen.findByText('2건')).toBeInTheDocument();
    await wait(400);
    expect(req.search).toEqual(['풍고집']);
  });

  it('한글 조합 중 끝 글자가 낱자모면 기다리고, 음절이 완성되면 조합이 끝나지 않아도 검색한다', async () => {
    const req = recordRequests();
    renderHome();
    const input = searchBox();

    // 실제 IME 는 입력을 멈춰도 마지막 음절을 조합 중으로 둔다 → compositionEnd 를 보내지 않는다
    fireEvent.compositionStart(input);
    for (const v of ['ㄷ', '데', '뎀', '데미', '데미ㅇ']) {
      fireEvent.change(input, { target: { value: v } });
    }
    await wait(600);
    expect(req.search).toEqual([]);
    expect(req.suggest).toEqual([]);
    expect(locationText()).toBe('');

    fireEvent.change(input, { target: { value: '데미안' } });
    await waitFor(() => expect(locationText()).toBe('?q=데미안'));
    expect(await screen.findByText('1건')).toBeInTheDocument();
    expect(req.search).toEqual(['데미안']);
    expect(req.suggest).toEqual(['데미안']);
  });

  it('조합 중 Enter 는 글자 확정용이므로 검색하지 않는다', async () => {
    const req = recordRequests();
    renderHome();
    const input = searchBox();

    fireEvent.compositionStart(input);
    fireEvent.change(input, { target: { value: '데미안' } });
    fireEvent.keyDown(input, { key: 'Enter', keyCode: 229, isComposing: true });
    await wait(50);
    expect(locationText()).toBe('');
    expect(req.search).toEqual([]);
    // 디바운스 타이머가 남아 다음 테스트로 새지 않게 조합을 끝내고 입력을 비운다
    fireEvent.compositionEnd(input);
    fireEvent.change(input, { target: { value: '' } });
  });

  it('영문 1글자는 입력만으로는 검색하지 않는다 (초성·한글은 1글자부터)', async () => {
    const user = userEvent.setup();
    const req = recordRequests();
    renderHome();

    await user.type(searchBox(), 'a');
    await wait(400);
    expect(req.search).toEqual([]);

    await user.clear(searchBox());
    await user.type(searchBox(), 'ㄷ');
    await waitFor(() => expect(locationText()).toBe('?q=ㄷ'));
  });
});

describe('UserHome URL 동기화', () => {
  it('?q= 로 들어오면 입력창과 결과를 복원한다 (공유 링크)', async () => {
    renderHome('/?q=풍고집');

    expect(searchBox()).toHaveValue('풍고집');
    const list = await screen.findByRole('list', { name: '검색 결과 목록' });
    expect(within(list).getAllByRole('listitem')).toHaveLength(2);
  });

  it('상단 링크처럼 / 로 이동(PUSH)하면 입력창도 비운다', async () => {
    const user = userEvent.setup();
    renderHome('/?q=파이썬');
    expect(searchBox()).toHaveValue('파이썬');

    await user.click(screen.getByRole('button', { name: '홈으로' }));
    expect(locationText()).toBe('');
    expect(searchBox()).toHaveValue('');
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('찾는 책');
    await wait(400);
    expect(locationText()).toBe('');
  });

  it('?category= 로 분류를 고르고, 분류 버튼이 URL 을 바꾼다', async () => {
    const user = userEvent.setup();
    renderHome('/?q=ㅎ&category=문학');

    expect(await screen.findByRole('button', { name: '문학', pressed: true })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: '전체 분야', pressed: false }));
    expect(locationText()).toBe('?q=ㅎ');
  });

  it('뒤로/앞으로 가기로 이전 검색어와 결과를 되돌린다', async () => {
    const user = userEvent.setup();
    renderHome();

    await user.type(searchBox(), '풍고집{Enter}');
    expect(await screen.findByText('2건')).toBeInTheDocument();
    await user.clear(searchBox());
    await user.type(searchBox(), '데미안{Enter}');
    expect(await screen.findByText('1건')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: '뒤로' }));
    expect(locationText()).toBe('?q=풍고집');
    expect(searchBox()).toHaveValue('풍고집');
    expect(await screen.findByText('2건')).toBeInTheDocument();
    await wait(400); // 디바운스가 URL 을 다시 덮어쓰지 않는다
    expect(locationText()).toBe('?q=풍고집');

    await user.click(screen.getByRole('button', { name: '앞으로' }));
    expect(searchBox()).toHaveValue('데미안');
  });

  it('검색어를 모두 지우면 ?q= 가 사라지고 홈 화면으로 돌아온다', async () => {
    const user = userEvent.setup();
    renderHome('/?q=풍고집');
    await screen.findByText('2건');

    await user.click(screen.getByRole('button', { name: '검색어 지우기' }));
    await waitFor(() => expect(locationText()).toBe(''));
    expect(
      await screen.findByRole('heading', { name: '찾는 책, 서가 위치까지 바로' }),
    ).toBeInTheDocument();
  });
});

describe('UserHome 자동완성 (combobox)', () => {
  it('↓/↑ 로 후보를 고르고 Enter 로 선택하면 그 제목으로 검색한다', async () => {
    const user = userEvent.setup();
    renderHome();
    const input = searchBox();

    await user.type(input, '이것이');
    const listbox = await screen.findByRole('listbox', { name: '추천 검색어' });
    const options = await within(listbox).findAllByRole('option');
    expect(input).toHaveAttribute('aria-expanded', 'true');
    expect(input).toHaveAttribute('aria-controls', listbox.id);

    await user.keyboard('{ArrowDown}');
    expect(input).toHaveAttribute('aria-activedescendant', options[0].id);
    expect(options[0]).toHaveAttribute('aria-selected', 'true');

    if (options.length > 1) {
      await user.keyboard('{ArrowDown}{ArrowUp}');
      expect(input).toHaveAttribute('aria-activedescendant', options[0].id);
    }
    // 처음에서 ↑ 는 마지막으로 순환한다
    await user.keyboard('{ArrowUp}');
    expect(input).toHaveAttribute('aria-activedescendant', options[options.length - 1].id);
    await user.keyboard('{ArrowDown}');

    const title = within(options[0]).getByText(
      (_, el) => el?.tagName === 'SPAN' && el.classList.contains('font-medium'),
    ).textContent;
    await user.keyboard('{Enter}');

    expect(input).toHaveValue(title);
    expect(locationText()).toBe(`?q=${title}`);
    expect(input).toHaveAttribute('aria-expanded', 'false');
  });

  it('일치하는 부분을 강조한다 (초성 검색은 맞는 음절)', async () => {
    const user = userEvent.setup();
    renderHome();

    await user.type(searchBox(), 'ㄷㅁㅇ');
    const listbox = await screen.findByRole('listbox');
    const option = await within(listbox).findByRole('option', { name: /데미안/ });
    expect(option.querySelector('mark')?.textContent).toBe('데미안');
  });

  it('Esc 는 목록을 닫고, 한 번 더 누르면 검색어를 지운다', async () => {
    const user = userEvent.setup();
    renderHome();
    const input = searchBox();

    await user.type(input, '데미');
    await screen.findAllByRole('option');
    await user.keyboard('{Escape}');
    expect(input).toHaveAttribute('aria-expanded', 'false');
    expect(input).toHaveValue('데미');

    await user.keyboard('{Escape}');
    expect(input).toHaveValue('');
  });

  it('마우스로 후보를 클릭해 선택할 수 있다', async () => {
    const user = userEvent.setup();
    renderHome();

    await user.type(searchBox(), '데미');
    const option = await screen.findByRole('option', { name: /데미안/ });
    await user.hover(option);
    expect(option).toHaveAttribute('aria-selected', 'true');
    await user.click(option);
    expect(locationText()).toBe('?q=데미안');
  });
});

describe('UserHome 결과 상태', () => {
  it('결과가 없으면 빈 상태와 추천 검색어를 보여 준다', async () => {
    const user = userEvent.setup();
    renderHome('/?q=존재하지않는책제목');

    expect(
      await screen.findByText('‘존재하지않는책제목’에 대한 검색 결과가 없습니다.'),
    ).toBeInTheDocument();
    const [top] = db.getPopularBooks(1);
    await user.click(await screen.findByRole('button', { name: top.title }));
    expect(locationText()).toBe(`?q=${top.title}`);
  });

  it('검색이 실패하면 오류 상태를 보여 주고 다시 시도할 수 있다', async () => {
    const user = userEvent.setup();
    server.use(
      http.get('*/api/search', () => HttpResponse.json({ error: 'boom' }, { status: 500 }), {
        once: true,
      }),
    );
    renderHome('/?q=풍고집');

    expect(await screen.findByText('검색 결과를 불러오지 못했습니다.')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: '다시 시도' }));
    expect(await screen.findByText('2건')).toBeInTheDocument();
  });

  it('더 보기로 다음 페이지를 이어 붙인다', async () => {
    const user = userEvent.setup();
    renderHome('/?category=IT·컴퓨터');

    const list = await screen.findByRole('list', { name: '검색 결과 목록' });
    await waitFor(() => expect(within(list).getAllByRole('listitem')).toHaveLength(20));
    await user.click(screen.getByRole('button', { name: /더 보기/ }));
    await waitFor(() => expect(within(list).getAllByRole('listitem').length).toBeGreaterThan(20));
  });
});

describe('UserHome 최근 검색어', () => {
  it('검색한 단어를 저장하고, 칩으로 다시 검색하거나 삭제할 수 있다', async () => {
    const user = userEvent.setup();
    localStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(['데미안', '풍고집']));
    renderHome();

    const recent = screen.getByRole('list', { name: '최근 검색어' });
    expect(within(recent).getAllByRole('listitem')).toHaveLength(2);

    await user.click(screen.getByRole('button', { name: '최근 검색어 데미안 삭제' }));
    expect(JSON.parse(localStorage.getItem(RECENT_SEARCHES_KEY) ?? '[]')).toEqual(['풍고집']);

    await user.click(within(recent).getByRole('button', { name: '풍고집' }));
    expect(locationText()).toBe('?q=풍고집');
  });

  it('localStorage 값이 깨져 있어도 화면은 정상 동작한다', () => {
    localStorage.setItem(RECENT_SEARCHES_KEY, '{not json');
    renderHome();
    expect(screen.queryByRole('list', { name: '최근 검색어' })).not.toBeInTheDocument();
    expect(screen.getByRole('list', { name: '추천 검색어' })).toBeInTheDocument();
  });
});

describe('UserHome 인기 도서 · 상세 시트', () => {
  it('대출 수 기준 인기 도서 10권을 순위와 함께 보여 준다', async () => {
    renderHome();

    const list = await screen.findByRole('list', { name: '인기 도서 목록' });
    const items = within(list).getAllByRole('listitem');
    const [top] = db.getPopularBooks(1);
    expect(items).toHaveLength(10);
    expect(within(items[0]).getByRole('button', { name: `1위 ${top.title}, ${top.author}` }));
    expect(screen.getByRole('button', { name: '이전 인기 도서 보기' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '다음 인기 도서 보기' })).toBeInTheDocument();
  });

  it('인기 도서 요청이 실패하면 오류 안내를 보여 준다', async () => {
    server.use(http.get('*/api/books/popular', () => HttpResponse.json(null, { status: 500 })));
    renderHome();
    expect(await screen.findByText('인기 도서를 불러오지 못했습니다.')).toBeInTheDocument();
  });

  it('결과를 누르면 상세 시트가 열리고, 로봇 안내를 요청·취소할 수 있다', async () => {
    const user = userEvent.setup();
    renderHome('/?q=데미안');

    const list = await screen.findByRole('list', { name: '검색 결과 목록' });
    await user.click(within(list).getByRole('button'));

    const sheet = await screen.findByRole('dialog', { name: '데미안' });
    expect(within(sheet).getByText('3F-C-4')).toBeInTheDocument();
    await user.click(within(sheet).getByRole('button', { name: '로봇으로 위치 안내' }));
    expect(await within(sheet).findByText('로봇이 안내하고 있어요')).toBeInTheDocument();

    await user.click(within(sheet).getByRole('button', { name: '안내 취소' }));
    expect(
      await within(sheet).findByRole('button', { name: '로봇으로 위치 안내' }),
    ).toBeInTheDocument();
    // 상세를 열면 그 검색어가 최근 검색어에 저장된다
    expect(JSON.parse(localStorage.getItem(RECENT_SEARCHES_KEY) ?? '[]')).toEqual(['데미안']);
  });

  it('안내 중에 시트를 닫으면 안내를 취소한다', async () => {
    const user = userEvent.setup();
    const cancels: string[] = [];
    server.events.on('request:start', ({ request }) => {
      if (new URL(request.url).pathname === '/api/book-cancel') cancels.push(request.method);
    });
    renderHome('/?q=데미안');

    const list = await screen.findByRole('list', { name: '검색 결과 목록' });
    await user.click(within(list).getByRole('button'));
    const sheet = await screen.findByRole('dialog', { name: '데미안' });
    await user.click(within(sheet).getByRole('button', { name: '로봇으로 위치 안내' }));
    await within(sheet).findByText('로봇이 안내하고 있어요');

    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    await waitFor(() => expect(cancels).toHaveLength(1));
  });
});

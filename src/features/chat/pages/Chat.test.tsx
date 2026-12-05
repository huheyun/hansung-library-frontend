import { describe, expect, it } from 'vitest';
import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderWithProviders } from '@/test/render';
import Chat from './Chat';

describe('Chat 페이지', () => {
  it('첫 화면에 상상부기 소개와 추천 질문을 보여 주고, 질문에 스트리밍 답변과 출처를 붙인다', async () => {
    const user = userEvent.setup();
    renderWithProviders(<Chat />, { route: '/chat' });

    expect(screen.getByRole('heading', { name: /상상부기예요/ })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /책 추천받기/ })).toBeInTheDocument();

    await user.type(screen.getByLabelText('메시지 입력'), '열람실 좌석은 어떻게 써?{Enter}');

    expect(screen.getByText('열람실 좌석은 어떻게 써?')).toBeInTheDocument();
    const sources = await screen.findByRole('list', { name: '답변 출처' });
    expect(within(sources).getByText(/열람실 \(데모 요약\)/)).toBeInTheDocument();
    expect(screen.getByText(/1회 4시간 이용/)).toBeInTheDocument();
    // 마크다운 굵게가 요소로 렌더링된다
    expect(screen.getByText('그룹 스터디룸').tagName).toBe('STRONG');
    // 대화가 시작되면 입력창 위에 짧은 추천 질문 칩이 보인다
    expect(screen.getByRole('group', { name: '추천 질문' })).toBeInTheDocument();
  });

  it('도서 이용 안내 메뉴 항목으로 질문한다', async () => {
    const user = userEvent.setup();
    renderWithProviders(<Chat />, { route: '/chat' });

    await user.click(screen.getByRole('button', { name: '도서 반납/연체 안내' }));
    expect(await screen.findByText(/무인반납함은 24시간/)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: '도서 이용 안내' }));
    const menu = screen.getByRole('list', { name: '도서 이용 안내 질문' });
    await user.click(within(menu).getByRole('button', { name: '도서 연장/예약/분실' }));
    expect(await screen.findByText(/반납 예정일 전에/)).toBeInTheDocument();
  });

  it('책 추천: 단계형 폼으로 1학년 추천을 받고, 도서 카드로 상세 시트를 연다', async () => {
    const user = userEvent.setup();
    renderWithProviders(<Chat />, { route: '/chat' });

    await user.click(screen.getByRole('button', { name: /책 추천받기/ }));
    const form = screen.getByRole('form', { name: '어떤 책을 추천해 드릴까요?' });

    await user.click(within(form).getByRole('button', { name: '추천 받기' }));
    expect(within(form).getByRole('alert')).toHaveTextContent('모든 항목을 선택해 주세요.');

    // 앞 단계를 고르기 전에는 다음 단계가 잠겨 있다
    expect(within(form).getByLabelText('학기')).toBeDisabled();
    await user.selectOptions(within(form).getByLabelText('학년'), '1학년');
    await user.selectOptions(within(form).getByLabelText('학기'), '2학기');
    await user.selectOptions(within(form).getByLabelText('관심 분야'), '문학');
    await user.click(within(form).getByRole('button', { name: '추천 받기' }));

    expect(screen.getByText('1학년 2학기 학생이 문학 분야에서 추천할 도서는?')).toBeInTheDocument();
    const cards = await screen.findByRole('list', { name: '추천 도서' });
    const buttons = within(cards).getAllByRole('button');
    expect(buttons).toHaveLength(3);
    // 도서 카드로 보이는 책은 출처 칩에서 중복으로 보이지 않는다
    expect(screen.queryByRole('list', { name: '답변 출처' })).not.toBeInTheDocument();

    await user.click(buttons[0]);
    const sheet = await screen.findByRole('dialog');
    expect(within(sheet).getByText('서가 위치')).toBeInTheDocument();
    expect(within(sheet).getByRole('link', { name: /검색에서 보기/ })).toBeInTheDocument();
  });

  it('2학년 이상은 추천 데이터가 없는 학과를 고를 수 없다', async () => {
    const user = userEvent.setup();
    renderWithProviders(<Chat />, { route: '/chat' });

    await user.click(screen.getByRole('button', { name: /책 추천받기/ }));
    const form = screen.getByRole('form', { name: '어떤 책을 추천해 드릴까요?' });
    await user.selectOptions(within(form).getByLabelText('학년'), '3학년');
    await user.selectOptions(within(form).getByLabelText('단과대학'), 'IT공과대학');
    const major = within(form).getByLabelText('학과');
    expect(within(major).getByRole('option', { name: /기계전자공학부/ })).toBeDisabled();
    expect(within(major).getByRole('option', { name: '컴퓨터공학부' })).toBeEnabled();
  });
});

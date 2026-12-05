import { describe, expect, it } from 'vitest';
import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderWithProviders } from '@/test/render';
import Chat from './Chat';

describe('Chat 페이지', () => {
  it('입력한 질문에 스트리밍 답변과 출처를 보여 준다', async () => {
    const user = userEvent.setup();
    renderWithProviders(<Chat />, { route: '/chat' });

    expect(screen.getByText('안녕하세요! 무엇을 도와드릴까요?')).toBeInTheDocument();

    await user.type(screen.getByLabelText('메시지 입력'), '열람실 좌석은 어떻게 써?');
    await user.click(screen.getByRole('button', { name: '전송' }));

    expect(screen.getByText('열람실 좌석은 어떻게 써?')).toBeInTheDocument();
    const sources = await screen.findByRole('list', { name: '답변 출처' });
    expect(within(sources).getByText(/열람실 \(데모 요약\)/)).toBeInTheDocument();
    expect(screen.getByText(/1회 4시간 이용/)).toBeInTheDocument();
    // 응답이 끝나면 추천 질문이 다시 보인다
    expect(screen.getByText('👇 아래 질문 중 하나를 선택해보세요')).toBeInTheDocument();
  });

  it('도서 이용 안내 드롭다운 항목으로 질문한다', async () => {
    const user = userEvent.setup();
    renderWithProviders(<Chat />, { route: '/chat' });

    await user.click(screen.getByRole('button', { name: '📦 도서 이용 안내' }));
    await user.click(screen.getByRole('button', { name: '도서 반납/연체 안내' }));

    expect(await screen.findByText(/무인반납함은 24시간/)).toBeInTheDocument();
  });

  it('책 추천: 항목을 다 고르지 않으면 안내하고, 1학년 흐름으로 추천을 받는다', async () => {
    const user = userEvent.setup();
    renderWithProviders(<Chat />, { route: '/chat' });

    await user.click(screen.getByRole('button', { name: '📚 책 추천' }));
    expect(screen.queryByText('👇 아래 질문 중 하나를 선택해보세요')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: '추천 받기' }));
    expect(screen.getByText('모든 항목을 선택해 주세요.')).toBeInTheDocument();

    await user.click(screen.getByText('학년 선택'));
    await user.click(screen.getByRole('option', { name: '1학년' }));
    await user.click(screen.getByText(/도서 종류 선택/));
    await user.click(screen.getByRole('option', { name: '문학' }));
    await user.click(screen.getByText('학기 선택'));
    await user.click(screen.getByRole('option', { name: '2학기' }));
    await user.click(screen.getByRole('button', { name: '추천 받기' }));

    expect(screen.getByText('1학년 2학기 학생이 문학 분야에서 추천할 도서는?')).toBeInTheDocument();
    const sources = await screen.findByRole('list', { name: '답변 출처' });
    expect(within(sources).getAllByText(/📍 1F-a-\d/)).toHaveLength(3);
  });
});

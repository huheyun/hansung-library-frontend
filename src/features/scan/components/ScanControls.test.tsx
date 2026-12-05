import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderWithProviders } from '@/test/render';
import { configureScanSimulator, resetScanSimulator } from '@/mocks/sim/scanSimulator';
import BookShelf from '@/features/shelf/pages/BookShelf';
import { resetScanTimeline } from '../hooks/useScanTimeline';
import ScanControls from './ScanControls';

const SHELF_MS = 1500;

/** 가짜 시간을 흘려보내고 그 사이 쌓인 요청/렌더링을 처리 */
const advance = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms));

/** 서가 상태 필터(세그먼트)에 붙은 개수 */
const countOf = (label: string) => {
  const radio = screen.getByRole('radio', { name: new RegExp(`^${label}`) });
  return Number(radio.lastElementChild?.textContent?.replace(/,/g, ''));
};

/** 로봇 상태 배지 */
const robotBadge = () => screen.getByText('로봇 상태:').parentElement!;

describe('스캔 흐름 (로봇 카드 + 서가 상태, MSW)', () => {
  beforeEach(() => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    configureScanSimulator({ minShelfMs: SHELF_MS, maxShelfMs: SHELF_MS });
    resetScanTimeline();
  });

  afterEach(() => {
    resetScanSimulator();
    vi.useRealTimers();
  });

  const setup = () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    renderWithProviders(
      <>
        <ScanControls />
        <BookShelf />
      </>,
    );
    return { user };
  };

  it('스캔 시작 → 칸별 진행 표시 → 완료 시 토스트와 함께 서가 상태가 갱신된다', async () => {
    const { user } = setup();

    // 초기: 모든 책 '책 없음', 로봇 대기
    expect(await screen.findByRole('heading', { name: '1F-a-4' })).toBeInTheDocument();
    expect(robotBadge()).toHaveTextContent('대기');
    expect(countOf('책 있음')).toBe(0);
    expect(countOf('책 없음')).toBe(28);

    await user.click(screen.getByRole('button', { name: '스캔 시작' }));

    expect(await screen.findByText('책 스캔 중...')).toBeInTheDocument();
    expect(await screen.findByText('책 스캔을 시작했습니다.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '스캔 시작' })).toBeDisabled();
    expect(robotBadge()).toHaveTextContent('스캔 중');

    // 진행 상황: 첫 칸 스캔 중 (로봇 카드 · 서가 페이지 양쪽에 표시, 떠 있는 상자 없음)
    const bars = await screen.findAllByRole('progressbar', { name: '스캔 진행률' });
    expect(bars).toHaveLength(2);
    expect(bars[0]).toHaveAttribute('aria-valuenow', '0');
    // 지금 스캔 중인 칸 카드는 aria-busy 로 강조된다
    const firstShelf = screen.getByRole('heading', { name: '1F-a-1' }).closest('section')!;
    expect(firstShelf).toHaveAttribute('aria-busy', 'true');
    expect(within(firstShelf).getByText('스캔 중')).toBeInTheDocument();

    // 첫 칸 완료 → 1 / 4, 1F-a-1 의 7권이 '책 있음'으로 실시간 반영 + 바뀐 책 강조
    await advance(SHELF_MS + 1000);
    expect(screen.getAllByText('1 / 4 칸 완료')).toHaveLength(2);
    expect(countOf('책 있음')).toBe(7);
    expect(document.querySelectorAll('[data-changed]')).toHaveLength(7);

    // 나머지 칸 완료
    await advance(SHELF_MS * 3 + 1000);
    expect(await screen.findByText('스캔 완료! 도서 상태가 갱신되었습니다.')).toBeInTheDocument();
    expect(robotBadge()).toHaveTextContent('완료');
    expect(screen.getByTestId('last-scan')).toHaveTextContent('4 / 4 칸');
    expect(screen.queryByRole('progressbar')).not.toBeInTheDocument();

    // 누락 · 순서 오류 · 위치 오류가 섞인 결과가 반영됨
    await advance(100);
    expect(countOf('책 있음')).toBeGreaterThan(20);
    expect(countOf('책 없음')).toBeGreaterThan(0);
    expect(countOf('순서 바뀜')).toBeGreaterThan(0);
    expect(countOf('위치 잘못됨')).toBe(1);
  });

  it('스캔 중지를 누르면 남은 칸을 건너뛰고 완료 상태가 된다', async () => {
    const { user } = setup();
    await screen.findByRole('heading', { name: '1F-a-1' });

    await user.click(screen.getByRole('button', { name: '스캔 시작' }));
    expect(await screen.findByText('책 스캔 중...')).toBeInTheDocument();

    await advance(SHELF_MS + 1000);
    expect(screen.getAllByText('1 / 4 칸 완료').length).toBeGreaterThan(0);

    await user.click(screen.getByRole('button', { name: '스캔 중지' }));
    expect(await screen.findByText('스캔을 종료했습니다.')).toBeInTheDocument();

    expect(robotBadge()).toHaveTextContent('완료');
    expect(screen.getByTestId('last-scan')).toHaveTextContent('1 / 4 칸');
    expect(screen.getByRole('button', { name: '스캔 시작' })).toBeEnabled();

    // 직접 종료했으므로 '스캔 완료' 토스트는 없고, 남은 칸은 더 이상 갱신되지 않음
    await advance(SHELF_MS * 4);
    expect(screen.queryByText('스캔 완료! 도서 상태가 갱신되었습니다.')).not.toBeInTheDocument();
    expect(countOf('책 있음')).toBe(7);
  });
});

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderWithProviders } from '@/test/render';
import { configureScanSimulator, resetScanSimulator } from '@/mocks/sim/scanSimulator';
import BookShelf from '@/features/shelf/pages/BookShelf';
import ScanControls from './ScanControls';

const SHELF_MS = 1500;

/** 가짜 시간을 흘려보내고 그 사이 쌓인 요청/렌더링을 처리 */
const advance = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms));

describe('스캔 흐름 (ScanControls + 책장 상태, MSW)', () => {
  beforeEach(() => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    configureScanSimulator({ minShelfMs: SHELF_MS, maxShelfMs: SHELF_MS });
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

  it('스캔 시작 → 칸별 진행 표시 → 완료 시 토스트와 함께 책장 상태가 갱신된다', async () => {
    const { user } = setup();

    // 초기: 모든 책 '책 없음'
    expect(await screen.findByText('1F-a-4')).toBeInTheDocument();
    expect(screen.getByText('정상')).toBeInTheDocument();
    expect(document.getElementById('available-count')).toHaveTextContent('0');

    await user.click(screen.getByRole('button', { name: /책 스캔 시작/ }));

    expect(await screen.findByText('책 스캔 중...')).toBeInTheDocument();
    expect(await screen.findByText('책 스캔을 시작했습니다.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /책 스캔 시작/ })).toBeDisabled();

    // 진행 상황: 첫 칸 스캔 중 (ScanControls · 책장 페이지 양쪽에 표시)
    const bars = await screen.findAllByRole('progressbar', { name: '스캔 진행률' });
    expect(bars).toHaveLength(2);
    expect(bars[0]).toHaveAttribute('aria-valuenow', '0');
    expect(screen.getAllByText('1F-a-1').length).toBeGreaterThan(0);

    // 첫 칸 완료 → 1 / 4, 1F-a-1 의 7권이 '책 있음'으로 실시간 반영
    await advance(SHELF_MS + 1000);
    expect(screen.getAllByText('1 / 4 칸 완료')).toHaveLength(2);
    expect(document.getElementById('available-count')).toHaveTextContent('7');

    // 나머지 칸 완료
    await advance(SHELF_MS * 3 + 1000);
    expect(await screen.findByText('스캔 완료! 도서 상태가 갱신되었습니다.')).toBeInTheDocument();
    expect(screen.getByText('완료')).toBeInTheDocument();
    expect(screen.getByText('(4 / 4 칸 스캔)')).toBeInTheDocument();
    expect(screen.queryByRole('progressbar')).not.toBeInTheDocument();

    // 누락 · 순서 오류 · 위치 오류가 섞인 결과가 반영됨
    await advance(100);
    const available = Number(document.getElementById('available-count')?.textContent);
    expect(available).toBeGreaterThan(20);
    expect(Number(document.getElementById('not-available-count')?.textContent)).toBeGreaterThan(0);
    expect(Number(document.getElementById('misplaced-count')?.textContent)).toBeGreaterThan(0);
    expect(document.getElementById('wrong-location-count')).toHaveTextContent('1');
  });

  it('스캔 종료를 누르면 남은 칸을 건너뛰고 완료 상태가 된다', async () => {
    const { user } = setup();
    await screen.findByText('1F-a-1');

    await user.click(screen.getByRole('button', { name: /책 스캔 시작/ }));
    expect(await screen.findByText('책 스캔 중...')).toBeInTheDocument();

    await advance(SHELF_MS + 1000);
    expect(screen.getAllByText('1 / 4 칸 완료').length).toBeGreaterThan(0);

    await user.click(screen.getByRole('button', { name: /스캔 종료/ }));
    expect(await screen.findByText('스캔을 종료했습니다.')).toBeInTheDocument();

    const robotStatus = screen.getByText('로봇 상태:').parentElement!;
    expect(within(robotStatus).getByText('완료')).toBeInTheDocument();
    expect(within(robotStatus).getByText('(1 / 4 칸 스캔)')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /책 스캔 시작/ })).toBeEnabled();

    // 직접 종료했으므로 '스캔 완료' 토스트는 없고, 남은 칸은 더 이상 갱신되지 않음
    await advance(SHELF_MS * 4);
    expect(screen.queryByText('스캔 완료! 도서 상태가 갱신되었습니다.')).not.toBeInTheDocument();
    expect(document.getElementById('available-count')).toHaveTextContent('7');
  });
});

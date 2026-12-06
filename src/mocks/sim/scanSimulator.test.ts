import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  getBooks,
  getRobotStatus,
  setRobotStatus,
  startScan,
  stopScan,
  updateBookStatus,
  type Book,
} from '@/shared/api';
import { getBookStatus } from '@/shared/lib/bookStatus';
import { isRobotZoneLocation } from '@/shared/lib/zones';
import { generateExpectedBarcodes } from '@/shared/domain/shelfStatus';
import { db } from '../db';
import {
  buildScanPlan,
  configureScanSimulator,
  getScanProgress,
  isScanSimulationRunning,
  resetScanSimulator,
  startScanSimulation,
  stopScanSimulation,
} from './scanSimulator';

const SHELF_MS = 1000;

const countBy = (books: Book[]) =>
  books.reduce<Record<string, number>>((acc, b) => {
    const s = getBookStatus(b);
    acc[s] = (acc[s] ?? 0) + 1;
    return acc;
  }, {});

/** 로봇 스캔 구역(1F-a-*) 도서만 (일반 서가 도서는 스캔 대상이 아니다) */
const robotZoneBooks = () => db.getBooks().filter((b) => isRobotZoneLocation(b.location));

describe('buildScanPlan', () => {
  const expected = generateExpectedBarcodes(robotZoneBooks());

  it('시뮬레이터가 쓰는 기대 목록은 로봇 구역 칸만 포함한다', () => {
    expect(Object.keys(db.getExpectedBarcodes())).toEqual(['1F-a-1', '1F-a-2', '1F-a-3', '1F-a-4']);
    expect(db.getExpectedBarcodes()).toEqual(expected);
  });

  it('같은 회차는 항상 같은 계획 (결정적)', () => {
    expect(buildScanPlan(expected, 0)).toEqual(buildScanPlan(expected, 0));
    expect(buildScanPlan(expected, 3)).toEqual(buildScanPlan(expected, 3));
  });

  it('회차마다 다른 계획', () => {
    expect(buildScanPlan(expected, 0).scans).not.toEqual(buildScanPlan(expected, 1).scans);
  });

  it('칸이 4개면 한 회차에 정상·누락·순서·혼입이 모두 나온다', () => {
    for (const run of [0, 1, 2, 3, 7]) {
      const plan = buildScanPlan(expected, run);
      const kinds = new Set(Object.values(plan.perturbations));
      // 첫 칸이 foreign 차례면 order 로 대체되므로 3~4 종류
      expect(kinds.size).toBeGreaterThanOrEqual(3);
      expect(plan.locations).toEqual(['1F-a-1', '1F-a-2', '1F-a-3', '1F-a-4']);
    }
    expect(new Set(Object.values(buildScanPlan(expected, 0).perturbations))).toEqual(
      new Set(['none', 'missing', 'order', 'foreign']),
    );
  });

  it('혼입된 책은 원래 칸 스캔에서 빠진다 (같은 책이 두 칸에서 읽히지 않음)', () => {
    for (const run of [0, 1, 2, 5]) {
      const all = Object.values(buildScanPlan(expected, run).scans).flat();
      expect(new Set(all).size).toBe(all.length);
    }
  });
});

describe('scanSimulator (가짜 타이머)', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    configureScanSimulator({ minShelfMs: SHELF_MS, maxShelfMs: SHELF_MS });
  });

  afterEach(() => {
    resetScanSimulator();
    vi.useRealTimers();
  });

  it('칸을 순서대로 지나며 진행 상황을 갱신하고, 끝나면 complete', () => {
    expect(getScanProgress()).toBeNull();
    expect(startScanSimulation()).toBe(true);
    expect(db.getRobotStatus()).toBe('scanning');
    expect(getScanProgress()).toEqual({ currentLocation: '1F-a-1', done: 0, total: 4 });

    // 이미 스캔 중이면 다시 시작하지 않음
    expect(startScanSimulation()).toBe(false);

    vi.advanceTimersByTime(SHELF_MS);
    expect(getScanProgress()).toEqual({ currentLocation: '1F-a-2', done: 1, total: 4 });
    // 첫 칸(교란 없음)은 모두 '책 있음'
    expect(
      db
        .getBooks()
        .filter((b) => b.location === '1F-a-1')
        .every((b) => b.available && b.status === 'available'),
    ).toBe(true);

    vi.advanceTimersByTime(SHELF_MS * 3);
    expect(db.getRobotStatus()).toBe('complete');
    expect(getScanProgress()).toEqual({ currentLocation: null, done: 4, total: 4 });

    // 회차 0: 누락·순서 오류·위치 오류가 모두 반영됨
    const counts = countBy(robotZoneBooks());
    expect(counts['not-available']).toBeGreaterThan(0);
    expect(counts.misplaced).toBeGreaterThan(0);
    expect(counts['wrong-location']).toBe(1);
    expect(counts.available).toBeGreaterThan(20);
  });

  it('일반 서가 도서는 스캔해도 바뀌지 않는다', () => {
    const before = db.getBooks().filter((b) => !isRobotZoneLocation(b.location));
    expect(before.length).toBeGreaterThanOrEqual(100);
    startScanSimulation();
    vi.advanceTimersByTime(SHELF_MS * 10);
    expect(db.getRobotStatus()).toBe('complete');
    expect(db.getBooks().filter((b) => !isRobotZoneLocation(b.location))).toEqual(before);
  });

  it('중단하면 남은 칸은 건너뛰고 complete', () => {
    const rest = (books: Book[]) => books.filter((b) => b.location !== '1F-a-1');
    const initial = structuredClone(rest(robotZoneBooks()));
    startScanSimulation();
    vi.advanceTimersByTime(SHELF_MS);
    stopScanSimulation();

    expect(db.getRobotStatus()).toBe('complete');
    expect(getScanProgress()).toEqual({ currentLocation: null, done: 1, total: 4 });

    vi.advanceTimersByTime(SHELF_MS * 10);
    // 1F-a-2 이후 칸은 초기 상태 그대로
    expect(rest(robotZoneBooks())).toEqual(initial);
  });
});

describe('스캔 목 핸들러', () => {
  afterEach(() => resetScanSimulator());

  it('POST /api/scan → robot_status 가 scanning + progress, scan_exit → complete', async () => {
    configureScanSimulator({ minShelfMs: 60_000, maxShelfMs: 60_000 });
    expect(await getRobotStatus()).toEqual({ status: 'normal' });

    expect((await startScan()).success).toBe(true);
    expect(await getRobotStatus()).toEqual({
      status: 'scanning',
      progress: { currentLocation: '1F-a-1', done: 0, total: 4 },
    });

    expect((await stopScan()).success).toBe(true);
    expect(await getRobotStatus()).toEqual({
      status: 'complete',
      progress: { currentLocation: null, done: 0, total: 4 },
    });
  });

  it('POST /api/set_robot_status: scanning 이 아닌 상태로 바꾸면 시뮬레이터도 멈춘다', async () => {
    configureScanSimulator({ minShelfMs: 60_000, maxShelfMs: 60_000 });
    await startScan();
    expect(isScanSimulationRunning()).toBe(true);

    await setRobotStatus('normal');
    expect(isScanSimulationRunning()).toBe(false);
    expect((await getRobotStatus()).status).toBe('normal');
  });

  it('POST /api/update_book_status: 도메인 로직으로 순서 오류까지 판정', async () => {
    // 1F-a-1 기대 순서에서 마지막 두 권을 교환
    const expected = db.getExpectedBarcodes()['1F-a-1'];
    const swapped = [...expected.slice(0, -2), expected[6], expected[5]];

    const result = await updateBookStatus({ '1F-a-1': swapped });
    expect(result).toEqual({
      available: [...expected.slice(0, 5), expected[6]],
      misplaced: [expected[5]],
      'wrong-location': [],
      'not-available': [],
    });

    const book = (await getBooks()).find((b) => b.barcode === expected[5]);
    expect(book).toMatchObject({ misplaced: true, status: 'misplaced' });
  });

  it('POST /api/update_book_status: 빈 데이터 400, 없는 칸 500', async () => {
    await expect(updateBookStatus({})).rejects.toMatchObject({ response: { status: 400 } });
    await expect(updateBookStatus({ '9F-z-9': ['0266912'] })).rejects.toMatchObject({
      response: { status: 500, data: { error: '잘못된 위치' } },
    });
  });

  it('POST /api/update_book_status: 빈 스캔이면 그 칸 전부 누락 (Python 은 500)', async () => {
    const result = await updateBookStatus({ '1F-a-2': [] });
    expect(result.available).toEqual([]);
    expect(result['not-available']).toEqual(db.getExpectedBarcodes()['1F-a-2']);
  });
});

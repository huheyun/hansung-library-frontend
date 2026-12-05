import type { Barcode, ScanProgress, ShelfLocation } from '@/shared/api/types';
import { applyScanResult, type ExpectedBarcodes } from '@/shared/domain/shelfStatus';
import { db } from '../db';

/**
 * 로봇 스캔 시뮬레이터 (데모 모드 전용)
 *
 * 실제 로봇은 서가를 따라 이동하며 칸마다 바코드를 읽어 /api/update_book_status 로 보낸다.
 * 여기서는 POST /api/scan 이 들어오면 fixture 에 있는 칸을 순서대로 "지나가며"
 *  1) 기대 순서에서 일부 누락 · 순서 뒤섞기 · 다른 칸 책 혼입을 섞은 스캔 결과를 만들고
 *  2) 백엔드와 같은 도메인 로직(applyScanResult)으로 DB 를 갱신한 뒤
 *  3) 모든 칸을 마치면 로봇 상태를 'complete' 로 바꾼다.
 *
 * 스캔 결과는 "스캔 회차 + 칸 위치"를 시드로 만들어, 같은 회차는 항상 같고 회차마다 달라진다.
 */

export interface ScanSimulatorTiming {
  /** 칸 하나를 스캔하는 최소 시간(ms) */
  minShelfMs: number;
  /** 칸 하나를 스캔하는 최대 시간(ms) */
  maxShelfMs: number;
}

const DEFAULT_TIMING: ScanSimulatorTiming = { minShelfMs: 2000, maxShelfMs: 4000 };

/** 칸 하나에 적용할 교란 종류 */
export type ShelfPerturbation = 'none' | 'missing' | 'order' | 'foreign';

const PERTURBATION_CYCLE: readonly ShelfPerturbation[] = ['none', 'missing', 'order', 'foreign'];

export interface ScanPlan {
  /** 스캔 순서 (칸 위치) */
  locations: ShelfLocation[];
  /** 칸별로 로봇이 읽게 될 바코드 순서 */
  scans: Record<ShelfLocation, Barcode[]>;
  /** 칸별 교란 종류 (디버깅/테스트용) */
  perturbations: Record<ShelfLocation, ShelfPerturbation>;
}

interface RunState {
  plan: ScanPlan;
  done: number;
  currentLocation: ShelfLocation | null;
  timer: ReturnType<typeof setTimeout> | null;
  run: number;
}

let timing: ScanSimulatorTiming = { ...DEFAULT_TIMING };
let runCount = 0;
let current: RunState | null = null;
/** 마지막 회차의 진행 상황 (끝난 뒤에도 유지) */
let lastProgress: ScanProgress | null = null;

// ---------- 결정적 난수 ----------

/** FNV-1a 32bit 문자열 해시 */
function hashString(value: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < value.length; i++) {
    h ^= value.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

/** mulberry32 — 시드 고정 난수 생성기 ([0, 1)) */
function createRng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const rngFor = (location: ShelfLocation, run: number, salt = 0) =>
  createRng(hashString(`${run}:${salt}:${location}`));

const randInt = (rng: () => number, maxExclusive: number) => Math.floor(rng() * maxExclusive);

// ---------- 스캔 계획 ----------

/**
 * 회차(run)별 스캔 계획을 만든다 (순수 함수).
 * 칸 i 의 교란 종류는 (i + run) % 4 로 돌아가므로, 칸이 4개 이상이면 매 회차에 모든 종류가 한 번씩 나온다.
 *  - none:    기대 순서 그대로
 *  - missing: 1~2권 누락
 *  - order:   마지막 두 권 교환 또는 한 권을 맨 뒤로 이동 (순서 오류)
 *  - foreign: 바로 앞 칸의 책 한 권이 이 칸에 꽂혀 있음 (앞 칸 스캔에서는 빠진다).
 *             앞 칸이 먼저 스캔되므로 최종 상태는 '위치 잘못됨'이 된다. 첫 칸이면 order 로 대체.
 */
export function buildScanPlan(expected: ExpectedBarcodes, run: number): ScanPlan {
  const locations = Object.keys(expected);
  const scans: Record<ShelfLocation, Barcode[]> = {};
  const perturbations: Record<ShelfLocation, ShelfPerturbation> = {};

  locations.forEach((location, i) => {
    const list = [...expected[location]];
    const rng = rngFor(location, run);
    let kind = PERTURBATION_CYCLE[(i + run) % PERTURBATION_CYCLE.length];
    if (kind === 'foreign' && i === 0) kind = 'order';
    perturbations[location] = kind;

    if (kind === 'missing' && list.length > 0) {
      const count = Math.min(list.length, 1 + randInt(rng, 2));
      for (let n = 0; n < count; n++) list.splice(randInt(rng, list.length), 1);
    } else if (kind === 'order' && list.length >= 2) {
      if (rng() < 0.5) {
        // 마지막 두 권 교환
        const last = list.length - 1;
        [list[last - 1], list[last]] = [list[last], list[last - 1]];
      } else {
        // 한 권을 꺼내 맨 뒤에 꽂음
        const [moved] = list.splice(randInt(rng, list.length - 1), 1);
        list.push(moved);
      }
    }
    scans[location] = list;
  });

  // 다른 칸 책 혼입: 앞 칸에서 한 권을 빼서 이 칸 사이에 끼워 넣는다
  locations.forEach((location, i) => {
    if (perturbations[location] !== 'foreign' || i === 0) return;
    const prev = locations[i - 1];
    const prevScan = scans[prev];
    if (prevScan.length === 0) return;
    const rng = rngFor(location, run, 1);
    const [moved] = prevScan.splice(randInt(rng, prevScan.length), 1);
    const target = scans[location];
    target.splice(randInt(rng, target.length + 1), 0, moved);
  });

  return { locations, scans, perturbations };
}

/** 칸별 스캔 소요 시간 (회차·칸으로 결정) */
function shelfDuration(location: ShelfLocation, run: number): number {
  const { minShelfMs, maxShelfMs } = timing;
  const span = Math.max(0, maxShelfMs - minShelfMs);
  return Math.round(minShelfMs + rngFor(location, run, 2)() * span);
}

// ---------- 실행 ----------

function snapshot(state: RunState): ScanProgress {
  return {
    currentLocation: state.currentLocation,
    done: state.done,
    total: state.plan.locations.length,
  };
}

function finish(state: RunState): void {
  state.timer = null;
  state.currentLocation = null;
  lastProgress = snapshot(state);
  current = null;
  db.setRobotStatus('complete');
}

function scheduleNext(state: RunState): void {
  if (state.done >= state.plan.locations.length) {
    finish(state);
    return;
  }
  const location = state.plan.locations[state.done];
  state.currentLocation = location;
  lastProgress = snapshot(state);

  state.timer = setTimeout(
    () => {
      if (current !== state) return; // 중단된 회차
      scanShelf(location, state.plan.scans[location]);
      state.done += 1;
      scheduleNext(state);
    },
    shelfDuration(location, state.run),
  );
}

/** 칸 하나의 스캔 결과를 DB 에 반영 (/api/update_book_status 와 같은 로직) */
function scanShelf(location: ShelfLocation, barcodes: Barcode[]): void {
  try {
    const { books } = applyScanResult(db.getBooks(), db.getExpectedBarcodes(), {
      [location]: barcodes,
    });
    db.setBooks(books);
  } catch (error) {
    console.error('[scan-sim] 스캔 결과 반영 실패:', location, error);
  }
}

/**
 * 스캔 시작. 로봇 상태를 'scanning' 으로 바꾸고 칸 순회를 시작한다.
 * 이미 스캔 중이면 아무것도 하지 않고 false 를 반환한다.
 */
export function startScanSimulation(): boolean {
  if (current) return false;

  const run = runCount++;
  const plan = buildScanPlan(db.getExpectedBarcodes(), run);
  const state: RunState = { plan, done: 0, currentLocation: null, timer: null, run };
  current = state;
  db.setRobotStatus('scanning');
  scheduleNext(state);
  return true;
}

/** 스캔 중단. 이미 반영된 칸은 그대로 두고 로봇 상태를 'complete' 로 바꾼다. */
export function stopScanSimulation(): void {
  const state = current;
  if (state) {
    if (state.timer) clearTimeout(state.timer);
    finish(state);
  } else {
    db.setRobotStatus('complete');
  }
}

/** 스캔 진행 상황 (한 번도 시작하지 않았으면 null) */
export function getScanProgress(): ScanProgress | null {
  return lastProgress ? { ...lastProgress } : null;
}

/** 스캔 진행 중 여부 */
export function isScanSimulationRunning(): boolean {
  return current !== null;
}

/** 칸당 스캔 시간 조정 (테스트·데모용) */
export function configureScanSimulator(next: Partial<ScanSimulatorTiming>): void {
  timing = { ...timing, ...next };
}

/** 진행 중인 회차를 취소하고 모든 시뮬레이터 상태를 초기화한다 (테스트용) */
export function resetScanSimulator(): void {
  if (current?.timer) clearTimeout(current.timer);
  current = null;
  lastProgress = null;
  runCount = 0;
  timing = { ...DEFAULT_TIMING };
}

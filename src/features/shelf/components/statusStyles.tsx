import type { ReactNode } from 'react';
import { ArrowDownUp, CircleCheck, CircleX, MapPinOff } from 'lucide-react';
import type { BookStatus } from '@/shared/api';

/** 서가 화면의 상태별 색 (theme.css 상태 토큰). Tailwind 가 읽을 수 있게 클래스는 글자 그대로 둔다 */
export const STATUS_TILE: Record<BookStatus, { tile: string; bar: string; text: string }> = {
  available: {
    tile: 'border-available-border bg-available-bg',
    bar: 'bg-available-solid',
    text: 'text-available-fg',
  },
  'not-available': {
    tile: 'border-dashed border-missing-border bg-missing-bg/60',
    bar: 'bg-missing-solid',
    text: 'text-missing-fg',
  },
  misplaced: {
    tile: 'border-misplaced-border bg-misplaced-bg',
    bar: 'bg-misplaced-solid',
    text: 'text-misplaced-fg',
  },
  'wrong-location': {
    tile: 'border-wrong-location-border bg-wrong-location-bg',
    bar: 'bg-wrong-location-solid',
    text: 'text-wrong-location-fg',
  },
};

/** 상태 아이콘 (색만으로 구분하지 않도록 함께 쓴다) */
export const STATUS_ICON: Record<BookStatus, ReactNode> = {
  available: <CircleCheck />,
  'not-available': <CircleX />,
  misplaced: <ArrowDownUp />,
  'wrong-location': <MapPinOff />,
};

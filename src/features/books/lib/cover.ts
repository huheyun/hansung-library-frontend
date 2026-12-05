import type { SyntheticEvent } from 'react';

/** 표지 이미지가 없거나 로드에 실패했을 때 쓰는 기본 표지 (public/default-book.svg) */
export const DEFAULT_BOOK_COVER = `${import.meta.env.BASE_URL}default-book.svg`;

/**
 * img onError 핸들러: 기본 표지로 한 번만 대체한다
 * (기본 표지마저 실패해도 무한 루프에 빠지지 않도록 이미 기본 표지면 그대로 둔다)
 */
export function handleCoverError(e: SyntheticEvent<HTMLImageElement>): void {
  const img = e.currentTarget;
  if (!img.src.endsWith(DEFAULT_BOOK_COVER)) {
    img.src = DEFAULT_BOOK_COVER;
  }
}

import { findMatchRanges } from '@/shared/lib/searchMatch';

/** 검색어와 일치하는 부분을 <mark> 로 강조 (초성 검색 포함) */
export function Highlight({ text, query }: { text: string; query: string }) {
  const ranges = query ? findMatchRanges(text, query) : [];
  if (ranges.length === 0) return <>{text}</>;
  const [start, end] = ranges[0];
  return (
    <>
      {text.slice(0, start)}
      <mark className="rounded-xs bg-primary-100 px-px text-primary-900">
        {text.slice(start, end)}
      </mark>
      {text.slice(end)}
    </>
  );
}

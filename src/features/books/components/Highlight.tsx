import { findMatchRanges } from '@/shared/lib/searchMatch';

interface HighlightProps {
  text: string;
  query: string;
  className?: string;
}

/**
 * 검색어와 일치하는 부분을 <mark> 로 강조한다.
 * 초성 검색어(ㄷㅁㅇ)는 초성이 맞는 음절을 강조한다.
 */
export function Highlight({ text, query, className }: HighlightProps) {
  const ranges = query.trim() ? findMatchRanges(text, query) : [];
  if (ranges.length === 0) return <span className={className}>{text}</span>;

  const parts: { text: string; match: boolean }[] = [];
  let cursor = 0;
  for (const [start, end] of ranges) {
    if (start > cursor) parts.push({ text: text.slice(cursor, start), match: false });
    parts.push({ text: text.slice(start, end), match: true });
    cursor = end;
  }
  if (cursor < text.length) parts.push({ text: text.slice(cursor), match: false });

  return (
    <span className={className}>
      {parts.map((p, i) =>
        p.match ? (
          <mark
            key={i}
            className="rounded-[3px] bg-primary-100 px-px text-primary-900 [font-weight:inherit]"
          >
            {p.text}
          </mark>
        ) : (
          <span key={i}>{p.text}</span>
        ),
      )}
    </span>
  );
}

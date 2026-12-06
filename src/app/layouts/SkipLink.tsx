/** 키보드 사용자를 위한 "본문으로 건너뛰기" 링크 (포커스될 때만 보인다) */
export function SkipLink({ targetId = 'main-content' }: { targetId?: string }) {
  return (
    <a
      href={`#${targetId}`}
      className="sr-only z-[80] rounded-lg bg-primary-800 px-4 py-2.5 text-sm font-semibold text-white shadow-lg focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
    >
      본문으로 건너뛰기
    </a>
  );
}

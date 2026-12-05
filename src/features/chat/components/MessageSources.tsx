import { ExternalLink, FileText, MapPin } from 'lucide-react';
import type { ChatSource } from '@/shared/api/types';

interface MessageSourcesProps {
  sources: ChatSource[];
}

/** 답변 아래 근거(출처): 작은 카드 칩 목록 */
const MessageSources = ({ sources }: MessageSourcesProps) => {
  if (sources.length === 0) return null;
  return (
    <div className="mt-3 border-t border-gray-200/70 pt-3">
      <p className="mb-2 text-xs font-medium text-gray-500">출처</p>
      <ul aria-label="답변 출처" className="flex flex-wrap gap-2">
        {sources.map((source, idx) => {
          const body = (
            <>
              <span className="flex items-center gap-1.5 font-medium text-gray-800">
                {source.location ? (
                  <MapPin aria-hidden="true" className="size-3.5 shrink-0 text-gray-400" />
                ) : (
                  <FileText aria-hidden="true" className="size-3.5 shrink-0 text-gray-400" />
                )}
                <span className="truncate">{source.title}</span>
                {source.url && (
                  <>
                    <ExternalLink aria-hidden="true" className="size-3 shrink-0 text-gray-400" />
                    <span className="sr-only">(새 창)</span>
                  </>
                )}
              </span>
              {(source.location || source.snippet) && (
                <span className="mt-0.5 block truncate text-gray-500">
                  {source.location && <span className="font-medium">{source.location}</span>}
                  {source.location && source.snippet && ' · '}
                  {source.snippet}
                </span>
              )}
            </>
          );
          const boxClass =
            'block max-w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs sm:max-w-[20rem]';
          return (
            <li key={`${source.barcode ?? source.title}-${idx}`} className="min-w-0 max-w-full">
              {source.url ? (
                <a
                  href={source.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`${boxClass} transition-colors hover:border-gray-300 hover:bg-gray-50`}
                >
                  {body}
                </a>
              ) : (
                <div className={boxClass}>{body}</div>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
};

export default MessageSources;

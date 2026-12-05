import type { ChatSource } from '@/shared/api/types';

interface MessageSourcesProps {
  sources: ChatSource[];
}

/** 답변 아래 근거(출처) 목록 */
const MessageSources = ({ sources }: MessageSourcesProps) => {
  if (sources.length === 0) return null;
  return (
    <div className="message-sources">
      <span className="message-sources-title">출처</span>
      <ul aria-label="답변 출처">
        {sources.map((source, idx) => (
          <li key={`${source.barcode ?? source.title}-${idx}`} className="message-source">
            {source.url ? (
              <a href={source.url} target="_blank" rel="noopener noreferrer">
                {source.title}
              </a>
            ) : (
              <span className="message-source-title">{source.title}</span>
            )}
            {source.location && (
              <span className="message-source-location">📍 {source.location}</span>
            )}
            {source.snippet && <p className="message-source-snippet">{source.snippet}</p>}
          </li>
        ))}
      </ul>
    </div>
  );
};

export default MessageSources;

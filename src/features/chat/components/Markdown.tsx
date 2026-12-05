import { useMemo, type ReactNode } from 'react';
import { cn } from '@/shared/lib/cn';
import { parseMarkdown, type InlineNode } from '../lib/markdown';

function renderInline(nodes: InlineNode[], keyPrefix = ''): ReactNode[] {
  return nodes.map((node, i) => {
    const key = `${keyPrefix}${i}`;
    switch (node.type) {
      case 'text':
        return node.text;
      case 'br':
        return <br key={key} />;
      case 'strong':
        return (
          <strong key={key} className="font-semibold text-gray-900">
            {renderInline(node.children, `${key}-`)}
          </strong>
        );
      case 'link': {
        const external = !node.href.startsWith('/');
        return (
          <a
            key={key}
            href={node.href}
            {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
            className="font-medium text-primary-700 underline decoration-primary-200 underline-offset-2 hover:decoration-primary-600"
          >
            {renderInline(node.children, `${key}-`)}
            {external && <span className="sr-only"> (새 창)</span>}
          </a>
        );
      }
    }
  });
}

interface MarkdownProps {
  text: string;
  className?: string;
}

/** 답변 본문 렌더러: 파서가 만든 구조를 React 요소로만 그린다 (HTML 주입 없음) */
export function Markdown({ text, className }: MarkdownProps) {
  const blocks = useMemo(() => parseMarkdown(text), [text]);
  return (
    <div className={cn('flex flex-col gap-2.5', className)}>
      {blocks.map((block, i) =>
        block.type === 'paragraph' ? (
          <p key={i}>{renderInline(block.children)}</p>
        ) : block.ordered ? (
          <ol
            key={i}
            start={block.start}
            className="flex list-decimal flex-col gap-1 pl-5 marker:text-gray-500"
          >
            {block.items.map((item, j) => (
              <li key={j} className="pl-0.5">
                {renderInline(item)}
              </li>
            ))}
          </ol>
        ) : (
          <ul key={i} className="flex list-disc flex-col gap-1 pl-5 marker:text-gray-400">
            {block.items.map((item, j) => (
              <li key={j} className="pl-0.5">
                {renderInline(item)}
              </li>
            ))}
          </ul>
        ),
      )}
    </div>
  );
}

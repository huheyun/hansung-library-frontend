/**
 * 챗봇 답변용 아주 작은 마크다운 파서 (안전 우선)
 *
 * - HTML 을 만들지 않고 구조(AST)만 만든다. 화면은 React 요소로 그리므로
 *   `<script>` 같은 문자열은 그대로 글자로 보인다 (dangerouslySetInnerHTML 사용 안 함).
 * - 지원: 문단(빈 줄로 구분), 줄바꿈, `- ` / `* ` 목록, `1. ` 번호 목록(들여쓴 다음 줄은 같은 항목),
 *   `**굵게**`, `[글자](url)`, 맨 URL 자동 링크.
 * - 링크는 http(s) · mailto · 사이트 내부 경로(`/…`)만 허용한다. 그 밖(javascript: 등)은 글자로 둔다.
 */

export type InlineNode =
  | { type: 'text'; text: string }
  | { type: 'strong'; children: InlineNode[] }
  | { type: 'link'; href: string; children: InlineNode[] }
  | { type: 'br' };

export type BlockNode =
  | { type: 'paragraph'; children: InlineNode[] }
  | { type: 'list'; ordered: boolean; start: number; items: InlineNode[][] };

const SAFE_URL = /^(https?:\/\/|mailto:)/i;

/** 허용된 링크 주소인지 (javascript:, data: 등은 거부) */
export function isSafeUrl(url: string): boolean {
  const trimmed = url.trim();
  // 제어 문자·공백을 끼워 넣어 스킴을 숨기는 시도 차단
  for (let i = 0; i < trimmed.length; i++) {
    if (trimmed.charCodeAt(i) <= 0x20) return false;
  }
  if (SAFE_URL.test(trimmed)) return true;
  return trimmed.startsWith('/') && !trimmed.startsWith('//');
}

// **굵게** | [글자](url) | 맨 URL
const INLINE_SOURCE =
  /\*\*(.+?)\*\*|\[([^\]\n]+)\]\(([^)\s]+)\)|(https?:\/\/[^\s<>()]+[^\s<>().,!?;:'"])/g;

export function parseInline(text: string): InlineNode[] {
  const nodes: InlineNode[] = [];
  const pushText = (value: string) => {
    if (!value) return;
    const last = nodes[nodes.length - 1];
    if (last?.type === 'text') last.text += value;
    else nodes.push({ type: 'text', text: value });
  };

  let cursor = 0;
  // 재귀 호출(굵게 안의 링크 등)이 lastIndex 를 공유하지 않도록 호출마다 새 정규식을 만든다
  const inline = new RegExp(INLINE_SOURCE.source, 'g');
  for (let m = inline.exec(text); m; m = inline.exec(text)) {
    pushText(text.slice(cursor, m.index));
    cursor = m.index + m[0].length;
    const [raw, bold, label, href, bare] = m;
    if (bold !== undefined) {
      nodes.push({ type: 'strong', children: parseInline(bold) });
    } else if (label !== undefined && href !== undefined) {
      if (isSafeUrl(href)) nodes.push({ type: 'link', href, children: parseInline(label) });
      else pushText(raw);
    } else if (bare !== undefined) {
      nodes.push({ type: 'link', href: bare, children: [{ type: 'text', text: bare }] });
    }
  }
  pushText(text.slice(cursor));
  return nodes;
}

/** 여러 줄을 <br> 로 이은 인라인 노드 */
function joinLines(lines: string[]): InlineNode[] {
  return lines.flatMap((line, i) =>
    i === 0 ? parseInline(line) : [{ type: 'br' as const }, ...parseInline(line)],
  );
}

const BULLET = /^\s{0,1}[-*•]\s+(.*)$/;
const ORDERED = /^\s{0,1}(\d{1,3})[.)]\s+(.*)$/;
/** 목록 항목의 이어지는 줄 (두 칸 이상 들여쓰기) */
const CONTINUATION = /^\s{2,}(\S.*)$/;

export function parseMarkdown(source: string): BlockNode[] {
  const lines = source.replace(/\r\n?/g, '\n').split('\n');
  const blocks: BlockNode[] = [];
  let paragraph: string[] = [];
  let list: { ordered: boolean; start: number; items: string[][] } | null = null;

  const flushParagraph = () => {
    if (paragraph.length) blocks.push({ type: 'paragraph', children: joinLines(paragraph) });
    paragraph = [];
  };
  const flushList = () => {
    if (list) {
      blocks.push({
        type: 'list',
        ordered: list.ordered,
        start: list.start,
        items: list.items.map(joinLines),
      });
    }
    list = null;
  };

  for (const line of lines) {
    if (line.trim() === '') {
      flushParagraph();
      flushList();
      continue;
    }
    const bullet = BULLET.exec(line);
    const ordered = bullet ? null : ORDERED.exec(line);
    if (bullet || ordered) {
      flushParagraph();
      const isOrdered = Boolean(ordered);
      const content = (bullet ? bullet[1] : ordered![2]) ?? '';
      if (!list || list.ordered !== isOrdered) {
        flushList();
        list = { ordered: isOrdered, start: ordered ? Number(ordered[1]) : 1, items: [] };
      }
      list.items.push([content]);
      continue;
    }
    const cont = CONTINUATION.exec(line);
    if (list && cont) {
      list.items[list.items.length - 1].push(cont[1]);
      continue;
    }
    flushList();
    paragraph.push(line.trim());
  }
  flushParagraph();
  flushList();
  return blocks;
}

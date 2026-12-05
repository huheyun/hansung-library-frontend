import { describe, expect, it } from 'vitest';
import { render } from '@testing-library/react';
import { Markdown } from '../components/Markdown';
import { isSafeUrl, parseInline, parseMarkdown } from './markdown';

describe('parseMarkdown', () => {
  it('문단 · 줄바꿈 · 목록 · 번호 목록(이어지는 줄 포함)을 나눈다', () => {
    const blocks = parseMarkdown(
      '첫 줄\n둘째 줄\n\n- 하나\n- 둘\n\n1. **제목** — 저자\n   위치 2F-A-1\n2. 다음',
    );
    expect(blocks.map((b) => b.type)).toEqual(['paragraph', 'list', 'list']);
    expect(blocks[0]).toEqual({
      type: 'paragraph',
      children: [
        { type: 'text', text: '첫 줄' },
        { type: 'br' },
        { type: 'text', text: '둘째 줄' },
      ],
    });
    const ordered = blocks[2];
    expect(ordered.type === 'list' && ordered.ordered).toBe(true);
    if (ordered.type === 'list') {
      expect(ordered.items).toHaveLength(2);
      expect(ordered.items[0]).toContainEqual({ type: 'br' });
    }
  });

  it('굵게 · 링크 · 맨 URL 을 인식한다', () => {
    expect(parseInline('a **b** [c](https://x.kr) https://y.kr/p.')).toEqual([
      { type: 'text', text: 'a ' },
      { type: 'strong', children: [{ type: 'text', text: 'b' }] },
      { type: 'text', text: ' ' },
      { type: 'link', href: 'https://x.kr', children: [{ type: 'text', text: 'c' }] },
      { type: 'text', text: ' ' },
      {
        type: 'link',
        href: 'https://y.kr/p',
        children: [{ type: 'text', text: 'https://y.kr/p' }],
      },
      { type: 'text', text: '.' },
    ]);
  });
});

describe('isSafeUrl', () => {
  it.each([
    ['https://library.hansung.ac.kr', true],
    ['mailto:lib@hansung.ac.kr', true],
    ['/chat', true],
    ['//evil.example', false],
    ['javascript:alert(1)', false],
    ['JaVaScRiPt:alert(1)', false],
    ['java\tscript:alert(1)', false],
    ['data:text/html;base64,PHNjcmlwdD4=', false],
    ['vbscript:msgbox', false],
  ])('%s → %s', (url, expected) => {
    expect(isSafeUrl(url)).toBe(expected);
  });
});

describe('Markdown 렌더러 안전성', () => {
  it('HTML 태그는 요소가 아니라 글자로 보인다', () => {
    const { container } = render(
      <Markdown text={'<script>alert(1)</script>\n<img src=x onerror="alert(1)"> **굵게**'} />,
    );
    expect(container.querySelector('script')).toBeNull();
    expect(container.querySelector('img')).toBeNull();
    expect(container.textContent).toContain('<script>alert(1)</script>');
    expect(container.querySelector('strong')?.textContent).toBe('굵게');
  });

  it('위험한 스킴 링크는 만들지 않고, 외부 링크는 새 창 + noopener', () => {
    const { container } = render(
      <Markdown text={'[나쁜](javascript:alert(1)) [좋은](https://hansung.ac.kr)'} />,
    );
    const links = container.querySelectorAll('a');
    expect(links).toHaveLength(1);
    expect(links[0].getAttribute('href')).toBe('https://hansung.ac.kr');
    expect(links[0].getAttribute('rel')).toBe('noopener noreferrer');
    expect(container.textContent).toContain('[나쁜](javascript:alert(1))');
  });
});

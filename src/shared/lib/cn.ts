import { extendTailwindMerge } from 'tailwind-merge';

/**
 * 디자인 토큰을 아는 tailwind-merge.
 * theme.css 에 추가한 글자 크기(text-2xs)를 색이 아닌 "크기"로 인식시켜
 * `cn('text-2xs', 'text-gray-500')` 처럼 함께 쓸 때 한쪽이 지워지지 않게 한다.
 */
const twMerge = extendTailwindMerge({
  extend: {
    theme: {
      text: ['2xs'],
    },
  },
});

type ClassValue = string | number | false | null | undefined | ClassValue[];

const flatten = (values: ClassValue[], out: string[]): string[] => {
  for (const v of values) {
    if (!v && v !== 0) continue;
    if (Array.isArray(v)) flatten(v, out);
    else out.push(String(v));
  }
  return out;
};

/**
 * 클래스 이름 합치기: falsy 값은 건너뛰고, 충돌하는 Tailwind 유틸리티는 뒤에 온 것이 이긴다.
 * @example cn('px-4 py-2', isActive && 'bg-primary-800', className)
 */
export function cn(...values: ClassValue[]): string {
  return twMerge(flatten(values, []).join(' '));
}

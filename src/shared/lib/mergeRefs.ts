import type { Ref, RefCallback } from 'react';

/** 여러 ref 를 하나의 콜백 ref 로 합친다 (컴포넌트 내부 ref + 사용자 ref) */
export function mergeRefs<T>(...refs: (Ref<T> | undefined)[]): RefCallback<T> {
  return (node) => {
    for (const ref of refs) {
      if (typeof ref === 'function') ref(node);
      else if (ref) ref.current = node;
    }
  };
}

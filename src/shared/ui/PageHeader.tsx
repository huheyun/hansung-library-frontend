import type { ReactNode } from 'react';
import { cn } from '@/shared/lib/cn';

export interface PageHeaderProps {
  title: ReactNode;
  description?: ReactNode;
  /** 오른쪽 동작 (버튼 등). 좁은 화면에서는 아래로 내려간다 */
  actions?: ReactNode;
  /** 제목 위 작은 라벨 (섹션 이름 등) */
  eyebrow?: ReactNode;
  className?: string;
}

/** 페이지 제목 영역 (h1). 레이아웃 안 각 페이지 맨 위에 하나씩 둔다 */
export function PageHeader({ title, description, actions, eyebrow, className }: PageHeaderProps) {
  return (
    <header
      className={cn(
        'mb-6 flex flex-col gap-4 md:flex-row md:items-end md:justify-between lg:mb-8',
        className,
      )}
    >
      <div className="min-w-0">
        {eyebrow && <p className="mb-1 text-sm font-medium text-primary-600">{eyebrow}</p>}
        <h1 className="text-2xl font-bold tracking-tight text-gray-900 lg:text-[1.75rem] lg:leading-9">
          {title}
        </h1>
        {description && <p className="mt-1.5 text-sm text-gray-500 lg:text-base">{description}</p>}
      </div>
      {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
    </header>
  );
}

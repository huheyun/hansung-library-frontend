import {
  Feather,
  FlaskConical,
  Laptop,
  Palette,
  ScrollText,
  TrendingUp,
  Users,
  type LucideIcon,
} from 'lucide-react';
import type { BookCategory } from '@/shared/lib/categories';

/** 분류별 아이콘과 짧은 설명 (홈 '분야별 둘러보기') */
export const CATEGORY_META: Record<BookCategory, { icon: LucideIcon; hint: string }> = {
  'IT·컴퓨터': { icon: Laptop, hint: '프로그래밍 · 데이터 · AI' },
  인문: { icon: ScrollText, hint: '철학 · 역사 · 심리' },
  사회과학: { icon: Users, hint: '사회 · 정치 · 교육' },
  '경영·경제': { icon: TrendingUp, hint: '경영 전략 · 경제 · 마케팅' },
  자연과학: { icon: FlaskConical, hint: '수학 · 물리 · 생명과학' },
  '예술·디자인': { icon: Palette, hint: '디자인 · 미술 · 음악' },
  문학: { icon: Feather, hint: '소설 · 시 · 에세이' },
};

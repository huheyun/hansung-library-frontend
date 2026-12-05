/**
 * 상상 Chat 상수
 */

export const ASSISTANT_ICON = `${import.meta.env.BASE_URL}images/image3.png`;

export const LIBRARY_HOMEPAGE_URL = 'https://hsel.hansung.ac.kr/';

export const GREETING_MESSAGE = '안녕하세요! 무엇을 도와드릴까요?';

/** 대화 기록(history)으로 함께 보낼 최대 메시지 수 */
export const MAX_HISTORY_MESSAGES = 10;

/** 단과대학 → 학과 목록 */
export const DEPT_MAP: Record<string, string[]> = {
  크리에이티브인문예술대학: ['크리에이티브인문학부', '예술학부'],
  미래융합사회과학대학: ['사회과학부'],
  디자인대학: [
    '글로벌패션산업학부',
    'ICT디자인학부',
    '뷰티디자인매니지먼트학과',
    '뷰티매니지먼트학과(계)',
    '디지털콘텐츠디자인학과(계)',
    '인테리어디자인학과(계)',
  ],
  IT공과대학: [
    '컴퓨터공학부',
    '기계전자공학부',
    '산업시스템공학부',
    '스마트제품혁신건설팅학과(계)',
  ],
  창의융합대학: [
    '상상력인재학부',
    '문학문화콘텐츠학과',
    'AI응용학과',
    '융합보안학과',
    '미래모빌리티학과',
  ],
  미래플러스대학: [
    '융합행정학과',
    '호텔외식경영학과',
    '뷰티디자인학과',
    '비즈니스컨설팅학과',
    'ICT융합디자인학과',
    'AI·소프트웨어학과',
  ],
  글로벌인재대학: [
    '한국언어문화교육학과',
    '글로벌비즈니스인학과',
    '영상엔터테인먼트학과',
    '패션뷰티크리에이션학과',
    'SW융합학과',
    '글로벌벤처창업학과',
  ],
};

export const YEAR_OPTIONS = ['1학년', '2학년', '3학년', '4학년'];
export const SEMESTER_OPTIONS = ['1학기', '2학기'];

/** 한국십진분류(KDC) 주류 */
export const KDC_FIELDS = [
  '총류',
  '철학',
  '종교',
  '사회과학',
  '순수과학',
  '기술과학',
  '예술',
  '언어',
  '문학',
  '역사',
];

/** 학과 기준 추천을 지원하는 단과대학/학과/학년 (원본 백엔드 데이터 범위) */
export const RECOMMEND_ENABLED_COLLEGE = 'IT공과대학';
export const RECOMMEND_ENABLED_MAJOR = '컴퓨터공학부';
export const RECOMMEND_MAJOR_YEARS = ['2학년', '3학년', '4학년'];

/** 추천 질문 버튼 종류 */
export type SuggestionType =
  'hours' | 'return' | 'extend' | 'precautions' | 'graduate' | 'member' | 'disability';

/** 추천 질문 → 챗봇에 보낼 질문 문구 (원본 백엔드 프롬프트 입력값 유지) */
export const SUGGESTION_PROMPTS: Record<SuggestionType, string> = {
  hours: '한성대학교 학술정보관의 운영시간 안내',
  return: '한성대학교 학술정보관의 1. 도서 반납 / 2. 무인반납함/ 3. 연체 ',
  extend: '한성대학교 학술정보관의 1.도서 연장 2. 도서 예약 3. 도서 분실',
  precautions: '한성대학교 학술정보관 이용 시 주의사항 안내',
  graduate: '한성대학교 졸업생 및 휴학생 1.대출 2.필요서류 3.열람 ',
  member: '한성대학교 학술정보관 1.성북구민 2.종로구민 ',
  disability: '한성대학교 학술정보관의 1.책나래 서비스 / 2.신청가능 권수 안내',
};

/** 📦 도서 이용 안내 드롭다운 항목 */
export const LOAN_MENU_ITEMS: { type: SuggestionType; label: string }[] = [
  { type: 'return', label: '도서 반납/연체 안내' },
  { type: 'extend', label: '도서 연장/예약/분실' },
  { type: 'precautions', label: '도서관 이용 시 주의사항' },
  { type: 'graduate', label: '도서관 졸업생 이용안내' },
  { type: 'member', label: '도서관 성북/종로구민 이용안내' },
  { type: 'disability', label: '도서관 장애 학생지원제도' },
];

/** 메시지 표시용 시각 (HH:MM) */
export function formatTime(date: Date = new Date()): string {
  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

/**
 * 상상 Chat 데모 지식베이스 (MSW 목 서버 전용)
 *
 * ⚠️ 데모 데이터: 아래 운영시간 · 대출 규정 · 좌석 안내 등은 포트폴리오 시연을 위해 작성한
 *    "그럴듯한 예시"이며 한성대학교 학술정보관의 공식 정보가 아니다.
 *    모든 답변 끝에 데모 안내 문구를 붙이고, 출처 링크는 공식 홈페이지로 안내만 한다.
 *
 * - 원본 백엔드는 OpenAI RAG(services/rag_service.py)로 답했지만 재현 불가하므로
 *   키워드 매칭 시나리오로 대신한다.
 * - 도서 추천은 일반 서가 확장 데이터(books.general.ts)에서, 도서 위치 답변은 목 DB 전체에서 찾는다.
 *   두 답변 모두 done 이벤트에 구조화된 도서(books)를 함께 실어 화면이 표지 카드로 보여 준다.
 */
import { isRobotZoneLocation } from '@/shared/lib/zones';
import type { Book, ChatBookRef, ChatSource } from '@/shared/api/types';
import { LIBRARY_HOMEPAGE_URL } from '@/shared/lib/links';

export const DEMO_NOTICE =
  '※ 데모용 예시 안내입니다. 정확한 내용은 학술정보관 홈페이지에서 확인해 주세요.';

export interface ChatScenarioAnswer {
  /** 매칭된 시나리오 id (테스트 · 디버깅용) */
  scenarioId: string;
  answer: string;
  sources: ChatSource[];
  /** 답변 속 도서 카드 (추천 · 위치 안내) */
  books?: ChatBookRef[];
}

interface StaticScenario {
  id: string;
  /** 하나라도 포함되면 매칭 (위에서부터 순서대로 검사) */
  keywords: string[];
  answer: string;
  sources: ChatSource[];
}

const guideSource = (topic: string, snippet: string): ChatSource => ({
  title: `학술정보관 이용안내 › ${topic} (데모 요약)`,
  url: LIBRARY_HOMEPAGE_URL,
  snippet,
});

/**
 * 정적 안내 시나리오. 순서가 곧 우선순위다.
 * (예: "졸업생 … 대출" 은 대출 규정보다 졸업생 안내가 먼저, "책나래 … 권수" 는 장애 학생 지원이 먼저)
 */
const STATIC_SCENARIOS: StaticScenario[] = [
  {
    id: 'disability',
    keywords: ['책나래', '장애'],
    answer: [
      '장애 학생 지원제도를 안내해 드릴게요.',
      '',
      '**책나래 서비스**',
      '- 도서관 방문이 어려운 장애인 이용자에게 도서를 우편(택배)으로 무료 배송하고 회수하는 서비스예요.',
      '- 학술정보관에 장애 학생 이용자로 등록한 뒤 책나래 홈페이지에서 신청할 수 있어요.',
      '',
      '**신청 가능 권수**',
      '- 1회 최대 10권, 대출 기간 30일 (데모 예시 기준)',
      '- 대면 대출 시에도 일반 학부생보다 권수·기간을 우대해요.',
      '',
      '등록 절차가 궁금하면 대출 데스크에 문의해 주세요.',
    ].join('\n'),
    sources: [guideSource('장애 학생 지원', '책나래 서비스 · 1회 10권 / 30일 (데모 예시)')],
  },
  {
    id: 'graduate',
    keywords: ['졸업생', '휴학생', '동문'],
    answer: [
      '졸업생 · 휴학생 이용 안내예요.',
      '',
      '**대출**',
      '- 휴학생: 재학생과 같은 학생증으로 대출할 수 있어요.',
      '- 졸업생: 졸업생 회원으로 등록하면 5권 / 14일 대출이 가능해요. (데모 예시)',
      '',
      '**필요 서류**',
      '- 졸업생 회원 등록: 신분증 + 졸업증명서(또는 동문회원증)',
      '',
      '**열람**',
      '- 신분증을 제시하면 출입 게이트에서 임시 출입증을 받아 자료실을 열람할 수 있어요.',
    ].join('\n'),
    sources: [
      guideSource('졸업생 · 휴학생', '졸업생 회원 5권 / 14일, 신분증 + 졸업증명서 (데모 예시)'),
    ],
  },
  {
    id: 'member',
    keywords: ['구민', '지역주민', '지역 주민', '외부인'],
    answer: [
      '지역 주민 이용 안내예요.',
      '',
      '**성북구민**',
      '- 지역 협력 프로그램으로 자료실 열람과 대출(3권 / 14일)을 이용할 수 있어요.',
      '- 신분증과 주소지 확인 서류를 지참해 대출 데스크에서 회원증을 발급받으세요.',
      '',
      '**종로구민**',
      '- 성북구민과 같은 절차로 등록하며, 열람 위주로 이용할 수 있어요.',
      '',
      '시험 기간에는 재학생 우선으로 외부인 출입이 제한될 수 있어요.',
    ].join('\n'),
    sources: [guideSource('지역 주민 이용', '성북·종로구민 회원증 발급, 3권 / 14일 (데모 예시)')],
  },
  {
    // "스터디룸 예약", "좌석 연장" 이 도서 예약/연장으로 가지 않도록 extend 보다 먼저 검사
    id: 'seats',
    keywords: ['열람실', '좌석', '자리', '스터디룸', '세미나실', '그룹'],
    answer: [
      '열람실 · 스터디룸 안내예요.',
      '',
      '**열람실**',
      '- 1층 키오스크나 모바일 앱에서 좌석을 배정받아요.',
      '- 1회 4시간 이용, 종료 30분 전부터 연장할 수 있어요.',
      '- 노트북 이용은 지정된 노트북 존 좌석에서만 가능해요.',
      '',
      '**그룹 스터디룸**',
      '- 3~8인, 홈페이지에서 하루 최대 2시간 예약할 수 있어요.',
      '- 예약 시간 15분이 지나도 입실하지 않으면 자동 취소돼요.',
    ].join('\n'),
    sources: [
      guideSource('열람실', '키오스크/앱 좌석 배정, 1회 4시간 (데모 예시)'),
      guideSource('그룹 스터디룸', '3~8인, 1일 최대 2시간 예약 (데모 예시)'),
    ],
  },
  {
    id: 'return',
    keywords: ['반납', '연체', '무인반납'],
    answer: [
      '도서 반납과 연체 안내예요.',
      '',
      '**도서 반납**',
      '- 운영시간에는 1층 대출 데스크에서 반납할 수 있어요.',
      '- 부록(CD 등)이 있는 자료는 데스크로 반납해 주세요.',
      '',
      '**무인반납함**',
      '- 학술정보관 정문 옆 무인반납함은 24시간 이용할 수 있어요.',
      '- 반납 처리는 다음 운영일 오전에 일괄 반영돼요.',
      '',
      '**연체**',
      '- 연체된 일수만큼 대출이 정지돼요. (예: 3일 연체 → 반납일부터 3일간 대출 정지)',
      '- 연체 중에는 대출 연장과 예약도 할 수 없어요.',
    ].join('\n'),
    sources: [
      guideSource('반납 · 연체', '데스크/무인반납함(24시간), 연체일수만큼 대출 정지 (데모 예시)'),
    ],
  },
  {
    id: 'extend',
    keywords: ['연장', '예약', '분실'],
    answer: [
      '도서 연장 · 예약 · 분실 안내예요.',
      '',
      '**도서 연장**',
      '- 반납 예정일 전에 홈페이지 [내 서재]에서 1회, 14일 연장할 수 있어요.',
      '- 예약자가 있거나 연체 중이면 연장할 수 없어요.',
      '',
      '**도서 예약**',
      '- 대출 중인 도서는 1인 최대 3권까지 예약할 수 있어요.',
      '- 반납 알림을 받은 뒤 3일 안에 대출하지 않으면 예약이 취소돼요.',
      '',
      '**도서 분실**',
      '- 대출 데스크에 분실 신고 후 같은 도서(동일 판)로 변상해요.',
      '- 절판 등으로 구할 수 없으면 데스크에서 대체 자료를 안내받아요.',
    ].join('\n'),
    sources: [
      guideSource('연장 · 예약 · 분실', '연장 1회 14일, 예약 3권, 동일 도서 변상 (데모 예시)'),
    ],
  },
  {
    id: 'precautions',
    keywords: ['주의사항', '주의 사항', '에티켓', '금지'],
    answer: [
      '학술정보관 이용 시 주의사항이에요.',
      '',
      '- 뚜껑 있는 음료 외 음식물은 반입할 수 없어요.',
      '- 열람실 좌석을 오래 비울 때는 좌석을 반납해 주세요. (자리 맡기 금지)',
      '- 통화는 계단실 등 지정 장소에서 해 주세요.',
      '- 대출하지 않은 자료를 가지고 나가면 출입 게이트 경보가 울려요.',
      '- 자료에 밑줄을 긋거나 훼손하면 변상해야 해요.',
    ].join('\n'),
    sources: [
      guideSource('이용 수칙', '음식물 반입 제한, 좌석 반납, 자료 훼손 시 변상 (데모 예시)'),
    ],
  },
  {
    id: 'hours',
    keywords: ['운영시간', '운영 시간', '오픈', '마감', '몇 시', '몇시', '개관', '휴관'],
    answer: [
      '학술정보관 운영시간을 안내해 드릴게요.',
      '',
      '**자료실 (대출 · 반납)**',
      '- 학기 중: 평일 09:00 ~ 21:00, 토요일 09:00 ~ 13:00',
      '- 방학 중: 평일 09:00 ~ 17:00',
      '- 일요일 · 공휴일은 휴관해요.',
      '',
      '**열람실**',
      '- 매일 06:00 ~ 24:00 (시험 기간 연장 운영)',
    ].join('\n'),
    sources: [guideSource('운영시간', '자료실 평일 09:00~21:00, 열람실 06:00~24:00 (데모 예시)')],
  },
  {
    id: 'loan',
    keywords: ['대출', '권수', '빌리', '빌릴'],
    answer: [
      '도서 대출 규정이에요.',
      '',
      '**대출 권수 / 기간**',
      '- 학부생: 10권 / 14일',
      '- 대학원생: 20권 / 30일',
      '- 교직원: 30권 / 60일',
      '',
      '**대출 방법**',
      '- 학생증(모바일 학생증 포함)으로 1층 대출 데스크나 무인대출기에서 대출해요.',
      '- 연장은 1회 14일, 연체 시 연체일수만큼 대출이 정지돼요.',
    ].join('\n'),
    sources: [guideSource('대출 규정', '학부생 10권 / 14일, 연장 1회 (데모 예시)')],
  },
  {
    id: 'greeting',
    keywords: ['안녕', '반가', '고마', '감사'],
    answer: [
      '안녕하세요! 상상챗의 **상상부기**예요.',
      '운영시간, 대출 · 반납 · 연장 규정, 열람실 이용, 도서 추천 같은 질문에 답해 드릴 수 있어요.',
    ].join('\n'),
    sources: [],
  },
];

const FALLBACK_ANSWER = [
  '죄송해요, 그 질문에는 아직 답변을 준비하지 못했어요.',
  '',
  '데모 모드에서는 아래와 같은 질문에 답할 수 있어요.',
  '- 운영시간 / 오픈 · 마감 시간',
  '- 대출 권수 · 기간, 반납 · 연체, 연장 · 예약 · 분실',
  '- 열람실 · 스터디룸 이용',
  '- 학년 · 분야별 도서 추천 (**책 추천** 버튼)',
  '- 소장 도서 위치 (예: "클린 코드 어디 있어?")',
].join('\n');

/* ------------------------------------------------------------------ */
/* 도서 추천 · 도서 위치 (목 DB 도서 사용)                                */
/* ------------------------------------------------------------------ */

const KDC_FIELDS = [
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

/** "풍고집 1" → "풍고집" (공백 뒤 권차만 뗀다. "1984" 는 그대로) */
const seriesName = (title: string) => title.replace(/\s+\d+$/, '').trim();

function groupBySeries(books: Book[]): Map<string, Book[]> {
  const groups = new Map<string, Book[]>();
  for (const book of books) {
    const key = seriesName(book.title);
    const list = groups.get(key) ?? [];
    list.push(book);
    groups.set(key, list);
  }
  return groups;
}

function shelfStatusLabel(book: Book): string {
  switch (book.status) {
    case 'not-available':
      // 일반 서가 도서는 "대출 중", 로봇 구역 도서는 스캔에서 찾지 못한 상태
      return isRobotZoneLocation(book.location) ? '서가 미확인' : '대출 중';
    case 'misplaced':
    case 'wrong-location':
      return '정리 중';
    default:
      return '서가 비치';
  }
}

function bookSource(book: Book): ChatSource {
  return {
    title: book.title,
    snippet: `${book.author} · ${shelfStatusLabel(book)}`,
    barcode: book.barcode,
    location: book.location,
  };
}

/** 화면 카드용 구조화 도서 (done 이벤트의 books) */
function bookRef(book: Book, reason?: string): ChatBookRef {
  return {
    barcode: book.barcode,
    title: book.title,
    author: book.author,
    location: book.location,
    call_number: book.call_number,
    status: book.status,
    publisher: book.publisher,
    year: book.year,
    kdc: book.kdc,
    category: book.category,
    image_url: book.image_url,
    ...(reason ? { reason } : {}),
  };
}

/** 같은 조건이면 늘 같은 결과가 나오도록 하는 간단한 문자열 해시 */
function hashString(text: string): number {
  let h = 0;
  for (let i = 0; i < text.length; i++) h = (h * 31 + text.charCodeAt(i)) >>> 0;
  return h;
}

const byPopularity = (a: Book, b: Book) => (b.loanCount ?? 0) - (a.loanCount ?? 0);

/** 추천 이유 한 줄 (학년 · 분야 · 대출 수 기반) */
function recommendReason(book: Book, year: string, index: number): string {
  const loans = book.loanCount ? `누적 대출 ${book.loanCount}회로 많이 찾는 책이에요.` : '';
  const level =
    year === '1학년'
      ? [
          '입문서로 부담 없이 시작하기 좋아요.',
          '교양 수업과 함께 읽기 좋아요.',
          '첫 학기 독서 목록으로 추천해요.',
        ]
      : [
          '전공 공부의 기초를 다지는 데 도움이 돼요.',
          '수업 내용을 넓혀 읽기 좋아요.',
          '한 학기 동안 곁에 두고 보기 좋아요.',
        ];
  return [level[index % level.length], loans].filter(Boolean).join(' ');
}

const RECOMMEND_COUNT = 3;

/**
 * 학년 · 학과 · 학기 · 분야로 일반 서가(확장 데이터)에서 도서를 고른다.
 * - 분야(KDC 주류)가 같은 책을 대출 수 순으로 모아, 조건별로 결정적인 위치에서 3권을 고른다.
 * - 그 분야 책이 모자라면 전체 인기 도서로 채우고 그 사실을 밝힌다.
 */
function recommendBooks(question: string, books: Book[]): ChatScenarioAnswer {
  const year = question.match(/[1-4]학년/)?.[0] ?? '';
  const semester = question.match(/[12]학기/)?.[0] ?? '';
  const major = question.match(/(\S+(?:학부|학과))/)?.[1] ?? '';
  const field = KDC_FIELDS.find((f) => question.includes(f)) ?? '';
  // 분야를 고르지 않았는데 컴퓨터 계열 학과면 총류(004~005 컴퓨터)로 본다
  const mainClass = field
    ? String(KDC_FIELDS.indexOf(field))
    : /컴퓨터|소프트웨어|AI/.test(major)
      ? '0'
      : '';

  const pool = [...books].sort(byPopularity);
  if (pool.length === 0) {
    return { scenarioId: 'recommend', answer: FALLBACK_ANSWER, sources: [] };
  }

  const matching = mainClass ? pool.filter((b) => b.kdc?.charAt(0) === mainClass) : pool;
  const seed = hashString(`${year}|${semester}|${major}|${field}`);
  // 인기 상위 몇 권 안에서 조건별로 돌려 가며 고른다 (같은 조건 → 같은 결과)
  const window = matching.slice(0, Math.max(RECOMMEND_COUNT, Math.min(matching.length, 8)));
  const start = window.length > 0 ? seed % window.length : 0;
  const picks: Book[] = [];
  for (let i = 0; i < window.length && picks.length < RECOMMEND_COUNT; i++) {
    picks.push(window[(start + i) % window.length]);
  }
  const shortage = picks.length < RECOMMEND_COUNT;
  for (const book of pool) {
    if (picks.length >= RECOMMEND_COUNT) break;
    if (!picks.includes(book)) picks.push(book);
  }

  const who = [year, major, '학생'].filter(Boolean).join(' ');
  const when = semester ? `${semester}에 ` : '';
  const header = !field
    ? `${who}이 ${when}읽기 좋은 책을 골라 봤어요.`
    : matching.length === 0
      ? `데모 장서에는 아직 **${field}** 분야 도서가 없어요.\n대신 ${who}이 ${when}많이 읽는 책을 골라 봤어요.`
      : shortage
        ? `**${field}** 분야 도서가 많지 않아, 인기 도서를 함께 골라 봤어요.`
        : `${who}을 위한 ${when}**${field}** 분야 추천 도서예요.`;

  const refs = picks.map((book, i) => bookRef(book, recommendReason(book, year, i)));
  const lines = picks.map(
    (book, i) =>
      // 위치 · 표지는 카드가 보여 주므로 본문은 제목과 추천 이유만 짧게 (카드가 없는 백엔드에서도 읽히는 문장)
      `${i + 1}. **『${book.title}』** — ${book.author} (${book.location})\n   ${refs[i].reason}`,
  );

  return {
    scenarioId: 'recommend',
    answer: [
      header,
      '',
      ...lines,
      '',
      '아래 카드를 누르면 서가 위치와 상세 정보를 볼 수 있어요.',
    ].join('\n'),
    sources: picks.map(bookSource),
    books: refs,
  };
}

function lookupBooks(question: string, books: Book[]): ChatScenarioAnswer | null {
  const groups = groupBySeries(books);
  const compact = question.replace(/\s+/g, '');
  // 두 글자 이하 제목은 일반 문장과 우연히 겹치기 쉬워 제외한다
  const matched = [...groups.entries()].filter(([name]) => {
    const key = name.replace(/\s+/g, '');
    return key.length >= 3 && compact.includes(key);
  });
  if (matched.length === 0) return null;

  const found = matched.flatMap(([, volumes]) => volumes);
  const lines = found.map(
    (b) => `- **『${b.title}』** (${b.author}) → ${b.location} · ${shelfStatusLabel(b)}`,
  );
  return {
    scenarioId: 'lookup',
    answer: [`찾으시는 도서의 위치예요.`, '', ...lines].join('\n'),
    sources: found.slice(0, 5).map(bookSource),
    books: found.slice(0, 6).map((b) => bookRef(b)),
  };
}

/* ------------------------------------------------------------------ */

const withNotice = (answer: string) => `${answer}\n\n${DEMO_NOTICE}`;

/**
 * 질문에 맞는 데모 답변을 고른다.
 * @param books 현재 목 DB 도서 (추천 · 위치 답변에 사용)
 */
export function resolveChatScenario(question: string, books: Book[]): ChatScenarioAnswer {
  const q = question.trim();

  if (/추천|읽을만한|읽을 만한/.test(q)) {
    // 추천은 일반 서가(확장 데이터, 분류·대출 수 있음)에서 고른다. 로봇 구역 고문헌은 제외
    const rec = recommendBooks(
      q,
      books.filter((b) => !isRobotZoneLocation(b.location)),
    );
    return { ...rec, answer: withNotice(rec.answer) };
  }

  const lookup = lookupBooks(q, books);
  if (lookup) return { ...lookup, answer: withNotice(lookup.answer) };

  const scenario = STATIC_SCENARIOS.find((s) => s.keywords.some((k) => q.includes(k)));
  if (scenario) {
    return {
      scenarioId: scenario.id,
      answer: scenario.id === 'greeting' ? scenario.answer : withNotice(scenario.answer),
      sources: scenario.sources,
    };
  }

  return { scenarioId: 'fallback', answer: FALLBACK_ANSWER, sources: [] };
}

/**
 * 답변을 스트리밍용 조각으로 나눈다. (공백 포함 최대 3글자 단위, 이어 붙이면 원문과 동일)
 */
export function tokenizeAnswer(answer: string): string[] {
  return answer.match(/\s*\S{1,3}|\s+/g) ?? [];
}

/** 대략적인 토큰 수 추정 (데모 usage 표시용, 실제 토크나이저 아님) */
export function estimateTokens(text: string): number {
  return Math.ceil(text.length / 1.5);
}

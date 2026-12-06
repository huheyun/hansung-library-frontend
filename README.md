# 한성대학교 학술정보관 – 자율주행 서가 스캐너 로봇 프론트엔드

한성대학교 공학경진대회에서 **은상**을 받은 **자율주행 서가 스캐너 로봇** 프로젝트의 태블릿용 웹 프론트엔드입니다.
로봇이 서가를 따라 이동하며 책 바코드를 읽으면, 백엔드가 기대 배열과 비교해 **누락 / 순서 오류 / 잘못된 위치**를 판정하고, 이 화면이 그 결과를 사서와 이용자에게 보여 줍니다.

> 이 저장소는 원본 팀 저장소 [HSU-Library/hansung-library-frontend](https://github.com/HSU-Library/hansung-library-frontend)의 **포크**입니다.
> 대회 이후 **백엔드와 로봇 하드웨어 없이 혼자 실행되는 데모(standalone)** 로 다듬는 중입니다.

## 이 포크가 하는 일

원본 백엔드(Flask)는 Raspberry Pi/Jetson SSH 제어, OpenAI 기반 RAG 챗봇, 저장소에 포함되지 않은 CSV 데이터에 의존해서 지금은 그대로 재현할 수 없습니다.
그래서 이 포크는 백엔드 코드를 **API 명세와 데이터 출처로만** 쓰고, 프론트가 호출하는 모든 API를 브라우저 안에서 [MSW](https://mswjs.io/)로 흉내 냅니다.

- **목 API**: `/api/books`, `/api/search`, `/api/scan`, `/api/scan_exit`, `/api/robot_status`, `/api/set_robot_status`, `/api/update_book_status`, `/api/chat`, `/api/book-click`, `/api/book-cancel`, `/api/admin/login` 모두 MSW 핸들러로 응답합니다. 개발 서버와 프로덕션 빌드 둘 다에서 동작합니다.
- **데이터**: 원본 백엔드의 `books.json`(28권)을 fixture로 씁니다. 상태는 메모리에만 있어서 새로고침하면 초기화됩니다.
- **서가 판정 로직**: 백엔드의 `update_book_status_logic`(Python)을 순수 TypeScript 함수(`src/shared/domain/shelfStatus.ts`)로 옮겼습니다. 원본 Python 함수를 직접 실행해 얻은 결과로 테이블 테스트를 만들어 동작이 같은지 확인합니다. 단, 의도적으로 다른 점이 하나 있습니다: 빈 스캔(바코드 0개, 또는 전부 다른 칸 책)이면 원본은 `IndexError`로 500을 돌려주지만, 이 포트와 목 `/api/update_book_status`는 200으로 응답하고 해당 칸 전체를 누락으로 처리합니다.
- **스캔 시뮬레이터**: 관리자 화면에서 스캔을 시작하면 로봇 상태가 `scanning`이 되고, 칸마다 2~4초씩 서가 4칸을 차례로 지나갑니다. 회차마다 일부 칸에 누락, 순서 섞기, 다른 칸 책 섞기를 넣은 스캔 결과로 도서 상태가 바뀌고, 다 돌면 `complete`가 됩니다. 진행 상황은 진행 표시줄과 서가 화면에 실시간으로 반영됩니다.
- **챗봇**: 실제 LLM 대신 시나리오 기반 목 답변(운영시간, 대출·반납 규정, 도서 위치, 학년·분야별 추천 등)을 SSE(`text/event-stream`)로 토큰 단위로 흘려보내고, 화면은 `ReadableStream`으로 받아 그대로 그립니다. 목 답변은 **데모용이며 학술정보관 공식 정보가 아닙니다.**

`VITE_USE_MOCK=false`로 두면 MSW를 끄고 `VITE_API_BASE`의 실제 백엔드로 요청합니다. 챗봇 클라이언트는 원본 Flask의 JSON 응답(`{answer, sources, ...}`)도 처리합니다.
단, 원본 Flask 백엔드에는 `/api/admin/login`이 없으므로 이 모드에서는 **관리자 화면(`/admin/*`)에 들어갈 수 없습니다**(인증 화면에 그 사유가 표시됩니다). 관리자 기능은 데모 모드에서 쓰거나, 백엔드에 같은 규격(`POST {code}` → `{token}`, 틀리면 401)의 엔드포인트를 추가해야 합니다.

> **주의 (MSW와 보안 컨텍스트)**: MSW는 Service Worker를 쓰므로 `localhost` 또는 HTTPS에서만 동작합니다. 태블릿에서 `http://<LAN-IP>:3000`처럼 HTTP로 접속하면 목 서버가 켜지지 않아 API가 모두 실패하며, 이때 화면 상단에 경고가 표시됩니다. 태블릿 확인은 HTTPS 터널(예: `npx localtunnel`, ngrok)이나 HTTPS 개발 서버를 쓰세요.

## 화면

Milestone 2a에서 세 화면(이용자·챗봇·관리자)을 하나의 디자인 시스템(Pretendard, 한성대 남색 한 가지 포인트 색, lucide 아이콘, `src/shared/ui` 공용 컴포넌트)으로 다시 만들었습니다. 태블릿(768–1366px)과 데스크톱(1440px 이상)을 모두 고려한 반응형입니다.

| 경로 | 화면 | 설명 |
|---|---|---|
| `/` | 이용자 홈 | 입력 즉시 검색(디바운스, 한글 조합 중 요청 안 함, 초성 검색), 자동완성 combobox, 최근 검색어, `?q=` URL 동기화, 분야 필터, 목록/격자 보기, 인기 도서 TOP 10 레일, 분야별 둘러보기 |
| `/chat` | 상상챗 | 상상부기 첫 화면(추천·운영시간·홈페이지 카드, 이용 안내 칩), 스트리밍 답변과 안전한 마크다운, 추천 도서 카드, 단계형 추천 폼, 자동 높이 입력창, "새 메시지" 버튼 |
| `/admin/auth` | 관리자 인증 | 가운데 카드, 데모 코드 콜아웃과 '코드 넣기' 버튼, 입력란 아래 오류 표시 |
| `/admin` | 대시보드 | 로봇 구역 KPI 카드, 로봇 스캔 카드(시작/중지, 현재 칸·진행률·경과 시간, 마지막 스캔 요약), 칸별 상태, 즉시 검색, 바로가기 |
| `/admin/books` | 도서 목록 | 고정 헤더 표, 정렬, `?q=`와 동기화되는 디바운스 필터, 상태·구역 필터와 개수, 상태 배지 |
| `/admin/book-shelf` | 서가 상태 | 칸별 책등 타일, 개수가 붙은 상태 필터와 범례, 스캔 중인 칸 강조와 바뀐 책 애니메이션(모션 줄이기 존중) |

모든 화면의 도서는 같은 **도서 상세 시트** 하나로 열립니다. 이용자 화면(검색·상상챗)에서는 서가 위치와 '로봇으로 위치 안내'가, 관리자 화면에서는 칸 안 순서와 로봇 구역 표시가 함께 나옵니다.

### 스크린샷

저장소에는 스크린샷 이미지를 넣지 않습니다. 직접 보려면 `npm run dev`로 띄운 뒤 768, 1024, 1440px(대시보드와 홈은 1920px도) 폭에서 위 경로를 열어 보세요. 관리자 화면은 인증 화면에 표시되는 데모 코드로 들어갈 수 있고, 대시보드에서 '스캔 시작'을 누르면 진행 카드와 서가 화면이 실시간으로 바뀝니다.

### 데모 관리자 코드

데모 모드의 관리자 코드는 **인증 화면에 힌트로 표시**됩니다. 기본값은 없고, `VITE_DEMO_ADMIN_CODE`를 비워 두면 페이지를 열 때마다 4자리 난수 코드가 새로 만들어집니다(고정하려면 `.env`에 지정).
목 서버가 코드를 검사해 토큰을 내주며, 토큰은 `sessionStorage`에 저장됩니다. 실제 보안 기능이 아니라 데모용 흐름입니다.

## 기술 스택

| 구분 | 사용 기술 |
|---|---|
| 언어 / UI | TypeScript (strict), React 19 |
| 빌드 | Vite |
| 라우팅 | React Router 7 (라우트 단위 `React.lazy` + `Suspense`, ErrorBoundary) |
| 서버 상태 | TanStack Query 5 (폴링은 `refetchInterval`) |
| HTTP | axios (챗봇 스트리밍만 `fetch` + `ReadableStream`) |
| 목 서버 | MSW 2 (브라우저: Service Worker, 테스트: Node) |
| 스타일 | 화면별 일반 CSS 파일 (Tailwind CSS 4가 설정되어 있으나 현재 거의 쓰지 않음) |
| 테스트 | Vitest, Testing Library, jsdom, MSW Node 서버 |
| 품질 | ESLint 9 (typescript-eslint, react-hooks), Prettier, GitHub Actions |

## 실행 방법

Node.js 22와 npm이 필요합니다.

```bash
npm ci
cp .env.example .env   # 선택: 기본값 그대로면 생략해도 됩니다
npm run dev            # http://localhost:3000
```

프로덕션 빌드도 목 서버와 함께 동작합니다.

```bash
npm run build
npm run preview        # http://localhost:4173
```

### 환경 변수 (`.env.example`)

| 변수 | 기본값 | 설명 |
|---|---|---|
| `VITE_USE_MOCK` | `true` | `false`면 MSW를 켜지 않고 실제 백엔드로 요청 |
| `VITE_API_BASE` | (비움) | 실제 백엔드 주소. 비우면 같은 출처로 요청 |
| `VITE_DEMO_ADMIN_CODE` | (비움 → 로드마다 난수) | 목 서버가 허용하는 관리자 코드 |

## 스크립트

| 명령 | 설명 |
|---|---|
| `npm run dev` | 개발 서버 (포트 3000) |
| `npm run build` | 타입 검사(`tsc -b`) 후 프로덕션 빌드 |
| `npm run preview` | 빌드 결과 미리보기 (포트 4173) |
| `npm run typecheck` | TypeScript 타입 검사 |
| `npm run lint` | ESLint |
| `npm run format` / `format:check` | Prettier 적용 / 검사 |
| `npm run test` | Vitest 1회 실행 |
| `npm run test:watch` | Vitest 감시 모드 |

GitHub Actions(`.github/workflows/ci.yml`)가 push와 pull request마다 typecheck, lint, format check, test, build를 실행합니다.

## 구조

기능 단위 폴더를 쓰고, 여러 기능이 함께 쓰는 코드는 `shared`, 목 서버는 `mocks`에 둡니다.

```text
src/
├── main.tsx              # 진입점: MSW 준비 후 렌더링
├── app/                  # App(라우트, Provider, lazy 로딩), 전역 CSS
├── features/
│   ├── auth/             # 관리자 인증 컨텍스트, ProtectedRoute, /admin/auth
│   ├── books/            # 이용자/관리자 홈, 도서 목록, 검색바, 도서 카드, 쿼리 훅
│   ├── scan/             # 스캔 시작/종료, 진행 표시줄, 로봇 상태 쿼리, 스캔 중 도서 동기화
│   ├── shelf/            # 서가 보기
│   └── chat/             # 챗봇: 페이지, 하위 컴포넌트, useChat/useRecommendForm, SSE 스트림 클라이언트
├── shared/
│   ├── api/              # axios 클라이언트, API 함수, 응답 타입
│   ├── domain/           # shelfStatus: 백엔드 판정 로직의 TS 이식
│   ├── lib/              # 도서 상태 계산, SSE 파서 등 공용 유틸
│   └── ui/               # Header, PageLoader, ErrorBoundary, 토스트
├── mocks/
│   ├── fixtures/         # books.json(원본 28권), 챗봇 시나리오
│   ├── handlers/         # 엔드포인트별 MSW 핸들러
│   ├── sim/              # 시간 기반 스캔 시뮬레이터
│   └── db.ts             # 메모리 목 DB
└── test/                 # Vitest 공통 설정 (MSW Node 서버, 매 테스트 후 상태 초기화)

docs/
├── ROADMAP.md            # 포크 목표(G1~G8)와 다음 마일스톤
└── reference/            # 원본 백엔드 코드와 데이터 (명세 참고용, 실행하지 않음)
```

## 로드맵

진행 중인 목표와 완료 기준은 [docs/ROADMAP.md](docs/ROADMAP.md)에 있습니다.
다음 마일스톤에는 실시간 로봇 대시보드, SVG 서가 맵, Playwright E2E, 접근성 개선, 데모 배포가 있습니다.

## 원작자와 출처

- 원본 프로젝트: 한성대학교 공학경진대회 출품작, **HSU-Library** 팀
  - 프론트엔드: [HSU-Library/hansung-library-frontend](https://github.com/HSU-Library/hansung-library-frontend) ([기여자 목록](https://github.com/HSU-Library/hansung-library-frontend/graphs/contributors))
  - 백엔드: [HSU-Library/hansung-library-backend](https://github.com/HSU-Library/hansung-library-backend)
- 화면 기획과 원래 기능은 원본 팀의 작업입니다. 이 포크는 그 위에서 구조 개편, 목 서버, 테스트, 문서를 더했습니다.
- `docs/reference/`의 백엔드 코드와 `books.json`은 원본 백엔드 저장소에서 가져왔습니다.

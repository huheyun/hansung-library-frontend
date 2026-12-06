# Standalone Development Roadmap

이 포크는 공학경진대회(은상) 이후, **백엔드·로봇 하드웨어 없이 독립 실행되는 포트폴리오용 프론트엔드**로 디벨롭하는 것을 목표로 한다.
원본 백엔드(`HSU-Library/hansung-library-backend`)는 Raspberry Pi/Jetson SSH, OpenAI RAG, gitignore된 CSV에 의존해 재현 불가하므로, **백엔드 코드는 API 명세와 데이터 출처로만 사용**하고 모든 API는 MSW로 시뮬레이션한다.

## Milestone 1 — Standalone Foundation (현재)

| # | 목표 | 완료 기준 (Definition of Done) |
|---|---|---|
| G1 | Vite + TypeScript 전환 | CRA(`react-scripts`) 제거. `tsconfig` strict. `npm run dev / build / typecheck / lint / test` 모두 통과. 패키지 매니저는 npm 하나로 통일(`pnpm-lock.yaml` 제거). |
| G2 | 백엔드 없이 실행 | MSW가 dev·production 빌드 모두에서 동작(`VITE_USE_MOCK`, 기본 `true`). 원본 백엔드 `books.json`(28권)을 fixture로 사용. 프론트가 호출하는 모든 엔드포인트(`/api/books`, `/api/search`, `/api/scan`, `/api/scan_exit`, `/api/robot_status`, `/api/set_robot_status`, `/api/update_book_status`, `/api/chat`, `/api/book-click`, `/api/book-cancel`)에 핸들러 존재. |
| G3 | 도메인 로직 이식 | 백엔드 `update_book_status_logic`(누락 / 순서 오류 / 잘못된 위치 판정)을 순수 TS 함수로 이식하고 Vitest 단위 테스트로 Python 동작과 동일함을 검증(빈 스캔 등 엣지 케이스 포함). ※ 원본이 `IndexError`(500)로 죽는 빈 스캔만은 의도적으로 "칸 전체 누락"(200)으로 처리한다(`shelfStatus.ts`·README에 명시). |
| G4 | 스캔 시뮬레이터 | 스캔 시작 시 로봇 상태가 `scanning`으로 바뀌고, 서가를 순차 통과하며 일부 책을 누락·순서 뒤섞기·타 서가 혼입시킨 스캔 결과로 상태가 갱신되고, 끝나면 `complete`. 관리자 화면에서 그 과정이 보인다. |
| G5 | 데이터 계층 | TanStack Query로 서버 상태 관리, polling은 `refetchInterval`. `alert()` 전부 제거 → 토스트. 라우트 단위 ErrorBoundary. |
| G6 | 챗봇 리팩터링 | 672줄 `Chat.jsx`를 훅·하위 컴포넌트·상수로 분리. 시나리오 기반 mock 응답을 **실제 스트림**(ReadableStream)으로 받아 토큰 단위 렌더링, 출처(sources) 표시. 가짜 `setInterval` 스트리밍 제거. |
| G7 | 레이아웃 | `transform: scale(0.67)` 전역 해킹 제거, 태블릿(768–1366px)·데스크톱에서 자연스러운 반응형. |
| G8 | 품질 인프라 | GitHub Actions(lint·typecheck·test·build). README를 실제 스택·데모 모드 설명에 맞게 갱신. |

## Milestone 2a — UI/UX Redesign (통합 완료, 브랜치 `dev/ui-redesign`)

방향(사용자 결정): **클린 & 미니멀**(토스·Linear 톤). 흰 바탕과 넉넉한 여백, 한성대 남색을 유일한 포인트 색으로 쓴다. Pretendard 폰트, 이모지는 라인 아이콘(lucide)으로 바꾼다. **태블릿(768–1366px)과 데스크톱(1440px+) 모두 어색하지 않은 반응형.** 마스코트 '상상부기'는 유지하고 크기와 배치만 다듬는다. 사용자·챗봇·관리자 세 화면을 하나의 디자인 시스템으로 통일한다.

| # | 목표 | 완료 기준 |
|---|---|---|
| D1 | 디자인 시스템 | Tailwind v4 `@theme` 토큰(색·타이포·간격·radius·shadow·상태 색). 공용 컴포넌트(`src/shared/ui`): Button, IconButton, Input, Card, Badge, SegmentedControl, Skeleton, EmptyState, Dialog/Sheet, BookCover. 레이아웃: UserLayout, AdminLayout(데스크톱 사이드바 / 태블릿 상단 탭). 기존 개별 CSS 파일은 대체되면 삭제한다. |
| D2 | 데모 데이터 확장 | 원본 28권(1F-a-1~4, 로봇 스캔 구역)은 그대로 두고 일반 도서 100~150권을 추가(제목, 저자, 출판사, 연도, KDC 분류, 서가 위치, 대출 수). 스캔 시뮬레이터는 로봇 구역만 돈다. 표지는 외부 이미지 없이 제목과 분류 색으로 자동 생성(BookCover). 인기 순위는 대출 수 기준. |
| D3 | 검색 UX | 입력 즉시 검색(디바운스 ~250ms), **한글 IME 조합 중 요청 금지**, 이전 요청 취소(AbortSignal), 이전 결과 유지(placeholderData), 자동완성 combobox(키보드 ↑↓ Enter Esc, ARIA), 일치 부분 하이라이트, **초성 검색**(ㄷㅁㅇ → 데미안), 최근 검색어, URL `?q=` 동기화(뒤로 가기·공유), 스켈레톤·빈 상태·오류 상태, 도서 상세 시트(위치 + 로봇 안내). |
| D4 | 관리자 리디자인 | 대시보드(KPI 카드 + 로봇 상태·진행률 카드), 서가 화면(절제된 상태 색 + 범례, 상태별 개수가 붙은 필터, 스캔 중 바뀐 칸 강조 애니메이션, 겹치던 통계 상자 제거), 도서 표(고정 헤더, 정렬, 디바운스 필터, 상태 배지), 인증 화면. |
| D5 | 챗봇 리디자인 | 같은 디자인 시스템, 자동 높이 입력창(Enter 전송 / Shift+Enter 줄바꿈, IME 조합 가드), 위로 스크롤하면 "새 메시지" 버튼, 추천 흐름을 단계형 폼으로, 답변 속 추천 도서를 카드로 보여주고 상세로 연결. |
| D6 | 품질 | 768 / 1024 / 1440px 스크린샷으로 시각 확인, 가로 스크롤 없음, 키보드로 모든 기능 사용 가능, `prefers-reduced-motion` 존중, typecheck·lint·test·build 통과. |

### 진행 상황 (2026-12-06, `dev/ui-redesign`에 통합)

| # | 상태 | 메모 |
|---|---|---|
| D1 | 완료 | 토큰·공용 컴포넌트·UserLayout/AdminLayout. 페이지별 CSS 파일과 `index.css`의 레거시 호환 블록을 모두 지웠다. 도서 상세 시트는 이용자·챗봇·관리자가 같은 컴포넌트 하나(`features/books/components/BookDetailSheet`)를 쓴다. |
| D2 | 완료 | 일반 도서 126권 추가(전체 154권), 생성 표지, 대출 수 기준 인기 순위. 로봇 구역 원본 28권의 외부 표지 일부는 404가 날 수 있으며 그때는 생성 표지로 대신한다. 원본 28권은 서지 정보는 그대로 두고 상태만 "지난 점검에서 모두 제자리"인 기준 상태로 시작한다(원본은 전부 `available:false`라 스캔 전부터 '책 없음 100%'로 보였다). |
| D3 | 완료 | IME 가드는 조합 중에도 디바운스를 계속하고 끝 글자가 낱자모인 값만 건너뛴다(IME가 마지막 음절을 조합 중으로 두기 때문). 서가에 없는 책은 로봇 안내를 막는다. 남은 것: 상세 시트가 열린 상태는 URL에 남지 않아 뒤로 가기로 닫히지 않는다. 자동완성 후보를 고르면 상세 대신 그 제목으로 검색한다. |
| D4 | 완료 | 스캔 경과·소요 시간은 백엔드에 시각 정보가 없어 클라이언트가 관찰한 시점으로 잰다. 로봇 상태 쿼리에서 기록하므로 관리자 화면 어디서 폴링하든 맞지만, 새로고침하거나 관리자 화면 밖에 있는 동안 끝나면 정확하지 않다. 태블릿 고정 헤더 위치는 관리자 상단 바 높이에 맞춘 고정값이다. |
| D5 | 완료 | 768×538 가로 화면에서는 첫 화면의 이용 안내 칩이 접힌 아래에 있어 스크롤해야 보인다. |
| D6 | 대부분 완료 | typecheck·lint·test(195개)·build·format:check 통과. 7개 경로를 768/1024/1440px(홈·대시보드는 1920px도)로 찍어 확인했고 가로 스크롤은 없었다. 스캔 진행 UI도 스크린샷으로 확인했다. 남은 것: 자동 스크린샷 스크립트가 머신 부하가 높을 때 가끔 멈춘다. 빠르게 연속 이동하는 스크립트에서만 "Failed to update a ServiceWorker … Not found" 콘솔 오류가 보였고 일반 이동에서는 재현되지 않았다. 키보드·reduced-motion은 컴포넌트 테스트와 코드로 확인했고 스크린 리더 실기 점검은 하지 않았다. |

## Milestone 2b — Showcase (다음)
- 실시간 로봇 대시보드 (스캔 이벤트 스트림, 진행률, 오배치 하이라이트)
- SVG 서가 맵 시각화 (검색 결과 위치 하이라이트)
- Playwright E2E, Lighthouse/접근성 개선, 전후 지표 기록
- Vercel 데모 배포

## 원칙
- Milestone 1은 기존 디자인 톤을 유지하며 구조만 바꿨다. Milestone 2a부터는 위 디자인 방향을 따른다. 기능은 줄이지 않는다.
- 기능 단위 폴더: `src/features/{books,shelf,scan,chat,auth}`, 공용은 `src/shared`, mock은 `src/mocks`.
- 관리자 인증은 데모 모드에서 mock 서버 검증(`/api/admin/login`)으로 옮기고 하드코딩 기본값을 제거한다. (코드는 `VITE_DEMO_ADMIN_CODE` 또는 로드마다 생성되는 난수이며, 데모이므로 인증 화면에 공개한다.)

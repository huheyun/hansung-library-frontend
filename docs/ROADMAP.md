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

## Milestone 2 — Showcase (다음)
- 실시간 로봇 대시보드 (스캔 이벤트 스트림, 진행률, 오배치 하이라이트)
- SVG 서가 맵 시각화 (검색 결과 위치 하이라이트)
- Playwright E2E, Lighthouse/접근성 개선, 전후 지표 기록
- Vercel 데모 배포

## 원칙
- 기존 화면의 기능과 디자인 톤을 유지하며 구조를 바꾼다 (리디자인은 Milestone 2 이후).
- 기능 단위 폴더: `src/features/{books,shelf,scan,chat,auth}`, 공용은 `src/shared`, mock은 `src/mocks`.
- 관리자 인증은 데모 모드에서 mock 서버 검증(`/api/admin/login`)으로 옮기고 하드코딩 기본값을 제거한다. (코드는 `VITE_DEMO_ADMIN_CODE` 또는 로드마다 생성되는 난수이며, 데모이므로 인증 화면에 공개한다.)

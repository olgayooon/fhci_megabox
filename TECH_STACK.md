# 기술 스택 계획 — 메가박스 모바일 앱 A/B 실험 재현

Figma 디자인: https://www.figma.com/design/TPdZCPPE3PEbQFeToJ3tQQ/FHCI---Megabox

재현 대상 화면 (A, 원본): 홈 → 영화별예매 → 인원선택 바텀시트(초기/성인1) → 좌석선택(기본/미니맵/선택됨) → 결제 → 간편결제 바텀시트 → 약관동의 팝업 → 네이버페이 결제

## 1. 프레임워크 & 배포
- **Next.js (App Router) + Vercel**: 정적 화면 재현과 로깅용 API Route를 한 프로젝트에서 처리. git push → Vercel 자동 배포로 참가자에게 링크 배포.
- 모바일 전용 재현이므로 `max-width: 390px` 고정 프레임으로 감싸, 데스크탑 브라우저에서도 모바일 앱처럼 보이게 함.

## 2. UI 재현
- **Tailwind CSS**로 Figma 레이어의 색상/폭/간격을 변수화해 1:1로 맞춤.
- Figma `get_design_context`로 화면별(홈, 영화별예매, 인원선택 바텀시트, 좌석선택×3, 결제×4) 코드 변환.
- 바텀시트/팝업(인원선택, 간편결제, 약관동의)은 공통 `Modal`/`BottomSheet` 컴포넌트로 추상화해 재사용.
- 폰트: Figma에서 사용된 폰트 패밀리 확인 후 `next/font`로 로드.

## 3. 화면 흐름 (A/B 조건 분기)
- 실제 앱 로직(결제 API, 좌석 재고 등) 불필요 — Figma 프로토타입처럼 클릭 시 다음 화면으로 전환되는 연출이면 충분.
- 클라이언트 상태(현재 스크린 ID)로 화면을 전환하는 단일 플로우 컨트롤러 사용 (라우팅보다 세션/타이머 관리가 쉬움).
- 쿼리 파라미터(`?cond=A` 또는 `?cond=B`)로 조건 분기, 같은 컴포넌트 트리에서 condition 값에 따라 A/B 레이아웃 선택.
- 조건 배정: 링크에 조건이 미리 포함되거나, 없으면 서버에서 균형 랜덤 배정 후 세션에 고정.
- 하나의 코드베이스에서 조건별 분기 — 로깅 스키마와 서베이를 공유해 분석이 쉬움 (완전 분리된 두 프로젝트보다 중복 작업 적음).

## 4. 로깅 & 타이머
- 참가자 진입 시 `participantId` 발급(URL 파라미터 또는 생성 후 localStorage), 이후 모든 로그에 동반.
- 이벤트 로깅: 클릭 가능한 요소에 공통 `logEvent(screen, elementId, action, timestamp)` 핸들러 부착 → `/api/log` Route Handler → Postgres `events` 테이블에 insert.
- 태스크 타이머: 태스크 시작/완료 시점을 `events` 테이블에 `task_start`/`task_end` 타입으로 기록, 소요시간은 서버 수신 시각 기준으로 분석 시 계산(클라이언트 시계 비신뢰 방지).
- 서베이: 태스크 종료 후 자체 폼 컴포넌트(SUS/UX 척도 등) → `/api/survey` → `responses` 테이블.

## 5. 데이터 저장
- **Postgres (Neon, Vercel Marketplace, 무료 티어)** — 이 실험 규모(참가자 수십~수백 명, 로그 몇천 행)면 무료 티어(스토리지 0.5GB)로 충분. Vercel에 연결해도 Neon 자체 요금제 그대로라 추가 비용 없음.
- 구조화된 쿼리/분석(R, pandas 등)에 유리하고 참가자 수가 늘어나도 안정적.

### DB 스키마 (초안)
- `participants (id, condition, created_at)`
- `events (id, participant_id, screen, element, action, ts)`
- `survey_responses (id, participant_id, question_key, answer, ts)`
- ORM: **Drizzle** + `@neondatabase/serverless` 드라이버.

## 6. 기타
- 분석은 Neon에 직접 SQL 쿼리 또는 CSV export → R/Python.
- 환경변수(`DATABASE_URL`)는 Vercel 프로젝트에 Neon 연결 시 Marketplace가 자동 주입.

## 다음 단계
1. git 저장소 초기화
2. Next.js 프로젝트 스캐폴딩
3. Figma에서 화면별 디자인 토큰/스크린샷 확인
4. 첫 화면(홈) 구현부터 순차 진행

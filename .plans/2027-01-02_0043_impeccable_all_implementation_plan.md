# VocaCore (`12voca_core`) — Impeccable 25대 전수 검증 리포트 및 구현 계획서

- **작성 시각**: `2027-01-02 00:43 (KST)`
- **대상 프로젝트**: `c:\Users\user\Desktop\local\12voca_core`
- **실행 모드**: `/impeccable-all` 전수 검증 및 계획서 자동 생성 (소스 코드 미수정, `/apply` 승인 대기)
- **연관 규칙**: Rule 1(브라우저 자동 실행 금지), Rule 2(터미널 정적 검증), Rule 3/4(자동 커밋 금지), Rule 5(KST 파일명 규칙), Rule 7(`/apply` 즉시 실행)

---

## 1. 정적 엔진 고속 스캔 결과 (`detect` & `doctor`)

### `impeccable.cmd detect .`
- 스캔 범위: `.css`, `.js`, `index.html` (총 7개 정적 파일 정규식 스캔)
- **검출된 안티패턴 (2건)**:
  1. `index.html` — `[overused-font]` `Primary font: plus jakarta sans`
     - 과다 사용되는 AI 기본 선호 폰트(`Plus Jakarta Sans`) 검출 → 개성 있고 가독성이 뛰어난 서체(`IBM Plex Sans` + `IBM Plex Sans KR`)로 교체 권장
  2. `style.css:416` — `[border-accent-on-rounded]` `border-top: 4px solid`
     - 둥근 모서리 카드(`.wb-card`, `border-radius: var(--radius-md)`)의 상단 4px 컬러 보더가 곡률과 시각적으로 충돌 → 카드 외곽 두꺼운 보더 제거 및 내부 컬러 배지/점 인디케이터로 전환 권장

### `impeccable.cmd doctor`
- **검출 사항 (1건)**:
  - `hook-not-installed [.codex/hooks.json]` — UI 수정 시 자동 디자인 훅 미설치 (`impeccable hooks on` 또는 `off` 선택 가능)
- **문서 컨텍스트 부재**: 프로젝트 루트에 `PRODUCT.md`, `DESIGN.md` 미작성

### 종합 스코어 요약
- **총 25개 검증 항목**: `✅ PASS 7` · `⚠️ WARN 14` · `❌ FAIL 4`

---

## 2. 6대 도메인 25대 전수 검사 스코어카드

| 도메인 | # | 세부 항목 | 판정 | 주요 발견 사항 (파일·라인 근거) |
| :--- | :-: | :--- | :-: | :--- |
| **1. 시스템 & 컨텍스트** | 1 | `detect` | ❌ FAIL | `index.html` `[overused-font] Plus Jakarta Sans`, `style.css:416` `[border-accent-on-rounded] border-top: 4px solid` |
| | 2 | `doctor` | ⚠️ WARN | `.codex/hooks.json` 미설치 및 `PRODUCT.md`/`DESIGN.md` 컨텍스트 문서 부재 |
| | 3 | `init` | ⚠️ WARN | 제품 목적·타깃·핵심 시나리오를 담은 `PRODUCT.md` 미작성 |
| | 4 | `document` | ⚠️ WARN | 컬러 토큰·곡률·컴포넌트 규격을 명문화한 `DESIGN.md` 미작성 |
| | 5 | `extract` | ⚠️ WARN | `style.css` 내 18건+ 하드코딩 색상(`#FFFFFF`, `#F4FAF6`, `#F5FBF7`, `#FAFCFB`, `#EEF3F0`, `#9FB2A7`), `visualizer.js` 차트 하드코딩 색상 및 `visualizer.js:474` `style="margin:0"`, `app.js:675` 인라인 `tr style` |
| **2. 사용성 & 접근성** | 6 | `critique` | ⚠️ WARN | 단어장 업로드 후에도 대형 드롭존이 KPI 상단 차지, 대용량 엑셀 파싱 로딩 피드백 부재, 모달 포커스 트랩/복원 미구현 |
| | 7 | `audit` | ❌ FAIL | WCAG 2.1 AA 명도 대비 미달: `style.css:1622` `.col-meaning--empty` (`#9FB2A7` on `#FAFCFB` ≈ **2.1:1**), `visualizer.js:34` 히트맵 중간 구간(`#FFFFFF` on `#4BA974` ≈ **2.9:1**); 44px 미만 터치 타깃 다수(`.wb-mini-btn` 32px, `.chip-btn` 32px, `.word-chip` 30px, `.filter-chip` 30px, `.segmented--sm` 32px); `10.5px~11.5px` 초소형 텍스트; 탭 `aria-controls`/`role="tabpanel"` 누락 |
| | 8 | `clarify` | ✅ PASS | 명확한 한국어 레이블·히트맵 공식 각주·빈 상태 안내 우수 (1권 활성 시 비교 안내 배너만 보강 권장) |
| **3. 시각 & 타이포그래피** | 9 | `typeset` | ❌ FAIL | `Plus Jakarta Sans` 과다사용 폰트 검출, `10.5px`/`11px`/`11.5px` 초소형 배지·슬라이더 눈금 혼재 |
| | 10 | `colorize` | ⚠️ WARN | `.image/voca_core1.png` 기반 포레스트/에메랄드/민트 조화는 우수하나 히트맵 중간 구간 대비 부족 및 `.kpi-card--accent` 기본 대각선 그라디언트 정제 여지 |
| | 11 | `layout` | ⚠️ WARN | 단어장 로드 후에도 대형 드롭존 + 컨트롤 바가 상단 ~440px을 점유하여 핵심 KPI와 차트가 아래로 밀림 |
| | 12 | `bolder` | ✅ PASS | 브랜드 로고, 포레스트 그린 KPI 앵커 카드, 업로드 순서 컬러 배지, 순수 SVG 시각화로 시각적 중심 명확 |
| | 13 | `quieter` | ⚠️ WARN | `th.th-book` 상단 3px 컬러 보더 + 진한 순번 배지 중복으로 다열 비교 테이블 헤더의 시각 노이즈 발생 |
| **4. 디테일 & 인터랙션** | 14 | `polish` | ❌ FAIL | 3단계 곡률(`8px/12px/16px`) 외 비표준 곡률(`3px/5px/6px/10px/14px`) 혼재, `style.css:416` 둥근 카드 상단 4px 보더 충돌 |
| | 15 | `animate` | ⚠️ WARN | `prefers-reduced-motion` 준수하나 모달 열림/닫힘·토스트 퇴장·차트 전환 마이크로 트랜지션 보강 필요 |
| | 16 | `delight` | ⚠️ WARN | 차트↔테이블 교차 필터 우수; 영단어 클릭 클립보드 복사 피드백 및 내보내기 완료 피드백 강화 여지 |
| | 17 | `overdrive` | ✅ PASS | 어휘 분석 대시보드 목적에 맞는 절제된 시각 밀도 유지 |
| **5. 견고성 & 상태 처리** | 18 | `harden` | ⚠️ WARN | XSS 이스케이프·오프라인 CSV 폴백 우수; 1권 활성 안내, 대용량 파싱 로딩 스피너, `전체 삭제` 안전 확인/되돌리기(Undo), 초장문 단어장명 말줄임 보강 필요 |
| | 19 | `onboard` | ✅ PASS | 온보딩 빈 상태 + 출력 XLSX 열 구조 미리보기 + 원클릭 샘플 4종 CTA 완비 |
| | 20 | `distill` | ⚠️ WARN | 빈 상태에서 `샘플 불러오기` 버튼이 헤더·업로드 영역·빈 상태 3곳에 중복 노출됨 |
| | 21 | `adapt` | ⚠️ WARN | 모바일(`<768px`)에서 `.sticky-col-1(56px)` + `.sticky-col-2(148px)` = `204px` 고정으로 단어장 의미 열 가독 폭 협소 |
| | 22 | `optimize` | ✅ PASS | 외부 차트 번들 미사용, 120ms 검색 디바운스, 페이지네이션, `Map`/`Set` 기반 `O(N)` 분석 엔진 |
| **6. 구조 & 대안 탐색** | 23 | `shape` | ✅ PASS | `1. 업로드 → 기준 컨트롤 → KPI·차트 → 2. 탐색 테이블 → 3. XLSX 내보내기` 선형 IA 명확 |
| | 24 | `live` | ⚠️ WARN | Rule 1 정책상 자동 브라우저 시각 검증 미수행 (필요 시 `/scratchpad`로 확인 가능) |
| | 25 | `generate` | ✅ PASS | `.image/voca_core1.png` 로고·파비콘 및 브랜드 기하학과 일치하는 SVG 도넛/벤 다이어그램 |

---

## 3. 우선순위별 핵심 개선 과제

### P1 (Critical — 접근성 및 정적 검출 필수 해결)
1. **폰트 교체 및 최소 폰트 크기 하한(`12px`) 적용** (`typeset`, `detect`)
   - `Plus Jakarta Sans` → `IBM Plex Sans` + `IBM Plex Sans KR` 교체 (`index.html`, `style.css`)
   - `10.5px` / `11px` / `11.5px` 초소형 배지·눈금·레이블을 최소 **`12px`** 이상으로 상향
2. **`.wb-card` 둥근 카드 상단 4px 컬러 보더 제거** (`detect`, `polish`)
   - `style.css:416` `border-top: 4px solid var(--wb-color)` 제거
   - 카드 모서리 충돌 없이 색상 식별성을 유지하도록 `#1`, `#2` 순서 배지 + 얇은 좌측 도트/칩 인디케이터로 대체
3. **WCAG 2.1 AA 명도 대비(≥4.5:1) 미달 수정** (`audit`, `colorize`)
   - `.col-meaning--empty` 텍스트 `#9FB2A7` → `#5A7265` on `#FAFCFB` (대비 ≈ **5.1:1**)
   - `js/visualizer.js:34` 히트맵 `35%~49%` 구간 `#4BA974` → `#267A4D` with `#FFFFFF` (대비 ≈ **5.2:1**)
4. **터치 타깃 보강 및 모달/탭 ARIA 완성** (`audit`, `critique`)
   - 주요 인터랙티브 컨트롤(`.wb-mini-btn`, `.chip-btn`, `.word-chip`, `.filter-chip`, `.segmented--sm .segmented__btn`)을 터치 환경(`@media (pointer: coarse)` 또는 기본)에서 최소 **`44px`** 히트 영역 확보
   - 교집합 탭 버튼에 `aria-controls="heatmapView"` / `aria-controls="vennView"` 및 패널에 `role="tabpanel"` 추가
   - 컬럼 매핑 모달 포커스 트랩(`Tab`/`Shift+Tab`) 및 닫힘 시 기존 트리거 버튼 포커스 복원

### P2 (Important — 레이아웃·반응형·견고성·문서화)
5. **업로드 후 `.dropzone--compact` 자동 전환 및 중복 샘플 버튼 정리** (`layout`, `distill`, `critique`)
   - 단어장이 1권 이상 로드되면 드롭존을 컴팩트 한 줄 바(`.dropzone--compact`)로 축소하여 KPI·차트가 첫 화면(Above-the-fold)에 바로 보이도록 개선
   - 빈 상태에서는 헤더·업로드 섹션의 중복 샘플 버튼 시각 강도를 낮추거나 숨기고 빈 상태 대표 CTA로 집중
6. **모바일(`<768px`) 비교 테이블 `sticky` 최적화** (`adapt`)
   - `<768px`에서 `.sticky-col-1`(번호) 고정 해제, `.sticky-col-2`(영단어)만 `left: 0; min-width: 112px`로 고정하여 단어장 의미 열 가독 폭 확보
7. **견고성 및 상태 피드백 보강** (`harden`)
   - 대용량 `.xlsx` 파싱 중 `.dropzone.is-loading` 로딩 표시 및 중복 드롭 방지
   - 활성 단어장 1권일 때 비교 대시보드 상단에 간결한 안내 콜아웃 표시
   - `전체 삭제` 클릭 시 직전 단어장 배열을 보관하여 **되돌리기(Undo)** 버튼이 포함된 토스트 제공
   - 초장문 단어장명 말줄임(`max-width` + `text-overflow: ellipsis`) 보강
8. **`PRODUCT.md` & `DESIGN.md` 문서화 및 하드코딩/인라인 스타일 토큰화** (`init`, `document`, `extract`)
   - 프로젝트 루트에 `PRODUCT.md`, `DESIGN.md` 작성
   - `style.css` 하드코딩 색상(`#FFFFFF`, `#F4FAF6`, `#F5FBF7`, `#FAFCFB`, `#EEF3F0`, `#5A7265` 등)을 `:root` CSS 변수로 통일
   - `visualizer.js:474` `style="margin:0"` → `.heatmap-note--flush` 클래스, `app.js:675` 인라인 `tr style` → `.is-header-row` 클래스로 분리

### P3 (Polish — 3단계 곡률 통일·시각 정제·마이크로 인터랙션)
9. **3단계 곡률 체계(`8px / 12px / 16px` + 필 `999px`) 통일** (`polish`)
   - 비표준 곡률(`3px`, `5px`, `6px`, `10px`, `14px`)을 `var(--radius-sm: 8px)`, `var(--radius-md: 12px)`, `var(--radius-lg: 16px)`로 정리
10. **시각 정제** (`colorize`, `quieter`)
    - `.kpi-card--accent`를 정제된 솔리드 `--brand-forest` 배경 + 은은한 민트 포인트로 정돈
    - `th.th-book` 상단 3px 보더를 제거하고 순번 컬러 배지만 남겨 헤더 시각 노이즈 완화
11. **마이크로 인터랙션 및 편의 피드백** (`animate`, `delight`)
    - 모달 열림/닫힘, 토스트 퇴장, 탭 전환에 부드러운 트랜지션(`0.18s~0.22s`) 추가 (`prefers-reduced-motion` 존중)
    - 탐색 테이블의 영단어 클릭 시 클립보드 복사 + 토스트 피드백 제공

---

## 4. 파일별 구체적 코드 리팩토링 지침 (Step 1 ~ Step 6)

### Step 1 — `PRODUCT.md` & `DESIGN.md` 작성 (신규 문서)
- `PRODUCT.md`: 제품 목적, 핵심 사용자(수험생·강사·콘텐츠 기획자), 3대 핵심 가치(공통 어휘 비율 시각화 / 단어장별 개별 의미 비교 / 업로드 순서 고정 전수 XLSX 내보내기), 오프라인·보안 원칙 명시
- `DESIGN.md`: `.image/voca_core1.png` 기반 컬러 토큰, `IBM Plex Sans` + `IBM Plex Sans KR` 타이포그래피 스케일, 8pt 그리드, 3단계 곡률(`8px / 12px / 16px`), WCAG 2.1 AA 대비·44px 터치 타깃 규격 문서화

### Step 2 — `index.html` 수정
- Google Fonts 링크를 `IBM Plex Sans` + `IBM Plex Sans KR`로 교체
- 교집합 탭 버튼에 `id`, `aria-controls` 지정 및 `#heatmapView` / `#vennView`에 `role="tabpanel"`, `aria-labelledby` 추가
- `#dashboardContent` 상단에 1권 활성 안내 콜아웃 슬롯(`#singleBookNotice`, 기본 `hidden`) 추가

### Step 3 — `style.css` 수정
- `:root`에 누락 표면·보더 토큰(`--surface-white`, `--surface-tint-soft`, `--surface-hover`, `--surface-empty`, `--border-cell`, `--text-empty`, `--heatmap-mid`) 추가 및 하드코딩 hex 치환
- 폰트 스택 `--font-sans: 'IBM Plex Sans', 'IBM Plex Sans KR', system-ui, -apple-system, 'Segoe UI', sans-serif;`
- 모든 비표준 `border-radius`(`3px/5px/6px/10px/14px`) → `var(--radius-sm/md/lg)` 또는 `999px` 통일
- `.wb-card` `border-top: 4px solid` 제거 → 깔끔한 `1px solid var(--border-subtle)` 카드 + `.wb-order-badge` 컬러 식별
- `.col-meaning--empty` 대비 보정 (`color: var(--text-empty);` = `#5A7265`)
- 최소 폰트 크기 `12px` 하한 적용 및 터치 타깃 `min-height: 44px` (`@media (pointer: coarse)` 포함)
- `.dropzone--compact`, `.dropzone.is-loading`, `.single-book-notice`, `.heatmap-note--flush`, `.is-header-row`, `.th-book` 노이즈 완화, `.kpi-card--accent` 솔리드 정제
- `@media (max-width: 767px)`에서 `.sticky-col-1` 고정 해제 및 `.sticky-col-2` `left: 0; min-width: 112px` 적용
- 모달/토스트 입장·퇴장 키프레임(`0.18s~0.22s`) 추가

### Step 4 — `js/visualizer.js` 수정
- `heatmapStyle(pct)`: `35% ~ 49%` 구간을 `{ bg: '#267A4D', fg: '#FFFFFF', border: '#1E643E' }`로 교체(AA 대비 확보)
- `visualizer.js:474`: 인라인 `style="margin:0"` 제거 → `class="heatmap-note heatmap-note--flush"` 적용
- 반복되는 브랜드 컬러 hex 리터럴을 상수 객체(`COLORS`)로 일원화

### Step 5 — `js/app.js` 수정
- `renderWordbookCards()` / `renderAll()`: 단어장 1권 이상 시 `.dropzone--compact` 토글, 빈 상태 시 헤더·업로드 영역 중복 샘플 버튼 숨김 처리, 1권 활성 시 `#singleBookNotice` 노출
- `handleFilesUpload()`: 파싱 중 `.dropzone.is-loading` 토글로 처리 피드백 제공
- `clearAllWordbooks()`: 직전 `wordbooks` 스냅샷 보관 + 토스트 내 `되돌리기` 버튼 제공
- `openMappingModal()` / `closeMappingModal()`: 모달 내부 포커스 트랩 및 닫힘 시 원래 포커스 요소 복원
- `renderMappingPreview()`: 인라인 `tr style` → `class="is-header-row"` 적용
- 탐색 테이블 영단어 클릭 시 `navigator.clipboard.writeText()` 복사 + 토스트 안내

### Step 6 — 검증 (Rule 2 준수)
1. 정적 디자인 안티패턴 재검사:
   `& ".\.agents\skills\impeccable\scripts\impeccable.cmd" detect .` → **0 anti-patterns found** 확인
2. JavaScript 구문 검사:
   `node -c js/sample-data.js; node -c js/parser.js; node -c js/analyzer.js; node -c js/visualizer.js; node -c js/exporter.js; node -c js/app.js`

---

## 5. 기존 대기 계획서와의 관계 안내

- 현재 `.plans/` 폴더에는 직전에 작성한 **오프라인 3단계 한글 품사 자동 채우기 계획서**([2027-01-02_0042_offline_pos_auto_fill_plan.md](file:///c:/Users/user/Desktop/local/12voca_core/.plans/2027-01-02_0042_offline_pos_auto_fill_plan.md))도 함께 보관되어 있습니다.
- **`/apply`** 입력 시 기본적으로 가장 최신 계획서(본 `Impeccable` 리팩토링 계획서)가 반영됩니다. 두 계획서를 **순차 또는 통합 적용**하길 원하시면 말씀해 주세요.

---

## 6. 승인 안내

- 본 문서는 `/impeccable-all` 진단 결과로 자동 발행된 **계획서 전용** 파일이며, 프로젝트 소스 코드는 전혀 수정되지 않았습니다.
- 검토 후 **`/apply`** 를 입력해 주시면 Step 1 ~ Step 6을 순서대로 적용하고 정적 재검증(`impeccable detect .` + `node -c`) 결과를 보고하겠습니다.

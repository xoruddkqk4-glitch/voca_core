# VocaCore (`12voca_core`) — 시중 대표 단어장 공통 어휘 추출 & 시각화 대시보드 구현 계획서

- **작성 시각**: `2027-01-01 23:54 (KST)`
- **대상 프로젝트**: `c:\Users\user\Desktop\local\12voca_core`
- **실행 모드**: `/ask` 계획서 전용 (소스 코드 미수정, `/apply` 승인 대기)
- **연관 규칙**: Rule 1(브라우저 자동 실행 금지), Rule 2(터미널 정적 검증), Rule 3/4(자동 커밋 금지), Rule 5(`/ask` 계획서 전용 및 KST 파일명 규칙), Rule 7(`/apply` 즉시 실행)

---

## 1. 프로젝트 개요 및 핵심 목표

백엔드 서버 없이 브라우저에서 즉시 실행되는 순수 **HTML / CSS / Vanilla JavaScript** 기반 공통 어휘 분석·추출 웹 애플리케이션을 구축합니다.

### 핵심 기능 목표
1. **다중 단어장 업로드 및 자동 파싱**: 시중 대표 영단어장 **N개**(2개 이상, 제한 없음)의 `.xlsx`, `.xls`, `.csv`, `.tsv`, `.txt` 파일을 드래그 앤 드롭 또는 파일 선택기로 업로드합니다.
2. **유연한 공통 어휘 추출 기준**: 전체 완전 교집합(`N/N`권)뿐만 아니라 `K권 이상 공통`(슬라이더/프리셋), 표제어 정규화 옵션(대소문자 무시, 괄호 부가 표기 제거, 앞 번호·기호 제거 등)을 실시간으로 조정합니다.
3. **메인 대시보드 시각화**: 업로드된 단어장들의 **공통 단어 메타 정보**와 **단어장별·출현 권수별·상호 쌍별 공통 어휘 비율**을 직관적인 차트/히트맵/벤 다이어그램으로 시각화하고, 차트 클릭 시 하단 단어 테이블 필터와 즉시 연동합니다.
4. **학습용 `.xlsx` 파일 내보내기**: 추출된 공통 어휘를 **공통 단어장 / 대시보드 요약 / 출처 매트릭스** 3개 시트(옵션: 권수별 시트 분리 및 UTF-8 BOM `.csv`)가 포함된 깔끔한 `.xlsx` 파일로 생성·다운로드합니다.
5. **실행 환경 호환성**: 로컬 파일 직접 열기(`file://index.html`)와 정적 웹 서버(`http://localhost`) 모두에서 100% 정상 동작하도록 설계합니다.
6. **브랜드 자산 활용**: 기존 로고 파일 [voca_core1.png](file:///c:/Users/user/Desktop/local/12voca_core/.image/voca_core1.png)(포레스트/에메랄드/민트 톤의 3권 단어장 + 벤 다이어그램 체크마크 아이콘)를 앱 헤더 로고 및 파비콘으로 활용합니다.

---

## 2. 파일 구조 및 아키텍처

`file://` 프로토콜에서 ES Module(`type="module"`)의 CORS 차단을 방지하기 위해 `<script defer src="...">` + 전역 네임스페이스 **`window.VocaCore`** 패턴을 채택합니다.

### 외부 의존성 전략
- **SheetJS (`xlsx.full.min.js`)**: CDN으로 로드하여 `.xlsx` / `.xls` 읽기 및 다중 시트 `.xlsx` 생성을 처리합니다.
- **오프라인/CDN 실패 폴백**: SheetJS 로드 실패 시 상단에 안내 배너를 표시하고, 순수 JS 기반 `.csv/.tsv/.txt` 파서 및 UTF-8 BOM `.csv` 내보내기로 핵심 기능이 계속 동작하도록 보장합니다.
- **차트 라이브러리 미사용**: 모든 차트(도넛, 누적 막대, 히트맵 매트릭스, SVG 벤 다이어그램)는 **순수 SVG + HTML/CSS**로 직접 구현하여 번들 부담을 없애고 브랜드 디자인 토큰과 완벽히 일치시킵니다.

### 생성 예정 파일 목록

```text
12voca_core/
├── index.html          # 시맨틱 앱 셸 (헤더, 업로드 존, 컨트롤 바, 대시보드, 테이블, 내보내기 패널, 모달)
├── style.css           # 디자인 토큰, 레이아웃 그리드, 차트/히트맵/모달 스타일, 반응형 & 접근성
├── js/
│   ├── sample-data.js  # 원클릭 체험용 시중 대표 단어장 4종 가상 샘플 데이터
│   ├── parser.js       # XLSX/CSV/TSV/TXT 파서, 헤더·컬럼 자동 감지, 표제어 정규화 및 중복 병합
│   ├── analyzer.js     # 공통 어휘 추출, 단어장별 비율, 권수별 분포, 쌍별 히트맵, 메타 통계 엔진
│   ├── visualizer.js   # KPI 카드, 누적 막대, 도넛 차트, 쌍별 히트맵, SVG 벤 다이어그램 렌더러
│   ├── exporter.js     # 다중 시트 XLSX 생성기, 권수별 시트 분리 옵션, UTF-8 BOM CSV 내보내기
│   └── app.js          # 전역 상태 관리, 파일 업로드, 컬럼 매핑 모달, 테이블 필터/정렬/페이지네이션
└── .image/
    └── voca_core1.png  # 기존 브랜드 로고 및 파비콘 자산
```

| 파일 | 주요 책임 |
| :--- | :--- |
| `index.html` | 시맨틱 HTML5 구조, SheetJS CDN 로드, `<script defer>` 순서(`sample-data` → `parser` → `analyzer` → `visualizer` → `exporter` → `app`), 접근성 랜드마크(`header`, `main`, `section`, `dialog`) 정의 |
| `style.css` | `.image/voca_core1.png` 기반 CSS 변수 토큰, 3단계 곡률(`8px`/`12px`/`16px`), 8pt 그리드, WCAG 2.1 AA 명도 대비(≥4.5:1), 44px 이상 터치 타깃, 반응형(`≥1200px`, `768~1199px`, `<768px`), `prefers-reduced-motion` |
| `js/sample-data.js` | 초기 빈 상태에서 즉시 대시보드를 체험할 수 있는 4종 가상 단어장(`워드마스터 수능2000`, `능률보카 어원편`, `어휘끝 5.0`, `EBS 수능특강` 스타일, 각 45~60개 표제어 — 4권/3권/2권/단독 분포 현실화) |
| `js/parser.js` | SheetJS 기반 `.xlsx/.xls` 시트 파싱, 순수 JS `.csv/.tsv/.txt` 파싱(UTF-8/EUC-KR 디코딩 폴백), 헤더 행 및 컬럼(영단어/뜻/품사/단원/예문) 휴리스틱 자동 감지, 표제어 정규화 파이프라인, 단일 단어장 내 중복 표제어 병합 |
| `js/analyzer.js` | 활성 단어장 집합 대상 합집합(Union), 기준 충족 교집합(`K권+`), 완전 교집합(`N/N`), 단어장별 `[완전 공통 / 기준 공통 / 단독 어휘]` 수·비율(%), 출현 권수별(Tier) 분포, 쌍별(Pairwise) 교집합·포함률·Jaccard 유사도 매트릭스, 메타 인사이트(평균 출현 권수, 품사 비율, 상위 공통 어휘 등) 산출 |
| `js/visualizer.js` | 순수 SVG/HTML 대시보드 5종 렌더링 및 인터랙티브 클릭 필터(`window.VocaCore.app` 콜백) 연결 |
| `js/exporter.js` | SheetJS 기반 다중 시트 `.xlsx` 생성 및 다운로드(컬럼 너비 자동 계산, 생성 일시 KST 기록, 권수별 시트 분리 옵션) + UTF-8 BOM `.csv` 폴백 내보내기 |
| `js/app.js` | 전역 상태(`state`), 드래그앤드롭/파일 피커, 단어장 카드(활성 토글/이름 인라인 수정/컬럼 매핑 모달/삭제), 최소 출현 권수(K) 슬라이더·프리셋 버튼, 정규화 토글, 검색·권수·단어장 필터·정렬·페이지네이션, 토스트(`aria-live="polite"`) |

---

## 3. 디자인 시스템 및 화면 구조

### 3.1 컬러 및 디자인 토큰 (`.image/voca_core1.png` 반영)

| 토큰명 | 값 | 용도 |
| :--- | :--- | :--- |
| `--brand-forest` | `#114B2C` | 브랜드 타이틀, 강조 헤딩, 완전 공통(`N/N`) 차트 시리즈, 활성 테두리 |
| `--brand-emerald` | `#1E7F4B` | 주 액션 버튼(CTA), 기준 공통(`K권+`) 시리즈, 선택 상태 배지 |
| `--brand-emerald-hover` | `#17663C` | 주 액션 버튼 호버/액티브 |
| `--brand-mint` | `#9CE0B6` | 보조 강조, 도넛/막대 소프트 시리즈, 벤 다이어그램 영역 |
| `--brand-mint-soft` | `#EEFBF3` | 드롭존 배경, 활성 필터 칩 배경, 히트맵 저농도 셀 |
| `--surface-page` | `#F7FAF8` | 전체 페이지 배경 |
| `--surface-card` | `#FFFFFF` | 대시보드 카드, 테이블, 모달 표면 |
| `--border-subtle` | `#DCE8E0` | 카드·테이블·입력 필드 기본 테두리 |
| `--text-primary` | `#0F2418` | 본문 및 KPI 수치 (대비 ≥ 12:1) |
| `--text-secondary` | `#435A4C` | 보조 라벨, 캡션, 메타 정보 (대비 ≥ 6.5:1) |
| `--series-unique` | `#CBD5CE` | 단어장 단독 어휘(1권) 누적 막대 색상 |
| `--danger` | `#B42318` | 삭제 버튼 및 오류 안내 |

#### 단어장 구분 컬러 팔레트 (최대 8권 순환 배정)
1. `#114B2C` (Forest)
2. `#1E7F4B` (Emerald)
3. `#0D7377` (Teal)
4. `#2B6CB0` (Cobalt)
5. `#B7791F` (Amber)
6. `#6B46C1` (Indigo)
7. `#C05621` (Terracotta)
8. `#2F855A` (Sage)

### 3.2 타이포그래피·간격·접근성 규격
- **폰트 스택**: `'Pretendard', 'Noto Sans KR', 'Plus Jakarta Sans', 'Inter', system-ui, -apple-system, sans-serif`
- **숫자 정렬**: 모든 KPI, 비율(%), 단어 수, 매트릭스 셀에 `font-variant-numeric: tabular-nums;` 적용
- **곡률 체계 (3단계)**: `--radius-sm: 8px` (버튼/인풋/칩), `--radius-md: 12px` (내부 패널/단어장 카드), `--radius-lg: 16px` (메인 섹션/모달)
- **8pt 그리드**: 여백 및 카드 간격 `8px / 16px / 24px / 32px` 통일
- **접근성(WCAG 2.1 AA)**: 텍스트 명도 대비 ≥ 4.5:1, 버튼/토글 최소 터치 타깃 `44px`, `:focus-visible` 포커스 링, 상태 알림 `aria-live="polite"`, 컬럼 매핑 모달 `role="dialog" aria-modal="true"` 및 `Esc` 닫기 지원
- **모션 제어**: `@media (prefers-reduced-motion: reduce)`에서 트랜지션·애니메이션 최소화
- **반응형 브레이크포인트**:
  - `≥ 1200px` (Desktop): KPI 4열, 시각화 2열 그리드, 단어장 카드 다열 플렉스/그리드
  - `768px ~ 1199px` (Tablet): KPI 2열, 시각화 1~2열 유연 전환
  - `< 768px` (Mobile): KPI 1~2열, 차트 1열 스택, 테이블 가로 스크롤 wrapper 적용

### 3.3 메인 대시보드 화면 구조

```mermaid
flowchart TD
    A["1. 상단 브랜딩 바 (로고 + VocaCore 타이틀 + 샘플 불러오기 + XLSX 내보내기 버튼)"] --> B["2. 파일 업로드 드롭존 & 업로드된 단어장 카드 스트립 (활성 토글 / 이름 수정 / 컬럼 매핑 / 삭제)"]
    B --> C["3. 공통 추출 기준 컨트롤 바 (최소 출현 권수 K 슬라이더·프리셋 + 정규화 옵션 토글)"]
    C --> D["4. KPI 메타 카드 4종 (단어장 수·총합 / 고유 어휘 합집합 / 공통 어휘 수·비율 / 평균 중복률 Jaccard)"]
    D --> E["5. 시각화 2열 그리드"]
    E --> E1["단어장별 공통 어휘 비율 누적 막대 (완전 공통 / 기준 공통 / 단독)"]
    E --> E2["출현 권수별(Tier) SVG 도넛 + 클릭 필터 막대"]
    E --> E3["상호 교집합 뷰 탭: 쌍별 히트맵 매트릭스 | SVG 벤 다이어그램(2~3권)"]
    E --> E4["공통 어휘 메타 인사이트 (평균 출현 권수, 품사 비율, 상위 공통 어휘)"]
    E1 & E2 & E3 & E4 --> F["6. 공통 어휘 탐색 테이블 (검색 / 권수·단어장·벤 필터 칩 / 정렬 / 페이지네이션) + 하단 내보내기 패널"]
```

---

## 4. 데이터 모델 및 핵심 로직

### 4.1 주요 데이터 구조 (`window.VocaCore`)

```javascript
/** @typedef {Object} Wordbook */
{
  id: 'wb_1',
  name: '워드마스터 수능2000',       // 사용자 인라인 수정 가능
  fileName: 'wordmaster.xlsx',
  color: '#114B2C',
  active: true,                     // 대시보드 비교 포함 여부
  sheetNames: ['Sheet1'],
  selectedSheet: 'Sheet1',
  headerRowIndex: 0,
  columns: {
    word: 0,        // 필수: 영단어(표제어) 컬럼 인덱스
    meaning: 1,     // 선택: 뜻
    pos: 2,         // 선택: 품사
    unit: 3,        // 선택: 단원/Day
    example: 4      // 선택: 예문
  },
  rawRows: [],      // 원본 2차원 배열 (시트 전환/컬럼 재매핑 시 재파싱용)
  entries: []       // NormalizedEntry[]
}

/** @typedef {Object} NormalizedEntry */
{
  key: 'abandon',                   // 정규화된 비교 키 (소문자 기준)
  displayWord: 'abandon',           // 대표 원문 표기
  meanings: ['버리다', '포기하다'],  // 중복 제거 병합된 뜻 목록
  pos: 'v.',
  unit: 'Day 01',
  example: 'They had to abandon the ship.',
  duplicateCount: 1                 // 해당 단어장 내 중복 등장 횟수
}

/** @typedef {Object} CommonWordRecord */
{
  key: 'abandon',
  displayWord: 'abandon',
  mergedMeaning: '버리다, 포기하다',
  pos: 'v.',
  count: 4,                         // 활성 단어장 중 출현 권수
  ratio: 100.0,                     // (count / activeWordbookCount) * 100
  isAllCommon: true,                // count === activeWordbookCount
  sources: [
    { wordbookId: 'wb_1', name: '...', color: '...', meaning: '...', unit: '...', pos: '...', example: '...' }
  ]
}

/** @typedef {Object} AnalysisResult */
{
  activeCount: 4,
  totalRawEntries: 205,             // 활성 단어장 고유 단어 합계(중복 포함)
  unionCount: 118,                  // 전체 고유 어휘 수(합집합)
  commonCount: 42,                  // minCount(K) 이상 충족 단어 수
  allCommonCount: 18,               // N/N 완전 공통 단어 수
  commonRatioPercent: 35.6,         // union 대비 기준 공통 비율
  allCommonRatioPercent: 15.3,      // union 대비 완전 공통 비율
  avgJaccardPercent: 28.4,          // 모든 쌍(Pair) Jaccard 평균
  avgWordbookCount: 2.6,            // 공통 단어 평균 출현 권수
  perWordbook: [],                  // 단어장별 [total, allCommon, kCommon, unique, 비율(%)]
  tierDistribution: [],             // 출현 권수 N ~ 1권별 단어 수·비율·목록
  pairwiseMatrix: [],               // N×N 행렬: intersection, inclusionRatio, jaccardRatio
  posDistribution: [],              // 품사 데이터 존재 시 집계
  commonWords: [],                  // 필터 전 기준 충족 CommonWordRecord[]
  allWordsMap: new Map()            // key -> CommonWordRecord (벤/단어장/권수 상세 조회용)
}
```

### 4.2 표제어 정규화 파이프라인 (`js/parser.js`)
1. `trim()` 및 연속 공백 단일화
2. 옵션 `stripLeadingIndex`: 앞 번호·기호(`1.`, `01)`, `•`, `- ` 등) 제거
3. 옵션 `stripParentheses`: 괄호 부가 표기(`color (US)`, `advise[v]` 등) 제거
4. 옵션 `stripEdgePunctuation`: 양끝 구두점(`"`, `'`, `.`, `,`, `;`, `:`, `!`, `?`, `/`) 제거
5. 옵션 `ignoreCase` (기본 ON): `toLowerCase()`로 비교 키(`key`) 생성
6. **단일 단어장 내 중복 병합**: 같은 `key`가 여러 행에 있으면 `meanings`를 중복 제거(`Set`) 후 병합하고, 빈 `pos`/`unit`/`example` 필드를 뒤 행의 값으로 보강

### 4.3 헤더/컬럼 휴리스틱 자동 감지 (`js/parser.js`)
- 상위 최대 10행을 스캔하여 영문 단어 후보 패턴 및 헤더 키워드 점수로 `headerRowIndex` 추정
- 키워드 사전:
  - `word`: `word`, `voca`, `vocab`, `english`, `eng`, `단어`, `영단어`, `어휘`, `표제어`
  - `meaning`: `meaning`, `korean`, `kor`, `def`, `definition`, `뜻`, `의미`, `한글`, `해석`
  - `pos`: `pos`, `part`, `품사`
  - `unit`: `day`, `unit`, `chapter`, `lesson`, `no`, `번호`, `단원`, `과`, `강`
  - `example`: `example`, `sentence`, `ex`, `예문`, `문장`
- 헤더 행이 없는 단순 목록 파일(`.txt`, 헤더 없는 `.csv`)도 1열 영단어 / 2열 뜻 패턴으로 자동 감지하며, **컬럼 매핑 모달**에서 사용자가 직접 시트·헤더 행·컬럼을 즉시 교정할 수 있습니다.

### 4.4 비율 계산 공식 (`js/analyzer.js`)
- **전체 고유 어휘 대비 공통 비율**:
  $$\text{전체 공통 비율(\%)} = \frac{\text{기준 충족(}\ge K\text{권) 공통 단어 수}}{\text{합집합 총 고유 단어 수 } |U|} \times 100$$
- **단어장 $i$의 공통 어휘 비율**:
  $$\text{단어장 } i \text{ 공통 비율(\%)} = \frac{|\{w \in W_i : \text{count}(w) \ge K\}|}{|W_i|} \times 100$$
  - 세부 분해: `완전 공통(N/N)` + `부분 공통(K권 이상 ~ N-1권)` + `미충족/단독(1권 ~ K-1권)` = `100%`
- **쌍별(A, B) 겹침 지표**:
  - 포함률(Overlap): $\frac{|A \cap B|}{\min(|A|, |B|)} \times 100$ (작은 단어장이 큰 단어장에 얼마나 포함되는지)
  - 자카드 유사도(Jaccard): $\frac{|A \cap B|}{|A \cup B|} \times 100$ (두 단어장 전체 어휘의 유사도)

### 4.5 대시보드 시각화 상세 (`js/visualizer.js`)
1. **KPI 메타 카드 4종**:
   - 업로드/활성 단어장 수 및 총 수록 단어 합계 (`예: 4권 활성 · 총 205단어`)
   - 전체 고유 어휘 수 (합집합 `|U|`)
   - 추출 공통 어휘 수 & 전체 대비 공통 비율 (`%`) + 완전 공통(`N/N`) 보조 배지
   - 평균 단어장 간 중복률 (쌍별 평균 `Jaccard %`) 및 평균 출현 권수
2. **단어장별 공통 어휘 비율 차트**:
   - 단어장별 수평 누적 막대(`완전 공통` / `기준 공통(K+)` / `단독·미충족`)
   - 우측에 `공통 단어 수 / 전체 단어 수 (비율%)`를 `tabular-nums`로 정렬 표시
   - 막대 클릭 시 해당 단어장의 공통 단어만 하단 테이블에서 필터링
3. **출현 권수별(Tier) 어휘 분포**:
   - 순수 SVG 도넛 차트(중앙에 `공통 비율 %` 또는 `총 고유 어휘 수` 표시)
   - 우측에 `N권`, `N-1권`, ..., `2권`, `1권` 수평 막대 리스트 — 클릭 시 하단 테이블을 해당 출현 권수 등급으로 즉시 필터링
4. **상호 교집합 분석 뷰 (탭 전환)**:
   - **쌍별 공통 비율 히트맵 매트릭스**: `N × N` 셀에 교집합 단어 수와 포함률/Jaccard % 표시(지표 토글 가능). 비율에 따라 `--brand-mint-soft` → `--brand-forest` 단계별 명도 농도 적용(고농도 셀은 흰색 텍스트로 대비 보장). 셀 클릭 시 두 단어장 공통 단어만 필터링.
   - **인터랙티브 SVG 벤 다이어그램**: 활성 단어장이 **2~3권**일 때 자동 활성화(4권 이상일 때는 안내 메시지와 함께 히트맵 탭 유도). 각 원과 교집합 영역 클릭 시 해당 영역 단어 즉시 필터링.
5. **공통 어휘 메타 인사이트 카드**:
   - 평균 출현 권수, 최대 중복 단어장 쌍(Pair), 품사별 분포 막대(품사 컬럼 존재 시), 알파벳 시작 문자 분포/평균 글자 수, 최상위 공통 어휘 태그.

### 4.6 XLSX 내보내기 시트 구성 (`js/exporter.js`)

| 시트명 | 포함 내용 | 비고 |
| :--- | :--- | :--- |
| `공통 단어장` | 번호, 영단어, 통합 뜻, 품사(옵션), 출현 권수, 출현 비율(%), 수록 단어장, 단어장별 개별 뜻(옵션), 예문(옵션), 암기 체크(`☐`) | 컬럼 너비 자동 계산(한글 2배 가중), 헤더 고정 가독성 |
| `대시보드 요약` | 앱명, 생성 일시(KST), 적용된 추출 기준(`K권+` 및 정규화 옵션), KPI 메타 요약, 단어장별 총 단어/완전 공통/기준 공통/단독/비율(%) 표, 출현 권수별 분포 표 | 보고·공유용 메타 정보 포함 |
| `출처 매트릭스` | 번호, 영단어, 통합 뜻, 단어장별 `O`/`-` 표기 컬럼, 옵션으로 책별 원문 뜻/단원 열 | 단어장별 수록 여부 교차 확인용 |
| *(옵션)* `{k}권 공통` | 출현 권수별(Tier) 시트 분리 내보내기 토글 ON 시 생성 | 학습 난이도·우선순위별 분권 출력 가능 |

- 파일명 형식: `VocaCore_공통단어장_{K}권이상_{추출수}단어_YYYY-MM-DD_HHmm.xlsx` (KST 기준)
- SheetJS 미로드/오류 시 자동으로 UTF-8 BOM 포함 `.csv` 다운로드로 폴백

---

## 5. `/apply` 단계별 구현 절차 (Step 1 ~ Step 8)

1. **Step 1 — `index.html` 작성**:
   - 파비콘 및 헤더 로고로 `./.image/voca_core1.png` 연결
   - SheetJS CDN(`https://cdn.sheetjs.com/xlsx-0.20.3/package/dist/xlsx.full.min.js`) 로드 및 오프라인 안내 배너 슬롯 배치
   - 시맨틱 레이아웃 마크업: 헤더 → 업로드 드롭존 & 단어장 카드 리스트 → 추출 기준 컨트롤 바 → KPI 4카드 → 시각화 2열 그리드(단어장별 비율, 권수별 분포, 히트맵/벤 탭, 메타 인사이트) → 공통 어휘 탐색 테이블 + 내보내기 옵션 패널 → 컬럼 매핑 모달(`role="dialog"`) + 토스트(`aria-live="polite"`)
   - `<script defer>` 로딩 순서 명시: `sample-data.js` → `parser.js` → `analyzer.js` → `visualizer.js` → `exporter.js` → `app.js`

2. **Step 2 — `style.css` 작성**:
   - `:root` 디자인 토큰(`.image/voca_core1.png` 포레스트/에메랄드/민트 팔레트)
   - 3단계 곡률(`8px/12px/16px`), 8pt 그리드, `tabular-nums`
   - 드롭존, 단어장 카드, 컨트롤 바, KPI 카드, 누적 막대, SVG 도넛, 히트맵 매트릭스, SVG 벤 다이어그램, 필터 칩, 데이터 테이블, 모달, 토스트 스타일
   - 반응형(`≥1200px`, `768~1199px`, `<768px`) 및 `prefers-reduced-motion` 규칙

3. **Step 3 — `js/sample-data.js` 작성**:
   - 시중 대표 단어장 4종 스타일 가상 데이터셋(`워드마스터 수능2000`, `능률보카 어원편`, `어휘끝 5.0`, `EBS 수능특강`) 각 45~60단어
   - 4권 공통 / 3권 공통 / 2권 공통 / 1권 단독이 균형 있게 섞이고 품사·단원·예문을 포함하도록 구성하여 초기 체험 시 모든 차트와 히트맵이 풍부하게 표현되도록 설계

4. **Step 4 — `js/parser.js` 작성**:
   - `.xlsx/.xls`(SheetJS) 및 `.csv/.tsv/.txt`(순수 JS RFC 4180 호환 CSV 파서 + EUC-KR 폴백)
   - 헤더 행·컬럼 자동 감지, 표제어 정규화 옵션 함수, 중복 표제어 병합 로직 구현

5. **Step 5 — `js/analyzer.js` 작성**:
   - 합집합, 기준 충족(`K권+`), 완전 공통(`N/N`), 단어장별 세부 비율, 권수별 분포, 쌍별 매트릭스(교집합·포함률·Jaccard), 품사/평균 길이/상위 공통 어휘 메타 통계 산출
   - 대시보드에서 재사용할 필터 조회 유틸(`filterWords`) 포함

6. **Step 6 — `js/visualizer.js` 작성**:
   - KPI 카드 4종, 단어장별 가로 누적 막대, 출현 권수별 SVG 도넛 + 막대, 쌍별 히트맵(포함률/Jaccard 전환), 인터랙티브 2~3권 SVG 벤 다이어그램, 메타 인사이트 카드 렌더링
   - 각 차트 요소 클릭 시 `onFilterSelect(filterPatch)` 콜백으로 하단 테이블과 양방향 연동

7. **Step 7 — `js/exporter.js` 작성**:
   - 다중 시트 `.xlsx` 생성(`공통 단어장`, `대시보드 요약`, `출처 매트릭스`, 옵션 `권수별 시트 분리`) 및 한글 가중 컬럼 너비 자동 계산
   - KST 타임스탬프 파일명 생성 및 UTF-8 BOM `.csv` 내보내기 폴백 구현

8. **Step 8 — `js/app.js` 작성**:
   - 상태 관리(`wordbooks`, `options`, `tableFilter`, `activeVizTab`, `heatmapMetric`, `pagination`)
   - 파일 드래그앤드롭/파일 피커 업로드, 샘플 데이터 원클릭 로드/초기화
   - 단어장 카드 조작(활성 토글, 이름 수정, 컬럼 매핑 모달 오픈/적용, 삭제)
   - 슬라이더/프리셋(`전체 공통 N/N`, `2권 이상`, `절반 이상`) 및 정규화 토글 시 실시간 재분석·재렌더링
   - 테이블 검색(디바운스), 필터 칩 해제, 정렬(영단어/출현 권수/출현 비율), 페이지네이션, 내보내기 패널 바인딩, `Escape` 키 모달 닫기, 토스트 알림

---

## 6. 검증 계획 (Rule 2 준수)

### 6.1 터미널 정적 구문 검증 (필수)
코드 반영 직후 아래 명령으로 모든 JavaScript 파일의 문법 오류를 즉시 검사합니다.

```powershell
node -c js/sample-data.js; node -c js/parser.js; node -c js/analyzer.js; node -c js/visualizer.js; node -c js/exporter.js; node -c js/app.js
```

### 6.2 로직 단위 스모크 검증 (선택)
- `node -e` 스크립트로 `js/sample-data.js`, `js/parser.js`, `js/analyzer.js`를 로드해 다음 항목의 정확성을 확인합니다.
  - 표제어 정규화(대소문자, 앞 번호, 괄호 제거, 중복 뜻 병합)
  - 단어장별 비율 합계(`완전 공통 + 부분 공통 + 단독 = 100%`)
  - 쌍별 교집합 수 및 `Jaccard` 지표 산출
  - `K권 이상` 변경 시 `commonCount` 및 `commonRatioPercent` 갱신

### 6.3 브라우저 및 Git 정책
- **브라우저 시각 검증**: Rule 1에 따라 자동 실행하지 않으며, 사용자가 필요 시 `/scratchpad` 명령을 통해 시각·인터랙션 검증을 요청할 수 있습니다.
- **Git 커밋/푸시**: Rule 3/4에 따라 자동 실행하지 않으며, 사용자가 `/git-commit` 명령을 입력할 때만 `README.md` 누적 이력 갱신 및 커밋/푸시를 진행합니다.

---

## 7. 승인 안내

- 본 문서는 `/ask` 모드로 작성된 **계획서 전용** 파일이며, 프로젝트 소스 코드는 전혀 생성·수정되지 않았습니다.
- 계획 내용 검토 후 **`/apply`** 명령을 입력해 주시면 Step 1 ~ Step 8을 순서대로 구현하고 터미널 정적 검증 결과를 보고하겠습니다.
- 변경하고 싶은 요구사항(예: 기본 시트 컬럼, 샘플 단어장 개수, 디자인 톤, 추가 분석 지표 등)이 있으면 먼저 말씀해 주세요.

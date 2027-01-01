# VocaCore — 오프라인 3단계 품사(POS) 자동 채우기 구현 계획서

- **작성 시각**: `2027-01-02 00:39 (KST)`
- **최종 수정**: `2027-01-02 00:41 (KST)` — 다품사 병합(`v., n.`) · 빈도 우선 정렬 · 차트 분리 집계 규칙 반영
- **대상 프로젝트**: `c:\Users\user\Desktop\local\12voca_core`
- **실행 모드**: `/ask` 계획서 전용 (소스 코드 미수정, `/apply` 승인 대기)
- **연관 규칙**: Rule 1(브라우저 자동 실행 금지), Rule 2(터미널 정적 검증), Rule 3/4(자동 커밋 금지), Rule 5(`/ask` 계획서 전용 및 KST 파일명 규칙), Rule 7(`/apply` 즉시 실행)
- **핵심 목표**: 외부 네트워크·API 호출 없이 **완전 오프라인 3단계 파이프라인**으로 비어 있는 `품사(POS)` 열을 자동 채우고, 대시보드·탐색 테이블·XLSX에 일관되게 반영합니다.

---

## 1. 문제 진단 및 설계 원칙

### 현재 `품사` 열이 비는 주된 원인
1. 시중 단어장 파일에 별도 **`품사` 전용 열이 없는 경우** (`영단어`, `뜻` 2열 구조 등)
2. `뜻` 열 안에 `(명)`, `[동]`, `v.`, `adj.` 형태로 품사 표기가 **혼재되어 있는 경우**
3. 헤더 이름이 비표준(`구분`, `word class`, `class`, `어품` 등)이거나 헤더가 없어 `columns.pos = -1`로 **자동 감지에서 누락된 경우**

### 설계 원칙
- **완전 오프라인·`file://` 100% 호환**: 외부 사전 API 호출 없음. `<script defer src="./js/pos-engine.js">` classic script 패턴 유지.
- **신뢰도 우선순위 기반 병합**:
  `column`(원본 품사 열) > `meaning-tag`(뜻 내 명시 품사 태그) > `dict`(내장 경량 영단어 품사 사전) > `ko-heuristic`(한국어 뜻 어미 추론) > `en-suffix`(영어 접미사 추론)
- **표준 품사 표기 8종 통일**:
  `n.`(명사), `v.`(동사), `adj.`(형용사), `adv.`(부사), `prep.`(전치사), `conj.`(접속사), `pron.`(대명사), `int.`(감탄사)
  *(다품사 어휘는 합집합 병합 후 **등장 빈도 내림차순 → 동률 시 표준 순서**로 `, ` 연결 — 예: 3권에서 `v.`, 1권에서 `n.`이면 `v., n.`)*
- **원본 뜻 문자열 보존**: 각 단어장의 원문 의미 문자열은 훼손하지 않고 그대로 유지하며, 품사만 추출·보강합니다.
- **ON/OFF 토글 지원**: 컨트롤 바에 **`오프라인 품사 자동 채우기`** 체크박스(기본 **ON**)를 두어 원본 품사 열만 사용하는 모드로 즉시 전환할 수 있습니다.

---

## 2. 오프라인 3단계 파이프라인 상세 설계 (`js/pos-engine.js` 신규)

```mermaid
flowchart TD
    A["입력: 영단어 + 원본 품사 열 + 각 단어장 뜻 목록"] --> B{"1단계: 원본 품사 열 존재?"}
    B -- "있음" --> B1["표준화(normalizePosString)<br/>posSource: 'column'"]
    B -- "비어 있음" --> C{"2단계: 뜻 열 내 명시 품사 태그 추출<br/>(v., n., (명), [동], 형. 등)"}
    C -- "발견됨" --> C1["표준화 및 복수 품사 병합<br/>posSource: 'meaning-tag'"]
    C -- "없음" --> D{"3-A: 내장 경량 영단어 품사 사전<br/>(1,500+ 핵심 어휘 + 원형 매칭)"}
    D -- "매칭됨" --> D1["사전 품사 반환<br/>posSource: 'dict'"]
    D -- "미등록" --> E{"3-B: 한국어 뜻 어미 휴리스틱<br/>(다중 단어장 뜻 합산 분석)"}
    E -- "판별됨" --> E1["추론 품사 반환<br/>posSource: 'ko-heuristic'"]
    E -- "불확실" --> F{"3-C: 영어 접미사 형태소 규칙<br/>(-ly 예외 형용사 우선 처리)"}
    F -- "매칭됨" --> F1["접미사 품사 반환<br/>posSource: 'en-suffix'"]
    F -- "미매칭" --> G["빈 값 유지 ('')"]
```

### 2.1 표준화 유틸 (`normalizePosString`)
- 영문 표기 변환:
  - `n`, `n.`, `noun`, `nouns`, `cn`, `un`, `c`, `u` → `n.`
  - `v`, `v.`, `vi`, `vi.`, `vt`, `vt.`, `verb`, `verbs`, `aux`, `aux.` → `v.`
  - `a`, `a.`, `adj`, `adj.`, `adjective` → `adj.`
  - `ad`, `ad.`, `adv`, `adv.`, `adverb` → `adv.`
  - `prep`, `prep.`, `preposition` → `prep.`
  - `conj`, `conj.`, `conjunction` → `conj.`
  - `pron`, `pron.`, `pronoun` → `pron.`
  - `int`, `int.`, `interj`, `interj.`, `interjection` → `int.`
- 한글 표기 변환:
  - `명`, `명사`, `가산`, `불가산` → `n.`
  - `동`, `동사`, `자`, `타`, `자동사`, `타동사`, `조동사` → `v.`
  - `형`, `형용사` → `adj.`
  - `부`, `부사` → `adv.`
  - `전`, `전치사` → `prep.`
  - `접`, `접속사` → `conj.`
  - `대`, `대명사` → `pron.`
  - `감`, `감탄사` → `int.`
- 중복 제거는 `parsePosTokens(raw)`로 표준 토큰 배열(`string[]`)을 추출한 뒤, `formatPosTags(tokens, freqMap)`에서 **등장 빈도 내림차순 → 동률 시 표준 순서(`n.`, `v.`, `adj.`, `adv.`, `prep.`, `conj.`, `pron.`, `int.`)**로 `, ` 연결 반환.

### 2.2 1단계 — 원본 `품사` 열 우선 사용 & 감지 강화 (`js/parser.js`)
- `HEADER_KEYWORDS.pos` 확장:
  `['pos', 'part', 'partofspeech', 'wordclass', 'class', 'category', '품사', '품사구분', '어품', '품사영문', '품사한글']`
- **헤더 없는 파일 감지 강화**: `detectHeaderAndColumns()`에서 각 열의 상위 30행 셀 중 `PosEngine.isPosToken(cell)` 일치 비율이 **50% 이상**(최소 3개 이상)인 열을 `pos` 열로 자동 지정.
- 원본 값이 유효하면 `normalizePosString(rawPos)` 적용 및 `posSource: 'column'` 부여.

### 2.3 2단계 — `뜻(Meaning)` 열 내부 품사 태그 자동 추출 (`extractPosFromMeaning`)
- 영문 약어 패턴: 단어 경계 기반 `n.`, `v.`, `vi.`, `vt.`, `adj.`, `adv.`, `a.`, `prep.`, `conj.`, `pron.`, `int.`
- 괄호·대괄호 패턴: `(명)`, `[동]`, `(형)`, `[부]`, `(전)`, `(접)`, `(대)`, `(감)`, `(v)`, `[n.]`, `【명】`, `〈동〉` 등
- 선행 한글 태그 패턴: 줄/구절 시작의 `명.`, `동.`, `형.`, `부.`, `전.`, `접.`, `명:`, `동:`, `① 명. ... ② 동. ...`
- 하나의 뜻 문자열 안에 복수 태그(예: `n. 속성 v. 탓으로 돌리다`)가 있으면 모두 추출하여 `n., v.`로 병합하고 `posSource: 'meaning-tag'` 부여.
- 일반 한국어 단어 오탐 방지: 괄호/점/콜론/경계 기호 없는 본문 한글(예: `명백한`, `동시에`, `부족한`, `형성하다`)은 태그로 취급하지 않음.

### 2.4 3단계 — 내장 사전 + 한국어 어미 + 영어 접미사 추론 (`inferPosOffline`)

#### 3-A. 내장 경량 영단어 품사 사전 (`BUILTIN_POS_DICT`, `posSource: 'dict'`)
- 수능·내신·토익·시중 대표 단어장 핵심 어휘 및 필수 기능어(전치사, 접속사, 대명사, 부사, 조동사, 불규칙 동사, 고빈도 명사/형용사) **1,500단어 이상**을 품사 버킷별 공백 구분 문자열로 압축 저장 (파일 크기 약 25~35KB).
- **다품사 핵심 어휘 다중 품사 매핑**: `attribute`, `abstract`, `advocate`, `elaborate`, `address`, `present`, `record`, `increase`, `support`, `produce`, `object`, `subject`, `conduct`, `conflict`, `contrast`, `progress`, `project` 등 빈출 다품사 어휘는 사전에 복수 품사(`'v., n.'`, `'adj., n., v.'` 등)로 직접 저장합니다.
- 단순 활용형 원형(lemma) 보조 매칭:
  - 복수형/3인칭 단수: `-ies` → `-y`, `-es` → 제거, `-s` → 제거
  - 과거/분사형: `-ing` → 제거/`+e`/이중 자음 축약, `-ed` → 제거/`+e`/이중 자음 축약

#### 3-B. 한국어 뜻 어미 휴리스틱 (`inferPosFromKoreanMeaning`, `posSource: 'ko-heuristic'`)
- `,`, `/`, `;`, `·` 구분자로 나뉜 구절별 어미 분석 및 다중 단어장 교차 투표:
  - **동사 (`v.`)**: `~하다`, `~되다`, `~시키다`, `~지다`, `~받다`, `~나다`, `~가다`, `~오다`, `~내다`, `~두다`, `~주다`, `~치다`, `~다` (형용사 `~이다/아니다` 제외 보정)
  - **형용사 (`adj.`)**: `~적인`, `~스러운`, `~로운`, `~한`, `~운`, `~인`, `~없는`, `~있는`, `~된`, `~하는`, `~같은`, `~만한`, `~의`
  - **부사 (`adv.`)**: `~하게`, `~히`, `~적으로`, `~로써`, `~없이`, `~리`, `~껏`, `~대로`, `~채로`
  - **명사 (`n.`)**: 위 동사/형용사/부사 어미가 아닌 순수 한글 명사구(예: `환경`, `기회`, `불일치`, `효율성`, `책임감`)
- `js/analyzer.js`에서 모든 활성 단어장의 뜻을 합산해 판정하므로, 한 단어장의 뜻이 모호해도 다른 단어장의 뜻으로 보완 가능.
- **다품사 투표 및 노이즈 상한**: 쉼표·슬래시·세미콜론으로 나뉜 여러 뜻 절에서 서로 다른 품사가 검출되면(예: `옹호하다, 지지자` → `v., n.`) 품사별 투표를 누적하여 **등장 빈도 내림차순 → 동률 시 표준 순서**로 정렬하고, 오탐 방지를 위해 확신도 높은 **상위 2~3개 품사**로 제한합니다.

#### 3-C. 영어 접미사 형태소 규칙 (`inferPosFromEnglishSuffix`, `posSource: 'en-suffix'`)
- **`-ly` 예외 형용사 우선 목록 (`adj.`)**:
  `friendly`, `likely`, `unlikely`, `lovely`, `lively`, `lonely`, `costly`, `deadly`, `elderly`, `daily`, `weekly`, `monthly`, `yearly`, `early`, `ugly`, `silly`, `holy`, `timely`, `orderly`, `worldly`
  → 그 외 5글자 이상 `-ly` 단어 → `adv.`
- **명사 접미사 (`n.`)**: `-tion`, `-sion`, `-ment`, `-ness`, `-ity`, `-ance`, `-ence`, `-ism`, `-ist`, `-ship`, `-hood`, `-logy`, `-graphy`, `-dom`, `-tude`, `-ure`
- **동사 접미사 (`v.`)**: `-ize`, `-ise`, `-ify`, `-efy`
- **형용사 접미사 (`adj.`)**: `-ous`, `-ious`, `-eous`, `-ful`, `-less`, `-able`, `-ible`, `-ive`, `-ative`, `-al`, `-ial`, `-ic`, `-ical`, `-ary`, `-ory`, `-ish`, `-esque`

### 2.5 다품사 병합 · 빈도 우선 정렬 · 차트 분리 집계 규칙

1. **다품사 합집합 병합 (`mergePosTags`)**:
   - 동일 단어장 내 중복 행(`parser.js`) 및 여러 활성 단어장 통합 시(`analyzer.js`), 첫 단어장의 `pos` 하나만 취하지 않고 발견된 **모든 표준 품사 토큰을 합집합**으로 수집합니다.
   - **신뢰도 계층 분리**: 명시 계층(`column`, `meaning-tag`)에서 품사가 1개 이상 발견되면 명시 계층 토큰들만 합산·병합하고, 모든 단어장에서 명시 품사가 비어 있을 때만 3단계(`dict` → `ko-heuristic` → `en-suffix`)로 폴백합니다.
2. **빈도 우선 정렬 (`sortPosByFrequency`)**:
   - **1차 기준**: 단어장(또는 뜻 절) **등장 빈도 내림차순** (예: 3권에서 `v.`, 1권에서 `n.` → **`v., n.`** — 대표 품사가 항상 맨 앞에 위치).
   - **2차 기준 (동률)**: 표준 고정 순서(`n.` → `v.` → `adj.` → `adv.` → `prep.` → `conj.` → `pron.` → `int.`).
   - 레코드에는 `rec.pos` (`'v., n.'`), `rec.posList` (`['v.', 'n.']`), `rec.primaryPos` (`'v.'`)를 함께 보관하며, XLSX `Sheet 1: 공통 단어장` `품사` 열에는 `rec.pos` (`v., n.`) 전체를 출력합니다.
3. **대시보드 `품사별 비율` 차트 분리 집계 (`posDistribution`)**:
   - `"v., n."` 문자열을 단일 버킷으로 묶지 않고 `rec.posList`의 개별 품사(`v.`, `n.`)마다 **`+1`씩 분리 집계**하여 핵심 품사 축(`n.`, `v.`, `adj.`, `adv.` 등)만 깔끔하게 유지합니다.
   - `ratioPercent`는 분리 집계된 전체 품사 태그 총합 기준으로 계산하며, 메타 인사이트 카드(`visualizer.js`)에 **`다품사 분리 집계`** 보조 라벨을 표시합니다.

---

## 3. 수정 대상 파일 및 구체적 변경 명세

| 파일 | 작업 유형 | 주요 변경 내용 |
| :--- | :---: | :--- |
| `js/pos-engine.js` | **신규** | `VocaCore.PosEngine` 노출: `POS_ORDER`, `POS_SOURCE_PRIORITY`, `POS_SOURCE_LABELS`, `isPosToken`, `parsePosTokens`, `formatPosTags`, `normalizePosString`, `mergePosTags`, `sortPosByFrequency`, `extractPosFromMeaning`, `lookupDict`, `inferPosFromKoreanMeaning`, `inferPosFromEnglishSuffix`, `resolvePos` |
| `index.html` | 수정 | `<script defer src="./js/pos-engine.js"></script>`를 `parser.js` 앞에 로드; 컨트롤 바 정규화 옵션에 `#optAutoPos` (`오프라인 품사 자동 채우기`, 기본 checked) 체크박스 추가 |
| `js/parser.js` | 수정 | `DEFAULT_NORM_OPTIONS.autoFillPos = true`, `HEADER_KEYWORDS.pos` 확장, `detectHeaderAndColumns()` 콘텐츠 기반 `pos` 열 감지 추가, `buildEntriesFromRows()`에서 1단계(원본 품사 열 표준화) → 2단계(뜻 열 태그 추출) 적용, 중복 행 병합 시 `PosEngine.mergePosTags()`로 다품사 합집합 유지 및 `entry.pos`, `entry.posList`, `entry.posSource` 저장 |
| `js/analyzer.js` | 수정 | `analyze(wordbooks, options)`에 `autoFillPos` 반영; 다중 단어장 통합 시 명시 계층(`column`, `meaning-tag`) **다품사 합집합 병합 + 빈도 우선 정렬**(`rec.pos`, `rec.posList`, `rec.primaryPos`, `rec.posSource`) 적용; 비어 있는 단어는 전 단어장 뜻을 모아 3단계 `PosEngine.resolvePos` 실행; `rec.posList` 기반 `posDistribution` **개별 품사 분리 집계** 및 `posCoverage` 메타(`filledCount`, `totalCount`, `fillRatioPercent`, `bySource`, `multiPosCount`) 산출 |
| `js/visualizer.js` | 수정 | `renderMetaInsights()` 품사 섹션에 **품사 채움률(%) 및 출처 요약**(`원본 / 뜻 추출 / 사전 / 한국어 추론 / 접미사`)과 **`다품사 분리 집계`** 보조 안내 표시 추가 |
| `js/exporter.js` | 수정 | `Sheet 1: 공통 단어장` `품사` 열에 채워진 표준 품사 출력; `Sheet 2: 대시보드 요약`에 `품사 자동 채우기` 상태 및 `품사 채움률(%)`·출처별 건수 행 추가 |
| `js/app.js` | 수정 | `#optAutoPos` 이벤트 바인딩 및 `reparseAllWordbooks()` 연동; `단어장별 의미 열` 비교 테이블에 `품사` 열(출처 툴팁 `title="출처: 내장 사전"` 등) 표시 추가 |
| `style.css` | 수정 | `.col-pos`, `.pos-badge`, `.pos-source-meta` 경량 스타일 추가 |

---

## 4. `/apply` 단계별 구현 절차 (Step 1 ~ Step 6)

1. **Step 1 — `js/pos-engine.js` 신규 작성**:
   - 8종 표준 품사 매핑, `isPosToken`, `parsePosTokens`, `formatPosTags`, `normalizePosString`, `mergePosTags`, `sortPosByFrequency`, `extractPosFromMeaning`
   - 1,500+ 핵심 영단어·기능어 및 다품사 어휘 압축 내장 사전(`BUILTIN_POS_DICT`) + 활용형 lemma 매칭
   - `inferPosFromKoreanMeaning`(다품사 투표·상위 2~3개 제한), `inferPosFromEnglishSuffix`(`-ly` 예외 포함), 통합 `resolvePos`
2. **Step 2 — `js/parser.js` 수정**:
   - `DEFAULT_NORM_OPTIONS`에 `autoFillPos: true` 추가
   - `HEADER_KEYWORDS.pos` 확장 및 헤더 없는 `pos` 열 감지 로직 추가
   - `buildEntriesFromRows()`에 1·2단계 연동 및 중복 행 병합 시 명시 계층 다품사 합집합 병합(`entry.pos`, `entry.posList`, `entry.posSource`) 유지
3. **Step 3 — `js/analyzer.js` 수정**:
   - `autoFillPos` 옵션 수용, 다중 단어장 명시 계층 **다품사 합집합 병합 + 빈도 우선 정렬**(`rec.pos`, `rec.posList`, `rec.primaryPos`) 및 3단계(`dict` → `ko-heuristic` → `en-suffix`) 보강
   - `rec.posList` 기반 **개별 품사 분리 집계** `posDistribution` 및 `posCoverage`(`multiPosCount` 포함) 계산
4. **Step 4 — `js/visualizer.js` & `js/exporter.js` 수정**:
   - 메타 인사이트 카드에 품사 채움률, 출처별 건수 배지 및 **`다품사 분리 집계`** 보조 안내 표시
   - 요약 시트(`Sheet 2`)에 품사 자동 채우기 설정 및 채움률/출처 통계 추가
5. **Step 5 — `index.html`, `style.css`, `js/app.js` 수정**:
   - `pos-engine.js` 스크립트 태그 추가(`parser.js` 이전), `#optAutoPos` 토글 추가 및 상태 바인딩
   - 웹 탐색 테이블 비교 보기(`compare`)에 `품사` 열 및 출처 툴팁 추가
6. **Step 6 — 터미널 정적/단위 검증 (Rule 2 준수)**:
   - 모든 JS 파일 `node -c` 구문 검증 및 아래 품사 파이프라인 스모크 테스트 실행

---

## 5. 검증 계획 (Rule 2 준수)

### 5.1 터미널 정적 구문 검증
```powershell
node -c js/sample-data.js; node -c js/pos-engine.js; node -c js/parser.js; node -c js/analyzer.js; node -c js/visualizer.js; node -c js/exporter.js; node -c js/app.js
```

### 5.2 품사 파이프라인 `node -e` 스모크 검증 시나리오
1. **1단계 (원본 품사 열 표준화)**: `'동사'`, `'vt.'`, `'형'` → `'v.'`, `'v.'`, `'adj.'`
2. **2단계 (뜻 열 품사 태그 추출)**: `'(동) 버리다, 포기하다'` → `'v.'`, `'n. 속성 v. 탓으로 돌리다'` → `'n., v.'`
3. **3-A (내장 사전)**: 품사 열·뜻이 모두 비어 있는 `'abandon'`, `'because'`, `'however'`, `'between'` → `'v.'`, `'conj.'`, `'adv.'`, `'prep.'`
4. **3-B (한국어 어미 추론)**: 사전에 없는 표제어 + `'효율적으로 실행하다'` → `'v.'`, `'매우 신속한'` → `'adj.'`, `'조용하게'` → `'adv.'`, `'생태계'` → `'n.'`
5. **3-C (영어 접미사 추론 + `-ly` 예외)**: `'friendly'` → `'adj.'` (`adv.` 아님), `'modernization'` → `'n.'`, `'intensify'` → `'v.'`, `'tremendous'` → `'adj.'`
6. **실전 2열 단어장 통합 검증**: `영단어`/`뜻` 2열만 있는 2권 단어장 업로드 시 `Sheet 1: 공통 단어장`의 `품사` 열이 95% 이상 채워지며, `autoFillPos: false` 전환 시 빈 값으로 복원되는지 확인.
7. **다품사 병합 & 빈도 우선 정렬**: 3권에서 `v.`, 1권에서 `n.`이 수집된 표제어는 `rec.pos === 'v., n.'` (`primaryPos === 'v.'`), 2권 `v.` + 2권 `n.` 동률 시 표준 순서로 `'n., v.'`, XLSX `Sheet 1` `품사` 셀에 `'v., n.'` 출력 확인.
8. **대시보드 품사 차트 분리 집계**: `rec.pos === 'v., n.'`인 단어가 `posDistribution`에 `'v., n.'` 단일 버킷으로 생기지 않고 `'v.'`과 `'n.'` 각각의 카운트에 `+1`씩 분리 반영되는지 확인.

### 5.3 브라우저 및 Git 정책
- **브라우저 시각 검증**: Rule 1에 따라 자동 실행하지 않으며, 필요 시 `/scratchpad` 명령으로 요청합니다.
- **Git 커밋/푸시**: Rule 3/4에 따라 자동 실행하지 않으며, `/git-commit` 명령 시 수행합니다.

---

## 6. 승인 안내

- 본 문서는 `/ask` 모드로 작성된 **계획서 전용** 파일이며, 프로젝트 소스 코드는 전혀 수정되지 않았습니다.
- 검토 후 **`/apply`** 를 입력해 주시면 Step 1 ~ Step 6을 순서대로 구현하고 터미널 정적·단위 검증 결과를 보고하겠습니다.

# VocaCore — 오프라인 3단계 품사(POS) 자동 채우기 구현 계획서 (v2 · 한글 표기)

- **작성 시각**: `2027-01-02 00:42 (KST)`
- **대상 프로젝트**: `c:\Users\user\Desktop\local\12voca_core`
- **실행 모드**: `/ask` 계획서 전용 (소스 코드 미수정, `/apply` 승인 대기)
- **이전 계획서**: [2027-01-02_0039_offline_pos_auto_fill_plan.md](file:///c:/Users/user/Desktop/local/12voca_core/.plans/2027-01-02_0039_offline_pos_auto_fill_plan.md) (이력 보존)
- **연관 규칙**: Rule 1(브라우저 자동 실행 금지), Rule 2(터미널 정적 검증), Rule 3/4(자동 커밋 금지), Rule 5(`/ask` 계획서 전용 및 KST 파일명 규칙), Rule 7(`/apply` 즉시 실행)
- **핵심 목표**: 외부 네트워크·API 호출 없이 **완전 오프라인 3단계 파이프라인**으로 비어 있는 `품사(POS)` 열을 자동 채우고, 대시보드·탐색 테이블·XLSX 전체에서 **한글 품사 표기(`명사`, `동사`, `형용사`, `부사`, `전치사`, `접속사`, `대명사`, `감탄사`)**로 일관 표시합니다.

### 개정 이력 (v1 → v2)
- 표준 품사 출력 형식을 영문 약어(`n.`, `v.`, `adj.`, `adv.` 등)에서 **한글 품사명(`명사`, `동사`, `형용사`, `부사`, `전치사`, `접속사`, `대명사`, `감탄사`)**으로 전면 통일했습니다.
- 원본 파일이나 기존 샘플(`js/sample-data.js`)에 영문 약어(`v.`, `adj.`, `n.`)가 들어 있더라도 1단계 표준화(`normalizePosString`)를 거쳐 모두 한글 품사로 변환됩니다.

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
- **한글 표준 품사 표기 8종 통일**:
  `명사`, `동사`, `형용사`, `부사`, `전치사`, `접속사`, `대명사`, `감탄사`
  *(복수 품사는 우선순위 순서로 `, ` 연결 — 예: `명사, 동사`, `형용사, 부사`)*
- **원본 뜻 문자열 보존**: 각 단어장의 원문 의미 문자열은 훼손하지 않고 그대로 유지하며, 품사만 추출·보강합니다.
- **ON/OFF 토글 지원**: 컨트롤 바에 **`오프라인 품사 자동 채우기`** 체크박스(기본 **ON**)를 두어 원본 품사 열만 사용하는 모드로 즉시 전환할 수 있습니다.

---

## 2. 오프라인 3단계 파이프라인 상세 설계 (`js/pos-engine.js` 신규)

```mermaid
flowchart TD
    A["입력: 영단어 + 원본 품사 열 + 각 단어장 뜻 목록"] --> B{"1단계: 원본 품사 열 존재?"}
    B -- "있음" --> B1["한글 표준화(normalizePosString)<br/>예: vt. → 동사, adj. → 형용사<br/>posSource: 'column'"]
    B -- "비어 있음" --> C{"2단계: 뜻 열 내 명시 품사 태그 추출<br/>(v., n., (명), [동], 형. 등)"}
    C -- "발견됨" --> C1["한글 표준화 및 복수 품사 병합<br/>예: 명사, 동사<br/>posSource: 'meaning-tag'"]
    C -- "없음" --> D{"3-A: 내장 경량 영단어 품사 사전<br/>(1,500+ 핵심 어휘 + 원형 매칭)"}
    D -- "매칭됨" --> D1["한글 품사 반환<br/>posSource: 'dict'"]
    D -- "미등록" --> E{"3-B: 한국어 뜻 어미 휴리스틱<br/>(다중 단어장 뜻 합산 분석)"}
    E -- "판별됨" --> E1["추론 한글 품사 반환<br/>posSource: 'ko-heuristic'"]
    E -- "불확실" --> F{"3-C: 영어 접미사 형태소 규칙<br/>(-ly 예외 형용사 우선 처리)"}
    F -- "매칭됨" --> F1["접미사 한글 품사 반환<br/>posSource: 'en-suffix'"]
    F -- "미매칭" --> G["빈 값 유지 ('')"]
```

### 2.1 한글 표준화 유틸 (`normalizePosString`)
- 표준 순서 상수:
  `POS_ORDER = ['명사', '동사', '형용사', '부사', '전치사', '접속사', '대명사', '감탄사']`
- 입력 표기 매핑 규칙:
  - **`명사`**: `n`, `n.`, `noun`, `nouns`, `cn`, `un`, `c`, `u`, `명`, `명사`, `가산`, `불가산`
  - **`동사`**: `v`, `v.`, `vi`, `vi.`, `vt`, `vt.`, `verb`, `verbs`, `aux`, `aux.`, `동`, `동사`, `자`, `타`, `자동사`, `타동사`, `조동사`
  - **`형용사`**: `a`, `a.`, `adj`, `adj.`, `adjective`, `형`, `형용사`
  - **`부사`**: `ad`, `ad.`, `adv`, `adv.`, `adverb`, `부`, `부사`
  - **`전치사`**: `prep`, `prep.`, `preposition`, `전`, `전치사`
  - **`접속사`**: `conj`, `conj.`, `conjunction`, `접`, `접속사`
  - **`대명사`**: `pron`, `pron.`, `pronoun`, `대`, `대명사`
  - **`감탄사`**: `int`, `int.`, `interj`, `interj.`, `interjection`, `감`, `감탄사`
- 중복 제거 후 `POS_ORDER` 순서로 `, ` 연결 반환 (예: `'vt.'` → `'동사'`, `'n., v.'` → `'명사, 동사'`, `'형'` → `'형용사'`).

### 2.2 1단계 — 원본 `품사` 열 우선 사용 & 감지 강화 (`js/parser.js`)
- `HEADER_KEYWORDS.pos` 확장:
  `['pos', 'part', 'partofspeech', 'wordclass', 'class', 'category', '품사', '품사구분', '어품', '품사영문', '품사한글']`
- **헤더 없는 파일 감지 강화**: `detectHeaderAndColumns()`에서 각 열의 상위 30행 셀 중 `PosEngine.isPosToken(cell)` 일치 비율이 **50% 이상**(최소 3개 이상)인 열을 `pos` 열로 자동 지정.
- 원본 값이 유효하면 `normalizePosString(rawPos)` 적용 및 `posSource: 'column'` 부여.

### 2.3 2단계 — `뜻(Meaning)` 열 내부 품사 태그 자동 추출 (`extractPosFromMeaning`)
- 영문 약어 패턴: 단어 경계 기반 `n.`, `v.`, `vi.`, `vt.`, `adj.`, `adv.`, `a.`, `prep.`, `conj.`, `pron.`, `int.`
- 괄호·대괄호 패턴: `(명)`, `[동]`, `(형)`, `[부]`, `(전)`, `(접)`, `(대)`, `(감)`, `(v)`, `[n.]`, `【명】`, `〈동〉` 등
- 선행 한글 태그 패턴: 줄/구절 시작의 `명.`, `동.`, `형.`, `부.`, `전.`, `접.`, `명:`, `동:`, `① 명. ... ② 동. ...`
- 하나의 뜻 문자열 안에 복수 태그(예: `n. 속성 v. 탓으로 돌리다`)가 있으면 모두 추출하여 `명사, 동사`로 병합하고 `posSource: 'meaning-tag'` 부여.
- 일반 한국어 단어 오탐 방지: 괄호/점/콜론/경계 기호 없는 본문 한글(예: `명백한`, `동시에`, `부족한`, `형성하다`)은 태그로 취급하지 않음.

### 2.4 3단계 — 내장 사전 + 한국어 어미 + 영어 접미사 추론 (`inferPosOffline`)

#### 3-A. 내장 경량 영단어 품사 사전 (`BUILTIN_POS_DICT`, `posSource: 'dict'`)
- 수능·내신·토익·시중 대표 단어장 핵심 어휘 및 필수 기능어(전치사, 접속사, 대명사, 부사, 조동사, 불규칙 동사, 고빈도 명사/형용사) **1,500단어 이상**을 품사 버킷별 공백 구분 문자열로 압축 저장 (파일 크기 약 25~35KB).
- 단순 활용형 원형(lemma) 보조 매칭:
  - 복수형/3인칭 단수: `-ies` → `-y`, `-es` → 제거, `-s` → 제거
  - 과거/분사형: `-ing` → 제거/`+e`/이중 자음 축약, `-ed` → 제거/`+e`/이중 자음 축약

#### 3-B. 한국어 뜻 어미 휴리스틱 (`inferPosFromKoreanMeaning`, `posSource: 'ko-heuristic'`)
- `,`, `/`, `;`, `·` 구분자로 나뉜 구절별 어미 분석 및 다중 단어장 교차 투표:
  - **`동사`**: `~하다`, `~되다`, `~시키다`, `~지다`, `~받다`, `~나다`, `~가다`, `~오다`, `~내다`, `~두다`, `~주다`, `~치다`, `~다` (형용사 `~이다/아니다` 제외 보정)
  - **`형용사`**: `~적인`, `~스러운`, `~로운`, `~한`, `~운`, `~인`, `~없는`, `~있는`, `~된`, `~하는`, `~같은`, `~만한`, `~의`
  - **`부사`**: `~하게`, `~히`, `~적으로`, `~로써`, `~없이`, `~리`, `~껏`, `~대로`, `~채로`
  - **`명사`**: 위 동사/형용사/부사 어미가 아닌 순수 한글 명사구(예: `환경`, `기회`, `불일치`, `효율성`, `책임감`)
- `js/analyzer.js`에서 모든 활성 단어장의 뜻을 합산해 판정하므로, 한 단어장의 뜻이 모호해도 다른 단어장의 뜻으로 보완 가능.

#### 3-C. 영어 접미사 형태소 규칙 (`inferPosFromEnglishSuffix`, `posSource: 'en-suffix'`)
- **`-ly` 예외 형용사 우선 목록 (`형용사`)**:
  `friendly`, `likely`, `unlikely`, `lovely`, `lively`, `lonely`, `costly`, `deadly`, `elderly`, `daily`, `weekly`, `monthly`, `yearly`, `early`, `ugly`, `silly`, `holy`, `timely`, `orderly`, `worldly`
  → 그 외 5글자 이상 `-ly` 단어 → **`부사`**
- **명사 접미사 (`명사`)**: `-tion`, `-sion`, `-ment`, `-ness`, `-ity`, `-ance`, `-ence`, `-ism`, `-ist`, `-ship`, `-hood`, `-logy`, `-graphy`, `-dom`, `-tude`, `-ure`
- **동사 접미사 (`동사`)**: `-ize`, `-ise`, `-ify`, `-efy`
- **형용사 접미사 (`형용사`)**: `-ous`, `-ious`, `-eous`, `-ful`, `-less`, `-able`, `-ible`, `-ive`, `-ative`, `-al`, `-ial`, `-ic`, `-ical`, `-ary`, `-ory`, `-ish`, `-esque`

---

## 3. 수정 대상 파일 및 구체적 변경 명세

| 파일 | 작업 유형 | 주요 변경 내용 |
| :--- | :---: | :--- |
| `js/pos-engine.js` | **신규** | `VocaCore.PosEngine` 노출: `POS_ORDER`(한글 8종), `POS_SOURCE_PRIORITY`, `POS_SOURCE_LABELS`, `isPosToken`, `normalizePosString`, `extractPosFromMeaning`, `lookupDict`, `inferPosFromKoreanMeaning`, `inferPosFromEnglishSuffix`, `resolvePos` |
| `index.html` | 수정 | `<script defer src="./js/pos-engine.js"></script>`를 `parser.js` 앞에 로드; 컨트롤 바 정규화 옵션에 `#optAutoPos` (`오프라인 품사 자동 채우기`, 기본 checked) 체크박스 추가 |
| `js/parser.js` | 수정 | `DEFAULT_NORM_OPTIONS.autoFillPos = true`, `HEADER_KEYWORDS.pos` 확장, `detectHeaderAndColumns()` 콘텐츠 기반 `pos` 열 감지 추가, `buildEntriesFromRows()`에서 1단계(원본 품사 열 한글 표준화) → 2단계(뜻 열 태그 추출) 적용 및 `entry.pos`, `entry.posSource` 저장 |
| `js/analyzer.js` | 수정 | `analyze(wordbooks, options)`에 `autoFillPos` 반영; 다중 단어장 통합 시 `POS_SOURCE_PRIORITY` 기준 대표 `pos`/`posSource` 선정; 비어 있는 단어는 전 단어장 뜻을 모아 3단계 `PosEngine.resolvePos` 실행; `posDistribution` 복수 품사(`명사, 동사` → `명사`/`동사`) 분리 집계 및 `posCoverage` 메타(`filledCount`, `totalCount`, `fillRatioPercent`, `bySource`) 산출 |
| `js/visualizer.js` | 수정 | `renderMetaInsights()` 품사 섹션에 **한글 품사 분포 막대** + **품사 채움률(%) 및 출처 요약**(`원본 / 뜻 추출 / 사전 / 한국어 추론 / 접미사`) 표시 추가 |
| `js/exporter.js` | 수정 | `Sheet 1: 공통 단어장` `품사` 열에 한글 표준 품사(`명사`, `동사`, `형용사`, `부사` 등) 출력; `Sheet 2: 대시보드 요약`에 `품사 자동 채우기` 상태 및 `품사 채움률(%)`·출처별 건수 행 추가 |
| `js/app.js` | 수정 | `#optAutoPos` 이벤트 바인딩 및 `reparseAllWordbooks()` 연동; `단어장별 의미 열` 비교 테이블에 `품사` 열(한글 배지 + 출처 툴팁 `title="출처: 내장 사전"` 등) 표시 추가 |
| `style.css` | 수정 | `.col-pos`, `.pos-badge`, `.pos-source-meta` 경량 스타일 추가 |

> *(참고: 기존 [js/sample-data.js](file:///c:/Users/user/Desktop/local/12voca_core/js/sample-data.js)의 `v.`, `adj.`, `n.` 표기도 1단계 `normalizePosString()`을 통해 자동으로 `동사`, `형용사`, `명사`로 변환·표시됩니다. 원본 샘플 파일 수정 없이도 영문→한글 자동 변환이 검증됩니다.)*

---

## 4. `/apply` 단계별 구현 절차 (Step 1 ~ Step 6)

1. **Step 1 — `js/pos-engine.js` 신규 작성**:
   - 한글 8종 표준 품사 매핑, `isPosToken`, `normalizePosString`, `extractPosFromMeaning`
   - 1,500+ 핵심 영단어·기능어 압축 내장 사전(`BUILTIN_POS_DICT`) + 활용형 lemma 매칭
   - `inferPosFromKoreanMeaning`, `inferPosFromEnglishSuffix`(`-ly` 예외 포함), 통합 `resolvePos`
2. **Step 2 — `js/parser.js` 수정**:
   - `DEFAULT_NORM_OPTIONS`에 `autoFillPos: true` 추가
   - `HEADER_KEYWORDS.pos` 확장 및 헤더 없는 `pos` 열 감지 로직 추가
   - `buildEntriesFromRows()`에 1·2단계 연동 및 중복 병합 시 우선순위(`column` > `meaning-tag`) 기반 `pos` 유지
3. **Step 3 — `js/analyzer.js` 수정**:
   - `autoFillPos` 옵션 수용, 다중 단어장 `posSource` 우선순위 병합 및 3단계(`dict` → `ko-heuristic` → `en-suffix`) 보강
   - 복수 품사(`명사, 동사`) 분리 집계 기반 `posDistribution` 및 `posCoverage` 계산
4. **Step 4 — `js/visualizer.js` & `js/exporter.js` 수정**:
   - 메타 인사이트 카드에 한글 품사 비율 막대 + 채움률/출처 요약 표시
   - 요약 시트(`Sheet 2`)에 품사 자동 채우기 설정 및 채움률/출처 통계 추가
5. **Step 5 — `index.html`, `style.css`, `js/app.js` 수정**:
   - `pos-engine.js` 스크립트 태그 추가(`parser.js` 이전), `#optAutoPos` 토글 추가 및 상태 바인딩
   - 웹 탐색 테이블 비교 보기(`compare`)에 `품사` 열 및 출처 툴팁 추가
6. **Step 6 — 터미널 정적/단위 검증 (Rule 2 준수)**:
   - 모든 JS 파일 `node -c` 구문 검증 및 한글 품사 출력 스모크 테스트 실행

---

## 5. 검증 계획 (Rule 2 준수)

### 5.1 터미널 정적 구문 검증
```powershell
node -c js/sample-data.js; node -c js/pos-engine.js; node -c js/parser.js; node -c js/analyzer.js; node -c js/visualizer.js; node -c js/exporter.js; node -c js/app.js
```

### 5.2 품사 파이프라인 `node -e` 스모크 검증 시나리오 (한글 출력 기준)
1. **1단계 (원본 품사 열 한글 표준화)**: `'v.'`, `'vt.'`, `'형'` → `'동사'`, `'동사'`, `'형용사'`
2. **2단계 (뜻 열 품사 태그 추출)**: `'(동) 버리다, 포기하다'` → `'동사'`, `'n. 속성 v. 탓으로 돌리다'` → `'명사, 동사'`
3. **3-A (내장 사전)**: 품사 열·뜻이 모두 비어 있는 `'abandon'`, `'because'`, `'however'`, `'between'` → `'동사'`, `'접속사'`, `'부사'`, `'전치사'`
4. **3-B (한국어 어미 추론)**: 사전에 없는 표제어 + `'효율적으로 실행하다'` → `'동사'`, `'매우 신속한'` → `'형용사'`, `'조용하게'` → `'부사'`, `'생태계'` → `'명사'`
5. **3-C (영어 접미사 추론 + `-ly` 예외)**: `'friendly'` → `'형용사'` (`부사` 아님), `'modernization'` → `'명사'`, `'intensify'` → `'동사'`, `'tremendous'` → `'형용사'`
6. **실전 2열 단어장 통합 검증**: `영단어`/`뜻` 2열만 있는 2권 단어장 업로드 시 `Sheet 1: 공통 단어장`의 `품사` 열이 **한글 품사(`명사`, `동사`, `형용사`, `부사` 등)**로 95% 이상 채워지며, `autoFillPos: false` 전환 시 빈 값으로 복원되는지 확인.

### 5.3 브라우저 및 Git 정책
- **브라우저 시각 검증**: Rule 1에 따라 자동 실행하지 않으며, 필요 시 `/scratchpad` 명령으로 요청합니다.
- **Git 커밋/푸시**: Rule 3/4에 따라 자동 실행하지 않으며, `/git-commit` 명령 시 수행합니다.

---

## 6. 승인 안내

- 본 문서는 `/ask` 모드로 작성된 **계획서 전용(v2 · 한글 표기)** 파일이며, 프로젝트 소스 코드는 전혀 수정되지 않았습니다.
- 검토 후 **`/apply`** 를 입력해 주시면 Step 1 ~ Step 6을 순서대로 구현하고 터미널 정적·단위 검증 결과를 보고하겠습니다.

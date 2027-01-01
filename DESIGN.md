# VocaCore (`12voca_core`) — DESIGN

## 브랜드 아이덴티티
- 로고 자산: [voca_core1.png](./.image/voca_core1.png) (포레스트/에메랄드/민트 톤의 3권 단어장 + 벤 다이어그램 체크 아이콘)
- 톤 & 매너: 명확하고 신뢰감 있는 에디토리얼 학습 분석 대시보드

## 컬러 토큰 (`style.css` `:root`)
| 역할 | 토큰 | 값 | 비고 |
| :--- | :--- | :--- | :--- |
| Primary Forest | `--brand-forest` | `#114B2C` | 브랜드 타이틀, 완전 공통 강조 |
| Primary Emerald | `--brand-emerald` | `#1E7F4B` | 주요 CTA, 기준 공통 강조 |
| Emerald Hover | `--brand-emerald-hover` | `#17663C` | 버튼 호버 |
| Mint Accent | `--brand-mint` | `#9CE0B6` | 보조 차트 시리즈 |
| Mint Soft | `--brand-mint-soft` | `#EEFBF3` | 드롭존·활성 칩 배경 |
| Page Surface | `--surface-page` | `#F7FAF8` | 전체 배경 |
| Card Surface | `--surface-card` | `#FFFFFF` | 카드·테이블 표면 |
| Subtle Border | `--border-subtle` | `#DCE8E0` | 기본 경계선 |
| Primary Text | `--text-primary` | `#0F2418` | 본문·KPI 수치 (≥12:1) |
| Secondary Text | `--text-secondary` | `#435A4C` | 보조 라벨·캡션 (≥6.5:1) |
| Empty Cell Text | `--text-empty` | `#5A7265` | 미수록 셀 표시 (≥5.0:1, WCAG AA) |
| Heatmap Mid | `--heatmap-mid` | `#267A4D` | 35~49% 히트맵 구간 (흰색 글자 대비 ≥5.2:1) |

## 타이포그래피
- 기본 서체: `'IBM Plex Sans', 'IBM Plex Sans KR', system-ui, -apple-system, 'Segoe UI', sans-serif`
- 숫자 정렬: 모든 수치·비율·KPI·테이블 숫자 열에 `font-variant-numeric: tabular-nums` 적용
- 최소 폰트 크기 하한: **`12px`** (초소형 배지·눈금 금지)

## 레이아웃 & 곡률
- 8pt 그리드 기반 여백(`8px / 16px / 24px / 32px`)
- **3단계 곡률 체계**: `--radius-sm: 8px` (버튼·입력·배지·히트맵 셀), `--radius-md: 12px` (내부 카드·드롭존·테이블 래퍼), `--radius-lg: 16px` (메인 패널·KPI 카드·모달), `999px` (필 배지)
- 둥근 모서리 카드에는 두꺼운 상단/좌측 악센트 보더를 두지 않고 내부 순번 배지 컬러로 식별합니다.

## 접근성 & 반응형
- WCAG 2.1 AA 명도 대비 `≥ 4.5:1` 준수
- 터치 환경(`@media (pointer: coarse)`) 주요 인터랙티브 요소 최소 터치 타깃 **`44px`**
- 브레이크포인트: Desktop `≥1200px` / Tablet `768~1199px` / Mobile `<768px` (모바일 테이블은 영단어 열만 `sticky` 고정)
- `@media (prefers-reduced-motion: reduce)` 준수

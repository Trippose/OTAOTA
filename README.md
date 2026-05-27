# OTA 예약 리스트 생성기

외국인 개별 관광객의 OTA 예약 리스트를 **현실적으로 랜덤 생성**하는 단일 페이지 도구. **이중 비번 AES-256-GCM 페이지 암호화** + PWA + 인터넷 의존 0.

---

## 핵심 기능

- 조건값 입력(상품명·기간·국가 비중·인원·생성 기준)으로 더미 예약 리스트 생성
- 결과 9컬럼: NO. · 예약번호 · 상품명 · 이름 · 국적 · 예약인원 · 이용일 · 예약일 · 상태
- **현실 분포** 반영
  - 인원: 1~2명 70% · 3~4명 20% · 5명+ 10% (외국인 개별 관광객 패턴)
  - 이용일: 한국 공휴일·요일·**자국 명절**(춘절·국경절·골든위크·오봉·연말 등) 가중치
  - 예약일: 이용일 -15~28일 가중치 최고
  - 상태: 이용일 vs 오늘 기준 자동(과거 → 완료/취소/노쇼, 미래 → 확정/취소)
- **국적별 자연스러운 영문명**
  - 구미주 `[First Last]` · 일본 `[Last First]` · 중국 `[Surname Given]` · 홍콩 `[English Surname]` · 대만 `[Surname 병음]`
- **예약번호 영구 무중복** (localStorage 풀, 영문 5 + 숫자 5 위치 셔플 = 10자)
- 표기 언어 한글/영어 토글 (국적·상태 즉시 갱신)
- 엑셀 부분 업로드 → **빈 셀만 랜덤 채움** (채워진 셀·수동 편집 셀 보존)
- 셀 더블클릭 인라인 편집 (✏ 표시)
- 엑셀(.xlsx) / PDF(A4 가로, 한글 임베드) 다운로드
- localStorage 4종 영속화: 마지막 조건 / 프리셋 / 히스토리 10세트 / 상품명 풀
- PWA 설치 가능 (manifest + Service Worker, 오프라인 동작)

---

## 보안 모델 (R2 — StatiCrypt 방식 자체 구현)

- 페이지 전체를 **AES-256-GCM**으로 암호화하여 `dist/index.html`에 인라인
- 두 비번을 `pwd1|pwd2`로 결합 → **PBKDF2-SHA256 600,000회 반복**으로 키 유도
- 두 비번 모두 정확해야 복호화 성공 (authenticated encryption — authTag 무결성 검증)
- 비번 미입력·오타 시 페이지 자체가 random bytes → **JS 우회 불가**
- 코드에 비번·시크릿 하드코딩 0
- CDN 의존성 0 — 모든 라이브러리 `vendor/` 로컬 동봉
- 외부 네트워크 호출 0 (모든 처리 브라우저 로컬)
- 사용자 입력은 `textContent`·DOM API로 안전 삽입 (XSS 방지)

### 비번 분배 권장 (운영 가이드)
- 각 비번 12자 이상, 영문대소·숫자·특수문자 혼합
- **채널 분리**: 비번1 = 음성통화 / 비번2 = 대면 또는 SMS
- 이메일·카톡·일반 메신저 X (로그 영구 보존, 디지털 포렌식 위험)
- 비번 분실·유출 의심 시: 빌드 재실행 + 새 비번 → 재배포 + 사용자 재전달 (약 5분)

### 보안 한계 (정직 고지)
- StatiCrypt 류 자기암호 방식은 **brute force가 이론상 가능** (단, 24자+ 강력 비번이면 우주 수명 단위로 안전)
- 비번이 노출된 시점부터는 페이지 무방비 → 비번 회전 정책 필요
- localStorage는 브라우저 내 평문 저장 — 비번 게이트 통과 후 PC 도난 시 데이터 접근 가능. 민감도 ↑이면 `[전체 초기화]` 버튼으로 사용 후 즉시 삭제 권장

---

## 빠른 시작

### 1. 의존성 설치
```bash
npm install
```

### 2. 비번 설정 (.env)
```bash
cp env.template.txt .env
# .env 열어서 OTA_RL_PWD1, OTA_RL_PWD2를 강력한 비번으로 교체
```

### 3. 빌드
```bash
npm run build
# 또는: OTA_RL_PWD1=xxx OTA_RL_PWD2=yyy node scripts/build.js
```
결과: `dist/` 폴더에 암호화된 `index.html` + PWA 자산.

### 4. 로컬 테스트
```bash
npm run serve
# 브라우저: http://localhost:5173/
# 두 비번 입력 → 잠금 해제 → 메인 화면
```

### 5. 배포 (GitHub Pages)
- GitHub **private** repo 생성 + 코드 push
- Settings → Pages → Source: `dist/` 폴더 또는 main 브랜치
- 배포 URL을 다른 1명에게 전달 + 두 비번을 각각 다른 채널로 분배

---

## 프로젝트 구조

```
.
├── src/                    # 평문 소스 (개발용)
│   ├── index.html          # 메인 HTML/CSS + @@INCLUDE 마커
│   ├── data.js             # 이름풀·국가·공휴일·명절 상수
│   ├── engine.js           # 랜덤 엔진
│   ├── ui.js               # UI·렌더링·셀편집·영속화
│   ├── exporter.js         # 엑셀/PDF/업로드 파싱
│   └── main.js             # 초기화·이벤트 바인딩
├── public/                 # 정적 자산 (빌드 시 dist/로 복사)
│   ├── manifest.json       # PWA
│   ├── sw.js               # Service Worker (cache-first)
│   ├── icons/              # PWA 아이콘 (placeholder PNG)
│   ├── fonts/              # Noto Sans KR ttf (PDF 한글 임베드)
│   └── vendor/             # xlsx·jsPDF·jspdf-autotable·dayjs (CDN 의존 0)
├── dist/                   # 빌드 결과 (gitignored — 재생성 가능)
│   └── index.html          # AES-256-GCM 암호화된 메인 페이지
├── scripts/
│   └── build.js            # 인라인 합치기 + 암호화 + dist 생성
├── .gitignore
├── env.template.txt        # 비번 환경변수 템플릿
└── package.json
```

---

## 사용법

### 조건 설정
1. **상품명** — 드롭다운에서 선택 또는 ✏ 버튼으로 직접 입력 (자동 풀 누적)
2. **기간** — 지난달 / 이번달 / 직접 입력 (달력)
3. **국가 비중** — 4그룹(구미주·일본·중국·중화권) %, 합계 100% 아니어도 자동 정규화. `[+ 개별 국가 추가]`로 태국·베트남·독일·프랑스 등 추가 가능
4. **생성 기준** — 건수(N행) 또는 총인원(M명 → 평균 2.1로 행 수 역산)
5. **최대 인원** — 1~10명 (기본 6)
6. **[🎲 빈칸 랜덤 채우기]** 클릭

### 엑셀 부분 업로드
1. `[📋 템플릿 다운로드]` → 빈 헤더 .xlsx 받기
2. 일부 셀만 채우고(예: 게스트명·이용일만) 저장
3. `[📁 엑셀 업로드]`
4. 화면 테이블에 채워진 셀(검정)·빈 셀(회색 점선)이 표시됨
5. 조건 설정 후 `[🎲 빈칸 랜덤 채우기]` → 빈 셀만 갱신

### 셀 인라인 수정
- 결과 테이블의 셀을 **더블클릭** → 편집 모드
- 컬럼별 입력 타입: 텍스트·숫자·날짜·드롭다운
- Enter/blur 저장, Esc 취소
- 편집된 셀은 ✏ 표시
- 엑셀·PDF 다운로드 시 편집값 반영

### 다운로드
- **[📊 엑셀]** — `.xlsx` (컬럼 폭 자동, 표기 언어 반영)
- **[📄 PDF]** — A4 가로, 페이지 번호, Noto Sans KR 한글 임베드
- **[🖨 인쇄]** — 브라우저 인쇄 (사이드바·버튼 자동 숨김)

### 영속화·프리셋·히스토리
- 마지막 조건은 자동 저장 → 다음 방문 시 복원 (`[↺ 마지막 조건 복원]` 수동 호출도 가능)
- `[⭐ 프리셋 저장]`으로 조건 조합에 이름 붙여 저장 (예: "일본 6월 골든위크")
- 사이드바 `🕘 히스토리`에서 최근 10세트 결과 재조회·재다운로드
- `🗑 전체 초기화` — 모든 localStorage 일괄 삭제 (조건·프리셋·히스토리·상품명 풀·예약번호 풀)

---

## 분포 검증 결과 (참고)

50건 생성 시 (브라우저 검증 2026-05-27):
- 인원 분포 — 1~2명 76% / 3~4명 18% / 5명+ 6% (목표 70/20/10 부합)
- 국가 분포 — 구미주 30% / 일본 40% / 중국 20% / 중화권 10% 조건 → 실제 비율 일관
- 이름 — 국적별 자연 영문명 정상 (Brandon Brown / Saito Hayato / Patrick Mak / Hsieh Chia-ling / Pan Ting)
- 상태 — 과거 이용일 80%+가 완료/취소

---

## 사용 라이브러리 (모두 로컬 동봉 — CDN 의존 0)

| 라이브러리 | 버전 | 라이선스 |
|---|---|---|
| [SheetJS](https://sheetjs.com) (xlsx) | 0.18.5 | Apache-2.0 |
| [jsPDF](https://github.com/parallax/jsPDF) | 2.5.1 | MIT |
| [jspdf-autotable](https://github.com/simonbengtsson/jsPDF-AutoTable) | 3.8.2 | MIT |
| [dayjs](https://day.js.org) | 1.11.10 | MIT |
| [Noto Sans KR](https://fonts.google.com/noto/specimen/Noto+Sans+KR) | latest | OFL 1.1 |

---

## 정직 메모

- 인원·예약일·상태 분포 수치는 **업계 통상 추정치** (정확한 단일 출처 없음). 운영자가 임의로 조정 가능 (소스 `src/data.js`의 `GUEST_DISTRIBUTION`, `BOOKING_LEAD_DISTRIBUTION`, `STATUS_DISTRIBUTION` 편집).
- 자국 명절 양력은 KASI/한국천문연구원·각국 공식 캘린더 기준 추정 (2025~2027).
- 게스트명 풀은 각 국가 공개 인기 이름 상위 표본 (저작권 영향 없는 흔한 이름).
- 보안: AES-256-GCM + PBKDF2 600K iter는 강력하지만 **이론상 brute force 가능**. 비번 길이·복잡도가 절대적 방어선.

---

## 라이선스

내부 도구 — 외부 공개 금지. 운영자 + 1명 제한 사용.

# CLAUDE.md — language-app

> AI가 이 프로젝트를 작업할 때 참고하는 핵심 지침.
> 세션 시작 시 자동으로 로딩됩니다.

---

## 프로젝트 개요

한국어 어순 슬롯 매핑 방식의 외국어 학습 웹앱.
사용자가 한국어 문장에서 빈칸(슬롯)을 채우는 방식으로 외국어 어순을 체득하게 설계됨.

- **지원 언어**: 영어(en), 일본어(jp), 중국어(zh), 스페인어(es)
- **레벨**: 1~5단계 (입문 → 마스터)
- **상황**: 자기소개, 카페, 공항, 여행, 비즈니스, 일상 (6가지)

---

## 기술 스택

| 항목 | 버전/내용 |
|:---|:---|
| 프레임워크 | Next.js 16 (App Router) |
| UI | React 19 |
| 언어 | TypeScript 5 |
| 스타일 | Tailwind CSS **v4** (`@import "tailwindcss"`) |
| AI | Claude Haiku (`claude-haiku-4-5-20251001`) |
| 상태 관리 | localStorage (서버 없음) |

> Tailwind v4 주의: `@apply` 최소화. v3 문법(`theme()`, `@layer`) 사용 금지.
> 스타일은 인라인 style 속성 또는 `className="bg-[#FAF8F4]"` 형태로 적용.

---

## 프로젝트 구조

```
app/
  api/
    generate-intro/route.ts      # Claude API — 언어 소개 생성
    generate-phrases/route.ts    # Claude API — 어순 슬롯 문장 동적 생성
  lib/
    types.ts         # 타입 정의 (LangCode, Level, Situation, Slot, Phrase 등)
    history.ts       # 세션 이력 저장 + 통계 + 약점 슬롯 분석
    vocab.ts         # 단어장 CRUD
    lang.ts          # 언어별 메타데이터 (이름, 플래그 등)
    phrases.ts       # 문장 데이터
    phrases-cache.ts # 생성 문장 캐싱
  page.tsx             # / 홈 랜딩
  start/page.tsx       # 언어·레벨·상황 선택 (3단계)
  intro/page.tsx       # 언어 소개 화면
  learn/page.tsx       # 슬롯 학습 핵심 화면 (메인)
  done/page.tsx        # 학습 완료 + 단어 누적
  vocab/page.tsx       # 단어장 목록
  vocab/quiz/page.tsx  # 단어장 시험
  stats/page.tsx       # 학습 통계 + 약점 분석 + 어순/어휘 분리
  settings/page.tsx    # 설정 + 데이터 초기화
```

---

## 환경변수

```bash
ANTHROPIC_API_KEY=sk-ant-...   # 필수. API 라우트에서만 사용
```

`.env.local`에 설정. Vercel 배포 시 동일한 키 등록 필요.

---

## 디자인 시스템 (Warm Minimal)

| 역할 | 색상 |
|:---|:---|
| 배경 | `#FAF8F4` (크림) |
| 텍스트 | `#1A1A1A` |
| 강조 (Primary) | `#4F46E5` (Indigo) |
| 정답 | `#059669` (Emerald) |
| 오답 | `#DC2626` (Red) |
| 보더 | `#E8E4DC` |
| 서브텍스트 | `#6B6B6B` |

- 폰트: System-ui, 세미볼드 기준
- 상세 컴포넌트 스펙: `DESIGN.md` 참조

---

## LocalStorage 키

| 키 | 내용 |
|:---|:---|
| `lang-app-history-v1` | 세션 이력 (history.ts에서 관리) |
| `lang-app-vocab-v1` | 단어장 데이터 (vocab.ts에서 관리) |

> SSR 안전 규칙: localStorage / speechSynthesis 접근 전 반드시 `typeof window === "undefined"` 체크.

---

## 주요 타입 (lib/types.ts)

```typescript
type LangCode = "en" | "jp" | "zh" | "es";

type Slot = {
  ko: string;
  target: string;
  alternatives?: string[];
  type?: "vocab" | "grammar";  // vocab: 단어 테스트, grammar: 어순 테스트
};
```

`type` 필드는 어휘 정확도 vs 어순 정확도 분리에 핵심. API prompt 변경 시 주의.

---

## 현재 구현 상태

| 기능 | 상태 |
|:---|:---|
| Core 학습 루프 (start → intro → learn → done) | ✅ |
| localStorage 이력 저장 + 세션 통계 | ✅ |
| Before/After 슬롯 배지 + 극복 하이라이트 | ✅ |
| 단어장 + SRS 복습 퀴즈 | ✅ |
| 통계 대시보드 (weekly chart, 정확도 링) | ✅ |
| 약점 슬롯 Top 5 (`calcWeakSlots`) | ✅ |
| 어순 vs 어휘 정확도 분리 (slot.type) | ✅ |
| TTS 발음 듣기 (Web Speech API) | ✅ |
| API AbortController 30초 타임아웃 | ✅ |
| 설정 + 데이터 초기화 (/settings) | ✅ |
| **Vercel 배포** | ❌ 미완 |

---

## 주의사항

1. **새 페이지 추가 시** `/start/page.tsx`의 navigation 버튼도 함께 확인
2. **API prompt 수정 시** `slot.type` 필드가 유지되는지 검증 (vocab/grammar 분리 핵심)
3. **통계 함수**: `calcAllStats()`, `calcWeakSlots()` — `lib/history.ts`에 정의
4. **TTS**: `learn/page.tsx`의 `speakAnswer()` 함수, `TTS_LANG` 맵 참조

---

## 주요 명령어

```bash
npm run dev          # 개발 서버 (localhost:3000)
npm run build        # 프로덕션 빌드
npx tsc --noEmit     # 타입 체크 (빈 출력 = 에러 없음)
npm run lint         # ESLint
```

> Windows 환경에서 bash cwd 이슈 있음.
> bash에서 이 프로젝트 명령 실행 시: `cmd /c "cd /d D:\vibe-project\language-app && <명령>"`

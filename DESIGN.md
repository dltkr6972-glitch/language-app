# DESIGN.md — 외국어 학습 AI 앱

> 디자인 방향: 듀오링고 스타일 (밝고 귀엽게)
> Claude Code가 UI 작업 시 이 파일을 먼저 읽고 적용합니다.

---

## 1. 비주얼 테마 & 분위기

**"매일 5분이 기다려지는 학습 경험"**

듀오링고의 밝고 귀여운 감성을 베이스로, 언어별 색상 포인트와 레벨 달성 성취감을 시각적으로 강조합니다.

- **배경**: 밝은 흰/크림 (`#FFFFFF` / `#FAFAF8`)
- **메인 그린**: `#58CC02` — 듀오링고 시그니처 그린 (정답, 완료, CTA)
- **타이포**: Nunito (둥글고 친근한 느낌) + 한국어 Noto Sans KR
- **전체 인상**: "귀엽고 쉬워 보인다. 나도 할 수 있겠다."

---

## 2. 색상 팔레트

### 브랜드
- **메인 그린** (`#58CC02`): CTA 버튼, 정답, 완료 상태
- **그린 다크** (`#46A302`): 버튼 호버/프레스
- **그린 라이트** (`#D7FFB8`): 정답 배경, 성공 피드백

### 언어별 포인트 색상
| 언어 | 색상 | 코드 |
|:---|:---|:---|
| 영어 | 블루 | `#1CB0F6` |
| 일본어 | 레드 | `#FF4B4B` |
| 중국어 | 오렌지 | `#FF9600` |
| 스페인어 | 퍼플 | `#CE82FF` |

### 텍스트
- **Primary** (`#3C3C3C`): 주요 텍스트
- **Secondary** (`#777777`): 부제목, 설명
- **Disabled** (`#AFAFAF`): 비활성

### 배경
- **Page** (`#FFFFFF`): 페이지 전체
- **Surface** (`#FAFAF8`): 카드 배경, 섹션
- **Elevated** (`#F0F0F0`): 입력 배경, 비활성 버튼

### 피드백
- **정답** (`#58CC02`) / 배경 (`#D7FFB8`)
- **오답** (`#FF4B4B`) / 배경 (`#FFD9D9`)
- **힌트** (`#FF9600`) / 배경 (`#FFF0CC`)

### 그림자
- **Card**: `0px 4px 0px rgba(0,0,0,0.12)`
- **Button**: `0px 4px 0px #46A302` (그린 버튼), `0px 4px 0px rgba(0,0,0,0.15)` (기타)
- **Hover**: shadow 제거 + translateY(4px) — 눌리는 효과

---

## 3. 타이포그래피

### 폰트
- **영문/숫자**: `Nunito`, weights 400/700/800
- **한국어 UI**: `Noto Sans KR`, weights 400/700
- **외국어 학습 텍스트**: 언어별 시스템 폰트 사용

### 계층 구조

| 역할 | 크기 | Weight | 색상 |
|:---|:---|:---|:---|
| 히어로 제목 | 32px | 800 | `#3C3C3C` |
| 섹션 제목 | 24px | 700 | `#3C3C3C` |
| 카드 제목 | 18px | 700 | `#3C3C3C` |
| 본문 | 16px | 400 | `#3C3C3C` |
| 학습 문장 (크게) | 22px | 700 | `#3C3C3C` |
| 캡션/레이블 | 14px | 400 | `#777777` |
| 버튼 | 16px | 700 | - |

---

## 4. 컴포넌트 스타일

### 버튼

**Primary (메인 CTA — 정답 확인, 계속하기)**
- Background: `#58CC02`
- Text: `#FFFFFF`, 16px Nunito weight 700
- Padding: `16px 24px`
- Radius: `16px`
- Shadow: `0px 4px 0px #46A302`
- 클릭: `translateY(4px)` + shadow 제거 (눌리는 효과)

**Secondary (보조)**
- Background: `#FFFFFF`
- Border: `2px solid #E5E5E5`
- Text: `#3C3C3C`, 16px weight 700
- Radius: `16px`
- Shadow: `0px 4px 0px rgba(0,0,0,0.12)`

**Disabled**
- Background: `#E5E5E5`
- Text: `#AFAFAF`
- Shadow 없음

### 글자 선택 카드 (보기 선택)
- Background: `#FFFFFF`
- Border: `2px solid #E5E5E5`
- Radius: `12px`
- Padding: `16px`
- Shadow: `0px 2px 0px rgba(0,0,0,0.10)`
- **선택됨**: Border `2px solid #1CB0F6`, Background `#F0F8FF`
- **정답**: Border `2px solid #58CC02`, Background `#D7FFB8`
- **오답**: Border `2px solid #FF4B4B`, Background `#FFD9D9`
- 호버: Border `2px solid #AFAFAF`

### 진행 바 (Progress Bar)
- Track: `#E5E5E5`, radius `8px`
- Fill: `#58CC02`, radius `8px`
- Height: `16px`
- 애니메이션: fill 증가 시 0.3s ease

### 언어 선택 카드
- Background: 언어별 포인트 색상 (연하게 10% opacity)
- Border: `2px solid` 언어별 포인트 색상
- Radius: `16px`
- Padding: `20px`
- 국기 이모지 + 언어명 + 레벨 표시

### 피드백 패널 (정답/오답 후 하단 등장)
- **정답**: Background `#D7FFB8`, 상단 border `4px solid #58CC02`
- **오답**: Background `#FFD9D9`, 상단 border `4px solid #FF4B4B`
- Padding: `20px 24px`
- 아이콘 + 피드백 메시지 + 정답 해설

### 인풋 (타이핑 모드)
- Background: `#F7F7F7`
- Border: `2px solid #E5E5E5`
- Focus Border: `2px solid #1CB0F6`
- Radius: `12px`
- Padding: `14px 16px`
- Font: 18px Nunito weight 400

### 레벨 배지
- Radius: `8px`
- Padding: `4px 10px`
- Font: 13px weight 700
- 레벨별 색상: `#58CC02`(1) / `#1CB0F6`(2) / `#FF9600`(3) / `#CE82FF`(4) / `#FF4B4B`(5)

---

## 5. 레이아웃 원칙

### 간격 시스템
- Base: 8px
- Scale: 4, 8, 12, 16, 20, 24, 32, 40, 48px

### 컨테이너
- 최대 너비: 480px (모바일 퍼스트 — 듀오링고와 동일)
- 좌우 패딩: 16px (모바일) / 24px (데스크탑)

### 대화 화면 레이아웃
```
[진행 바]
[AI 캐릭터 + 말풍선]
[학습 문장]
[입력 영역 — 보기 카드 or 타이핑 or 오디오 버튼]
[확인 버튼]
[피드백 패널 — 정답/오답 후 슬라이드업]
```

---

## 6. Do's & Don'ts

### Do
- 버튼에 `0px 4px 0px` 섀도 + 클릭 시 눌리는 효과 필수
- 정답/오답 피드백은 즉각적이고 명확하게 (색상 + 아이콘 + 메시지)
- 언어 선택 시 포인트 색상으로 시각적 구분
- 글자 선택 카드는 터치 영역 충분히 (최소 48px height)
- 모바일 퍼스트 설계 (최대 너비 480px 기준)

### Don't
- 어둡거나 무거운 색상 사용 금지
- 버튼에 섀도 없는 플랫 디자인 금지
- 한 화면에 너무 많은 정보 배치 금지 (1화면 = 1액션)
- 작은 터치 타겟 금지 (버튼 최소 48px height)
- 딱딱한 직각 모서리 금지 (최소 radius 8px)

import { NextRequest, NextResponse } from "next/server";
import Anthropic from "@anthropic-ai/sdk";
import type { Phrase } from "@/app/lib/types";

export const runtime = "nodejs";

const LANG_NAME = {
  en: { name: "영어", native: "English", word_order: "SVO (주어 → 동사 → 목적어)" },
  jp: { name: "일본어", native: "日本語", word_order: "SOV (주어 → 목적어 → 동사) — 한국어와 동일" },
  zh: { name: "중국어 (간체)", native: "中文", word_order: "SVO (주어 → 동사 → 목적어)" },
  es: { name: "스페인어", native: "Español", word_order: "SVO (주어 → 동사 → 목적어)" },
} as const;

const LEVEL_NAME = ["", "입문", "초급", "중급", "상급", "마스터"];

const LEVEL_GUIDE: Record<number, string> = {
  1: "단어·짧은 구 수준. 완성 문장 불필요. 슬롯 2개. (예: 'Hello' / 'One coffee' / 'Thank you')",
  2: "짧은 완성 문장(2~3어절). 현재형, 기본 어휘. (예: 'I want coffee' / 'Please give me')",
  3: "3~4어절 복합 문장. 과거·미래형, 조건절. (예: 'I would like to book a room' / 'Could you show me')",
  4: "4~5어절 이상. 비즈니스 격식체·고급 어휘. 슬롯 4개 가능. (예: 'Could you arrange a meeting for Thursday?')",
  5: "원어민 수준. 관용구·뉘앙스·복잡한 구조 필수. 슬롯 4개. (예: 'I'd like to follow up on our previous discussion')",
};

const SITUATION_NAME: Record<string, string> = {
  intro: "자기소개 (이름·취미·소개)",
  cafe: "카페·식당 (주문·계산)",
  airport: "공항·교통 (체크인·길찾기)",
  travel: "여행·관광 (관광지·예약)",
  business: "비즈니스 (회의·이메일)",
  daily: "일상 대화 (날씨·취미)",
};

function buildPrompt(lang: keyof typeof LANG_NAME, level: number, situation: string, count: number, vocab: string[]) {
  const langInfo = LANG_NAME[lang];
  const levelName = LEVEL_NAME[level] ?? "초급";
  const situationName = SITUATION_NAME[situation] ?? situation;
  const vocabHint = vocab.length
    ? `\n\n사용자가 이미 단어장에 모은 한국어 단어 (이 중 1~2개를 가능하면 자연스럽게 포함시켜 복습하게 해줘):\n${vocab.slice(0, 10).map((v) => `- ${v}`).join("\n")}`
    : "";

  const levelGuide = LEVEL_GUIDE[level] ?? LEVEL_GUIDE[2];

  return `너는 한국인을 위한 외국어 학습 콘텐츠 생성기다.
"한국어 어순 슬롯 매핑" 학습법으로 ${langInfo.name} 학습 문장을 만든다.

[학습 조건]
- 학습 언어: ${langInfo.name} (${langInfo.native})
- 어순: ${langInfo.word_order}
- 레벨: Lv.${level} ${levelName} → ${levelGuide}
- 상황: ${situationName}
- 만들 문장 수: ${count}개

★ 레벨 준수 필수: 위 레벨 설명에 맞는 어휘 난이도와 문장 길이를 반드시 지킬 것.
  - Lv.1이면 단어 수준, Lv.5면 관용구·복잡한 구문 사용
  - 레벨이 다른 문장이 섞이면 오류

[슬롯 매핑 규칙]
한국어 원문 → ${langInfo.name} 어순으로 재배치 → 각 위치에 ${langInfo.native} 단어 1:1 매핑
target/fullAnswer는 반드시 순수 ${langInfo.native}만 (한국어·한글 혼용 절대 금지)

[올바른 예시 — 영어(en), 카페]
  koreanFull: "저는 아메리카노 한 잔 주문할게요"
  slots[0]: { ko: "저는",            target: "I",            alternatives: ["i"] }
  slots[1]: { ko: "주문할게요",      target: "will order",   alternatives: ["want", "would like"] }
  slots[2]: { ko: "아메리카노 한 잔을", target: "an Americano", alternatives: ["one americano", "1 americano"] }
  fullAnswer: "I will order an Americano."

[올바른 예시 — 일본어(jp), 카페]
  koreanFull: "저는 밥을 먹습니다"
  slots[0]: { ko: "저는",   target: "私は",      alternatives: ["僕は", "俺は"] }
  slots[1]: { ko: "밥을",   target: "ご飯を",    alternatives: ["ごはんを"] }
  slots[2]: { ko: "먹습니다", target: "食べます",  alternatives: ["食べる"] }
  fullAnswer: "私は ご飯を 食べます。"

[출력 형식 — JSON만, 마크다운/설명 절대 금지]
{
  "phrases": [
    {
      "id": "고유ID",
      "prompt": "한 줄 학습 목표 (한국어, 예: 카페에서 음료를 주문해보세요)",
      "context": "상황 컨텍스트 한 줄 (한국어, 예: 직원: \\"주문하시겠어요?\\")",
      "koreanFull": "자연스러운 한국어 원문",
      "slots": [
        { "ko": "한국어(${langInfo.name} 어순으로 재배치된 구)", "target": "순수 ${langInfo.native} 단어/구", "alternatives": ["변형1", "변형2"], "type": "vocab 또는 grammar", "distractors": ["오답1", "오답2", "오답3"], "note": "한국어와 형태 차이가 있을 때만 — 없으면 이 필드 생략" }
      ],
      "fullAnswer": "순수 ${langInfo.native} 완성 문장"
    }
  ]
}${vocabHint}

슬롯 type 분류 기준:
- "vocab": 해당 언어의 특정 단어/표현을 아는지 테스트하는 슬롯 (예: 동사, 명사, 형용사 선택)
- "grammar": 어순·문법 구조를 테스트하는 슬롯 (예: 조동사 위치, 어미 변화, 격조사)
모든 slot에 반드시 "type" 필드를 포함하라.

"distractors" 생성 기준:
- 정답(target)과 같은 품사의 그럴듯한 오답 3개
- 반드시 순수 ${langInfo.native}로만 (한국어·한글 혼용 절대 금지)
- target과 달라야 함
모든 slot에 반드시 "distractors" 필드를 포함하라.

"note" 생성 기준 (한국어 설명, 1문장 이내):
- 한국어 표현과 ${langInfo.native} 표현의 형태 차이가 있을 때만 작성
- 예: 한국어 '-겠-'이 영어 'will'로 나오는 경우 → "한국어 '-겠-'은 영어에서 조동사 will로 표현돼요"
- 예: 한국어에 없는 관사(a/an/the)가 필요한 경우 → "영어 명사 앞에는 관사(a/an)가 필요해요"
- 예: 일본어 격조사(は/を/が 등)가 추가되는 경우 → "일본어는 명사 뒤에 격조사(を)를 붙여요"
- 형태 차이가 없거나 설명이 불필요한 슬롯은 note 필드 자체를 생략할 것 (빈 문자열 금지)

JSON만 출력하라.`;
}

export async function POST(req: NextRequest) {
  try {
    const apiKey = process.env.ANTHROPIC_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        { error: "ANTHROPIC_API_KEY가 설정되지 않았습니다. .env.local 파일을 확인해주세요." },
        { status: 500 }
      );
    }

    const body = await req.json();
    const lang = body.lang as keyof typeof LANG_NAME;
    const level = Number(body.level ?? 1);
    const situation = String(body.situation ?? "cafe");
    const count = Math.min(Math.max(Number(body.count ?? 3), 1), 8);
    const vocab: string[] = Array.isArray(body.vocab) ? body.vocab : [];

    if (!LANG_NAME[lang]) {
      return NextResponse.json({ error: "지원하지 않는 언어입니다." }, { status: 400 });
    }

    const client = new Anthropic({ apiKey });
    const prompt = buildPrompt(lang, level, situation, count, vocab);

    const msg = await client.messages.create({
      model: "claude-haiku-4-5-20251001",
      max_tokens: 2000,
      messages: [{ role: "user", content: prompt }],
    });

    const textBlock = msg.content.find((b) => b.type === "text");
    if (!textBlock || textBlock.type !== "text") {
      return NextResponse.json({ error: "AI 응답이 비었습니다." }, { status: 502 });
    }

    const raw = textBlock.text.trim();
    // 마크다운 코드펜스 제거 (```json ... ```)
    const cleaned = raw.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/i, "");

    let parsed: { phrases: Omit<Phrase, "lang" | "level" | "situation">[] };
    try {
      parsed = JSON.parse(cleaned);
    } catch {
      return NextResponse.json(
        { error: "AI 응답 파싱 실패", raw: raw.slice(0, 300) },
        { status: 502 }
      );
    }

    const phrases: Phrase[] = (parsed.phrases ?? []).map((p, i) => ({
      ...p,
      id: p.id || `${lang}-${level}-${situation}-${Date.now()}-${i}`,
      lang,
      level,
      situation,
    }));

    return NextResponse.json({ phrases });
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}

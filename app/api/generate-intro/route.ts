import { NextRequest, NextResponse } from "next/server";
import Anthropic from "@anthropic-ai/sdk";

export const runtime = "nodejs";

const LANG_INFO = {
  en: { name: "영어", native: "English", word_order: "SVO (주어→동사→목적어)", note: "동사가 가운데로 오는 구조" },
  jp: { name: "일본어", native: "日本語", word_order: "SOV (주어→목적어→동사)", note: "한국어와 어순이 같아 단어만 바꾸면 됨" },
  zh: { name: "중국어", native: "中文", word_order: "SVO (주어→동사→목적어)", note: "동사가 목적어 앞으로 이동하는 구조" },
  es: { name: "스페인어", native: "Español", word_order: "SVO (주어→동사→목적어)", note: "동사가 가운데로 오는 구조" },
} as const;

const LEVEL_NAME = ["", "입문", "초급", "중급", "상급", "마스터"];

const LEVEL_GUIDE: Record<number, string> = {
  1: "기초 단어/구 수준 — 문장보다 단어·인사말 중심 (Hello, Thank you, One coffee please)",
  2: "짧은 완성 문장 — 현재형 위주, 자기소개·주문 표현 (I want / I am / Please give me)",
  3: "과거·미래형 포함 복합 문장 — 길찾기·예약 표현 (I would like to / Could you / I went to)",
  4: "비즈니스 격식체 — 복잡한 문법·고급 어휘 (I'd like to arrange / We would appreciate / Regarding)",
  5: "원어민 수준 — 관용구·뉘앙스·고급 어휘 필수 (Let's get down to business / As per your request)",
};

const SITUATION_NAME: Record<string, string> = {
  intro: "자기소개",
  cafe: "카페·식당",
  airport: "공항·교통",
  travel: "여행·관광",
  business: "비즈니스",
  daily: "일상 대화",
};

export async function POST(req: NextRequest) {
  try {
    const apiKey = process.env.ANTHROPIC_API_KEY;
    if (!apiKey) {
      return NextResponse.json({ error: "ANTHROPIC_API_KEY 미설정" }, { status: 500 });
    }

    const body = await req.json();
    const lang = body.lang as keyof typeof LANG_INFO;
    const level = Number(body.level ?? 1);
    const situation = String(body.situation ?? "cafe");

    if (!LANG_INFO[lang]) {
      return NextResponse.json({ error: "지원하지 않는 언어" }, { status: 400 });
    }

    const langInfo = LANG_INFO[lang];
    const levelName = LEVEL_NAME[level] ?? "초급";
    const situationName = SITUATION_NAME[situation] ?? situation;

    const levelGuide = LEVEL_GUIDE[level] ?? LEVEL_GUIDE[2];

    const prompt = `너는 한국인 외국어 학습자에게 학습 시작 전 30초 문법 브리핑을 해주는 도우미다.

[조건]
- 학습 언어: ${langInfo.name} (${langInfo.native})
- 어순 규칙: ${langInfo.word_order} — ${langInfo.note}
- 레벨: Lv.${level} ${levelName} → ${levelGuide}
- 오늘 상황: ${situationName}

[핵심 규칙]
- 이 레벨 수준에 맞는 어휘와 문법 구조를 사용할 것
- 핵심 문법 포인트 1개만
- 오늘 상황(${situationName})에서 실제 쓰는 문장으로 예시
- 슬롯은 2~3개

[슬롯 형식 설명]
example_ko_slots: 한국어 원문을 ${langInfo.name} 어순으로 재배치한 한국어 단어/구 배열
example_target_slots: 각 한국어 슬롯에 1:1 대응하는 실제 ${langInfo.native} 단어/구 배열 (순수 ${langInfo.native}만, 한국어 절대 혼용 금지)

[올바른 예시 — 영어(en), 카페, Lv.2]
example_ko_slots: ["저는", "주문할게요", "아메리카노 한 잔"]
example_target_slots: ["I", "will order", "an Americano"]

[올바른 예시 — 일본어(jp), 카페, Lv.2]
example_ko_slots: ["저는", "아메리카노를", "주문할게요"]
example_target_slots: ["私は", "アメリカーノを", "注文します"]

[출력 — JSON만, 마크다운 코드펜스 절대 금지]
{
  "grammar_point": "핵심 포인트 제목 (15자 이내, 한국어로)",
  "explanation": "이 문법이 왜 중요한지 한 줄 (40자 이내, 한국어로)",
  "example_ko_slots": ["한국어구1", "한국어구2", "한국어구3"],
  "example_target_slots": ["<순수 외국어 단어/구>", "<순수 외국어 단어/구>", "<순수 외국어 단어/구>"],
  "tip": "오늘 핵심 한 줄 (30자 이내, 한국어로)"
}`;

    const client = new Anthropic({ apiKey });
    const msg = await client.messages.create({
      model: "claude-haiku-4-5-20251001",
      max_tokens: 512,
      messages: [{ role: "user", content: prompt }],
    });

    const textBlock = msg.content.find((b) => b.type === "text");
    if (!textBlock || textBlock.type !== "text") {
      return NextResponse.json({ error: "AI 응답 없음" }, { status: 502 });
    }

    const raw = textBlock.text.trim();
    const cleaned = raw.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/i, "");

    let parsed: {
      grammar_point: string;
      explanation: string;
      example_ko_slots: string[];
      example_target_slots: string[];
      tip: string;
    };
    try {
      parsed = JSON.parse(cleaned);
    } catch {
      return NextResponse.json({ error: "파싱 실패", raw: raw.slice(0, 200) }, { status: 502 });
    }

    return NextResponse.json(parsed);
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : String(e) }, { status: 500 });
  }
}

import type { Phrase } from "./types";

/**
 * MVP 하드코딩 데이터.
 * 추후 Claude API로 동적 생성 예정.
 *
 * 슬롯은 외국어 어순으로 한국어를 재배치한다.
 * 예: 영어(SVO) → "나는 / 주문할게요 / 아메리카노 한 잔을"
 *     일본어(SOV) → "나는 / 아메리카노 한 잔을 / 주문할게요" (한국어와 동일)
 */
export const PHRASES: Phrase[] = [
  // 영어 × 레벨2 × 카페·식당
  {
    id: "en-2-cafe-1",
    lang: "en",
    level: 2,
    situation: "cafe",
    prompt: "카페에서 음료를 주문해보세요",
    context: "직원이 \"주문하시겠어요?\" 하고 물어봅니다.",
    koreanFull: "저는 아메리카노 한 잔 주문할게요.",
    slots: [
      { ko: "저는",          target: "I",            alternatives: ["i", "I'll", "i'll"] },
      { ko: "주문할게요",     target: "will order",   alternatives: ["'ll order", "want to order", "would like to order"] },
      { ko: "아메리카노 한 잔을", target: "an Americano", alternatives: ["one americano", "an americano", "a Americano"] },
    ],
    fullAnswer: "I will order an Americano.",
  },
  {
    id: "en-2-cafe-2",
    lang: "en",
    level: 2,
    situation: "cafe",
    prompt: "사이즈를 말해보세요",
    context: "직원: \"What size would you like?\"",
    koreanFull: "큰 사이즈로 부탁드립니다.",
    slots: [
      { ko: "큰 사이즈로",    target: "Large",        alternatives: ["large", "the large", "a large", "Large size"] },
      { ko: "부탁드립니다",   target: "please",       alternatives: ["please.", ", please"] },
    ],
    fullAnswer: "Large, please.",
  },
  {
    id: "en-2-cafe-3",
    lang: "en",
    level: 2,
    situation: "cafe",
    prompt: "결제 수단을 말해보세요",
    context: "직원: \"How would you like to pay?\"",
    koreanFull: "카드로 결제할게요.",
    slots: [
      { ko: "저는",       target: "I",         alternatives: ["i", "I'll", "i'll"] },
      { ko: "결제할게요",  target: "will pay",  alternatives: ["'ll pay", "want to pay", "pay"] },
      { ko: "카드로",      target: "by card",   alternatives: ["with a card", "with card", "by credit card"] },
    ],
    fullAnswer: "I will pay by card.",
  },

  // 일본어 × 레벨2 × 카페·식당
  {
    id: "jp-2-cafe-1",
    lang: "jp",
    level: 2,
    situation: "cafe",
    prompt: "카페에서 음료를 주문해보세요",
    context: "店員: 「ご注文はお決まりですか?」",
    koreanFull: "저는 밥을 먹습니다. (어순 연습)",
    slots: [
      { ko: "저는",   target: "私は",     alternatives: ["わたしは"] },
      { ko: "밥을",   target: "ご飯を",   alternatives: ["ごはんを"] },
      { ko: "먹습니다", target: "食べます", alternatives: ["たべます"] },
    ],
    fullAnswer: "私は ご飯を 食べます。",
  },
];

/** 언어×레벨×상황 조합으로 학습 문장 필터 */
export function getPhrases(lang: string, level: number, situation: string): Phrase[] {
  return PHRASES.filter(
    (p) => p.lang === lang && p.level === level && p.situation === situation
  );
}

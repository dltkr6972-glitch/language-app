export type LangCode = "en" | "jp" | "zh" | "es";

export type Slot = {
  /** 한국어 단어/구절 (외국어 어순 위치에 배치됨) */
  ko: string;
  /** 정답 외국어 */
  target: string;
  /** 허용 답 (대소문자·표기 차이 흡수) */
  alternatives?: string[];
  /** 슬롯 유형: vocab = 어휘, grammar = 어순·문법 */
  type?: "vocab" | "grammar";
  /** 선택 모드용 오답 보기 3개 (API 제공) */
  distractors?: string[];
  /** 한국어와 외국어 형태 차이 설명 (예: "-겠-은 영어에서 will로 표현돼요") */
  note?: string;
};

export type Phrase = {
  id: string;
  lang: LangCode;
  level: number;
  situation: string;
  /** AI 안내 (학습 목표 한 줄) */
  prompt: string;
  /** 상황 컨텍스트 (말풍선) */
  context: string;
  /** 어순 슬롯 (외국어 어순으로 한국어 분해) */
  slots: Slot[];
  /** 정답 전체 문장 */
  fullAnswer: string;
  /** 한국어 원문 (자연스러운 한국어 어순) */
  koreanFull: string;
};

export type VocabEntry = {
  ko: string;
  target: string;
  lang: LangCode;
  addedAt: number;
  reviewCount: number;
};

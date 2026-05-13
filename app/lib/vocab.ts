import type { LangCode, VocabEntry } from "./types";

const KEY = "lang-app-vocab-v1";

export function loadVocab(): VocabEntry[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as VocabEntry[]) : [];
  } catch {
    return [];
  }
}

export function saveVocab(items: VocabEntry[]) {
  if (typeof window === "undefined") return;
  localStorage.setItem(KEY, JSON.stringify(items));
}

/** 한국어로 입력한 단어를 단어장에 추가 (중복 시 reviewCount 증가) */
export function addToVocab(ko: string, target: string, lang: LangCode) {
  const items = loadVocab();
  const i = items.findIndex(
    (v) => v.lang === lang && v.ko === ko && v.target === target
  );
  if (i >= 0) {
    items[i] = { ...items[i], reviewCount: items[i].reviewCount + 1 };
  } else {
    items.unshift({ ko, target, lang, addedAt: Date.now(), reviewCount: 1 });
  }
  saveVocab(items);
}

/** 단어장에서 항목 제거 (외웠어요) */
export function removeFromVocab(ko: string, target: string, lang: LangCode) {
  const items = loadVocab().filter(
    (v) => !(v.lang === lang && v.ko === ko && v.target === target)
  );
  saveVocab(items);
}

/** 시험 모드용 — 무작위 N개 추출 (reviewCount 높은 것 우선) */
export function pickQuizSet(items: VocabEntry[], n: number): VocabEntry[] {
  const sorted = [...items].sort((a, b) => b.reviewCount - a.reviewCount);
  const top = sorted.slice(0, Math.min(items.length, n * 2));
  // 셔플
  for (let i = top.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [top[i], top[j]] = [top[j], top[i]];
  }
  return top.slice(0, n);
}

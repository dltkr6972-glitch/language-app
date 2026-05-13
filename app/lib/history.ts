import type { LangCode } from "./types";

export type SlotResult = {
  ko: string;
  target: string;
  result: "correct" | "wrong" | "vocab";
  type?: "vocab" | "grammar";
};

export type WeakSlot = {
  ko: string;
  target: string;
  lang: LangCode;
  errorCount: number;
  totalCount: number;
  errorRate: number;
};

export type PhraseResult = {
  phraseId: string;
  koreanFull: string;
  fullAnswer: string;
  slots: SlotResult[];
};

export type SessionRecord = {
  id: string;
  lang: LangCode;
  level: number;
  situation: string;
  completedAt: number;
  phrases: PhraseResult[];
};

const KEY = "lang-app-history-v1";
const MAX_SESSIONS = 100;

export function loadHistory(): SessionRecord[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as SessionRecord[]) : [];
  } catch {
    return [];
  }
}

export function saveSession(session: SessionRecord) {
  if (typeof window === "undefined") return;
  const history = loadHistory();
  history.unshift(session);
  localStorage.setItem(KEY, JSON.stringify(history.slice(0, MAX_SESSIONS)));
}

export function getLatestSession(): SessionRecord | null {
  return loadHistory()[0] ?? null;
}

const toLocalDay = (ts: number): string => {
  const d = new Date(ts);
  return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
};

const prevDay = (day: string): string => {
  const [y, m, d] = day.split("-").map(Number);
  const date = new Date(y, m, d);
  date.setDate(date.getDate() - 1);
  return `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;
};

export function calcStreak(history: SessionRecord[]): number {
  if (history.length === 0) return 0;

  const uniqueDays = [...new Set(history.map((s) => toLocalDay(s.completedAt)))]
    .sort()
    .reverse();

  const today = toLocalDay(Date.now());
  const yesterday = prevDay(today);

  if (uniqueDays[0] !== today && uniqueDays[0] !== yesterday) return 0;

  let streak = 1;
  for (let i = 1; i < uniqueDays.length; i++) {
    if (uniqueDays[i] === prevDay(uniqueDays[i - 1])) {
      streak++;
    } else {
      break;
    }
  }

  return streak;
}

export function getLastSlotResult(
  ko: string,
  lang: LangCode,
  excludeAtOrAfter?: number
): { result: "correct" | "wrong" | "vocab"; completedAt: number } | null {
  const history = loadHistory();
  for (const session of history) {
    if (session.lang !== lang) continue;
    if (excludeAtOrAfter !== undefined && session.completedAt >= excludeAtOrAfter) continue;
    for (const phrase of session.phrases) {
      for (const slot of phrase.slots) {
        if (slot.ko === ko) {
          return { result: slot.result, completedAt: session.completedAt };
        }
      }
    }
  }
  return null;
}

export function calcTodayStats(history: SessionRecord[]): {
  sessionsToday: number;
  phrasesToday: number;
} {
  const today = toLocalDay(Date.now());
  const todaySessions = history.filter((s) => toLocalDay(s.completedAt) === today);
  return {
    sessionsToday: todaySessions.length,
    phrasesToday: todaySessions.reduce((sum, s) => sum + s.phrases.length, 0),
  };
}

export type LangStats = {
  sessions: number;
  phrases: number;
  totalSlots: number;
  correctSlots: number;
  mastered: number;
  needsReview: number;
  vocabTotal: number;
  vocabCorrect: number;
  grammarTotal: number;
  grammarCorrect: number;
};

export type AllStats = {
  totalSessions: number;
  totalPhrases: number;
  totalSlots: number;
  correctSlots: number;
  overallAccuracy: number;
  mastered: number;
  needsReview: number;
  vocabTotal: number;
  vocabCorrect: number;
  grammarTotal: number;
  grammarCorrect: number;
  byLang: Partial<Record<LangCode, LangStats>>;
};

export type DayActivity = {
  dateKey: string;
  label: string;
  phrases: number;
  sessions: number;
};

export function calcWeeklyActivity(): DayActivity[] {
  const history = loadHistory();
  const today = new Date();
  const DAY_NAMES = ["일", "월", "화", "수", "목", "금", "토"];
  const days: DayActivity[] = [];

  for (let i = 6; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    const dateKey = `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
    const label = i === 0 ? "오늘" : i === 1 ? "어제" : DAY_NAMES[d.getDay()];
    const daySessions = history.filter((s) => {
      const sd = new Date(s.completedAt);
      return `${sd.getFullYear()}-${sd.getMonth()}-${sd.getDate()}` === dateKey;
    });
    days.push({
      dateKey,
      label,
      phrases: daySessions.reduce((sum, s) => sum + s.phrases.length, 0),
      sessions: daySessions.length,
    });
  }

  return days;
}

export function calcAllStats(): AllStats {
  const history = loadHistory();
  let totalPhrases = 0;
  let totalSlots = 0;
  let correctSlots = 0;
  let vocabTotal = 0;
  let vocabCorrect = 0;
  let grammarTotal = 0;
  let grammarCorrect = 0;
  const byLang: Partial<Record<LangCode, LangStats>> = {};
  const seenSlots = new Map<string, "correct" | "wrong" | "vocab">();

  for (const session of history) {
    const lang = session.lang;
    if (!byLang[lang]) {
      byLang[lang] = { sessions: 0, phrases: 0, totalSlots: 0, correctSlots: 0, mastered: 0, needsReview: 0, vocabTotal: 0, vocabCorrect: 0, grammarTotal: 0, grammarCorrect: 0 };
    }
    const ls = byLang[lang]!;
    ls.sessions++;
    ls.phrases += session.phrases.length;
    totalPhrases += session.phrases.length;

    for (const phrase of session.phrases) {
      for (const slot of phrase.slots) {
        totalSlots++;
        ls.totalSlots++;
        if (slot.result === "correct") { correctSlots++; ls.correctSlots++; }
        const key = `${lang}::${slot.ko}`;
        if (!seenSlots.has(key)) seenSlots.set(key, slot.result);
        if (slot.type === "vocab") {
          vocabTotal++; ls.vocabTotal++;
          if (slot.result === "correct") { vocabCorrect++; ls.vocabCorrect++; }
        } else if (slot.type === "grammar") {
          grammarTotal++; ls.grammarTotal++;
          if (slot.result === "correct") { grammarCorrect++; ls.grammarCorrect++; }
        }
      }
    }
  }

  let mastered = 0;
  let needsReview = 0;
  const langMastered: Partial<Record<LangCode, number>> = {};
  const langNeedsReview: Partial<Record<LangCode, number>> = {};
  for (const [key, result] of seenSlots) {
    const lang = key.split("::")[0] as LangCode;
    if (result === "correct") { mastered++; langMastered[lang] = (langMastered[lang] ?? 0) + 1; }
    else { needsReview++; langNeedsReview[lang] = (langNeedsReview[lang] ?? 0) + 1; }
  }
  for (const lang of Object.keys(byLang) as LangCode[]) {
    byLang[lang]!.mastered = langMastered[lang] ?? 0;
    byLang[lang]!.needsReview = langNeedsReview[lang] ?? 0;
  }

  return {
    totalSessions: history.length,
    totalPhrases,
    totalSlots,
    correctSlots,
    overallAccuracy: totalSlots > 0 ? Math.round((correctSlots / totalSlots) * 100) : 0,
    mastered,
    needsReview,
    vocabTotal,
    vocabCorrect,
    grammarTotal,
    grammarCorrect,
    byLang,
  };
}

export function calcWeakSlots(topN = 5): WeakSlot[] {
  const history = loadHistory();
  const slotMap = new Map<string, { ko: string; target: string; lang: LangCode; errors: number; total: number }>();

  for (const session of history) {
    for (const phrase of session.phrases) {
      for (const slot of phrase.slots) {
        const key = `${session.lang}::${slot.ko}`;
        if (!slotMap.has(key)) {
          slotMap.set(key, { ko: slot.ko, target: slot.target, lang: session.lang, errors: 0, total: 0 });
        }
        const entry = slotMap.get(key)!;
        entry.total++;
        if (slot.result !== "correct") entry.errors++;
      }
    }
  }

  return [...slotMap.values()]
    .filter((e) => e.errors > 0)
    .map((e) => ({ ko: e.ko, target: e.target, lang: e.lang, errorCount: e.errors, totalCount: e.total, errorRate: e.errors / e.total }))
    .sort((a, b) => b.errorCount - a.errorCount || b.errorRate - a.errorRate)
    .slice(0, topN);
}

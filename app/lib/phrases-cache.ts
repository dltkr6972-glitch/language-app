import type { Phrase } from "./types";

const KEY_PREFIX = "lang-app-phrases-v1";

function key(lang: string, level: number, situation: string) {
  return `${KEY_PREFIX}::${lang}::${level}::${situation}`;
}

export function loadCachedPhrases(lang: string, level: number, situation: string): Phrase[] | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(key(lang, level, situation));
    if (!raw) return null;
    const arr = JSON.parse(raw) as Phrase[];
    return Array.isArray(arr) && arr.length > 0 ? arr : null;
  } catch {
    return null;
  }
}

export function saveCachedPhrases(lang: string, level: number, situation: string, phrases: Phrase[]) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(key(lang, level, situation), JSON.stringify(phrases));
  } catch {}
}

export function clearCachedPhrases(lang: string, level: number, situation: string) {
  if (typeof window === "undefined") return;
  localStorage.removeItem(key(lang, level, situation));
}

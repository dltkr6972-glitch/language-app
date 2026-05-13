import type { LangCode } from "./types";

const PREFS_KEY = "lang-app-prefs";

export type UserPrefs = {
  lang: LangCode;
  level: number;
  situation: string;
};

export function loadPrefs(): UserPrefs | null {
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    return raw ? (JSON.parse(raw) as UserPrefs) : null;
  } catch {
    return null;
  }
}

export function savePrefs(prefs: UserPrefs): void {
  localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
}

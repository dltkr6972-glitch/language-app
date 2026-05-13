import type { LangCode } from "./types";

export const LANG_META: Record<LangCode, { name: string; native: string; flag: string; color: string; bg: string }> = {
  en: { name: "영어",     native: "English", flag: "🇺🇸", color: "#2563EB", bg: "#EFF6FF" },
  jp: { name: "일본어",   native: "日本語",   flag: "🇯🇵", color: "#DC2626", bg: "#FFF5F5" },
  zh: { name: "중국어",   native: "中文",     flag: "🇨🇳", color: "#D97706", bg: "#FFFBEB" },
  es: { name: "스페인어", native: "Español",  flag: "🇪🇸", color: "#7C3AED", bg: "#F5F3FF" },
};

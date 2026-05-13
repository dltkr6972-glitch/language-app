"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "../lib/supabase";
import { migrateLocalToSupabase } from "../lib/supabaseSync";
import { loadPrefs, savePrefs } from "../lib/prefs";
import type { User } from "@supabase/supabase-js";

type LangCode = "en" | "jp" | "zh" | "es";

type Language = {
  code: LangCode;
  name: string;
  native: string;
  flag: string;
  color: string;
  bg: string;
};

const LANGUAGES: Language[] = [
  { code: "en", name: "영어",     native: "English",  flag: "🇺🇸", color: "#2563EB", bg: "#EFF6FF" },
  { code: "jp", name: "일본어",   native: "日本語",    flag: "🇯🇵", color: "#DC2626", bg: "#FFF5F5" },
  { code: "zh", name: "중국어",   native: "中文",      flag: "🇨🇳", color: "#D97706", bg: "#FFFBEB" },
  { code: "es", name: "스페인어", native: "Español",   flag: "🇪🇸", color: "#7C3AED", bg: "#F5F3FF" },
];

const LEVELS = [
  { id: 1, name: "입문",   desc: "인사·숫자·기본 단어",      color: "#4F46E5" },
  { id: 2, name: "초급",   desc: "자기소개·카페 주문",        color: "#2563EB" },
  { id: 3, name: "중급",   desc: "여행·공항·쇼핑",            color: "#D97706" },
  { id: 4, name: "상급",   desc: "비즈니스 미팅·협상",        color: "#7C3AED" },
  { id: 5, name: "마스터", desc: "자유 주제 심화 대화",       color: "#DC2626" },
];

const SITUATIONS = [
  { id: "intro",    emoji: "👋", name: "자기소개",     desc: "이름·취미·소개" },
  { id: "cafe",     emoji: "☕", name: "카페·식당",    desc: "주문·계산" },
  { id: "airport",  emoji: "✈️", name: "공항·교통",    desc: "체크인·길찾기" },
  { id: "travel",   emoji: "🗺️", name: "여행·관광",    desc: "관광지·예약" },
  { id: "business", emoji: "💼", name: "비즈니스",     desc: "회의·이메일" },
  { id: "daily",    emoji: "🏠", name: "일상 대화",    desc: "날씨·취미" },
];

export default function Home() {
  const router = useRouter();
  const [lang, setLang] = useState<LangCode | null>(null);
  const [level, setLevel] = useState<number | null>(null);
  const [situation, setSituation] = useState<string | null>(null);
  const [user, setUser] = useState<User | null>(null);

  useEffect(() => {
    const prefs = loadPrefs();
    if (prefs) {
      setLang(prefs.lang);
      setLevel(prefs.level);
      setSituation(prefs.situation);
    }

    const supabase = createClient();
    supabase.auth.getUser().then(({ data }) => {
      if (data.user) {
        setUser(data.user);
        migrateLocalToSupabase();
      }
    });
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
    });
    return () => subscription.unsubscribe();
  }, []);

  const handleKakaoLogin = async () => {
    const supabase = createClient();
    await supabase.auth.signInWithOAuth({
      provider: "kakao",
      options: {
        redirectTo: `${window.location.origin}/api/auth/callback`,
        scopes: "profile_nickname profile_image",
      },
    });
  };

  const handleLogout = async () => {
    const supabase = createClient();
    await supabase.auth.signOut();
    setUser(null);
  };

  const ready = lang && level !== null && situation;
  const selectedLang = LANGUAGES.find((l) => l.code === lang);

  const handleStart = () => {
    if (!ready) return;
    savePrefs({ lang: lang!, level: level!, situation: situation! });
    router.push(`/intro?lang=${lang}&level=${level}&situation=${situation}`);
  };

  const totalSteps = 3;
  const currentStep = (lang ? 1 : 0) + (level !== null ? 1 : 0) + (situation ? 1 : 0);
  const progress = (currentStep / totalSteps) * 100;

  return (
    <div className="min-h-screen flex flex-col" style={{ background: "#FAF8F4" }}>
      {/* 상단 진행 바 */}
      <div className="sticky top-0 z-10 border-b" style={{ background: "#FAF8F4", borderColor: "#E8E5DF" }}>
        <div className="max-w-[960px] mx-auto px-6 pt-5 pb-4">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xl" style={{ fontWeight: 800 }}>🦜</span>
            <div className="flex items-center gap-2">
              <button
                onClick={() => router.push("/stats")}
                className="text-xs px-2.5 py-1 rounded-full transition-colors"
                style={{ background: "#EEF2FF", color: "#4F46E5", fontWeight: 800 }}
              >
                📊 내 통계
              </button>
              <button
                onClick={() => router.push("/vocab")}
                className="text-xs px-2.5 py-1 rounded-full transition-colors"
                style={{ background: "#FFFBEB", color: "#92400E", fontWeight: 800 }}
              >
                📒 내 단어장
              </button>
              <button
                onClick={() => router.push("/settings")}
                className="text-xs px-2 py-1 rounded-full transition-colors"
                style={{ background: "#F5F3EF", color: "#6B6B6B", fontWeight: 800 }}
                aria-label="설정"
              >
                ⚙️
              </button>
              {user ? (
                <button
                  onClick={handleLogout}
                  className="text-xs px-2.5 py-1 rounded-full transition-colors"
                  style={{ background: "#FEE2E2", color: "#991B1B", fontWeight: 800 }}
                >
                  로그아웃
                </button>
              ) : (
                <button
                  onClick={handleKakaoLogin}
                  className="text-xs px-2.5 py-1 rounded-full transition-colors"
                  style={{ background: "#FEE500", color: "#1A1A1A", fontWeight: 800 }}
                >
                  카카오 로그인
                </button>
              )}
              <span className="text-sm" style={{ color: "#6B6B6B", fontWeight: 700 }}>
                {currentStep}/{totalSteps}
              </span>
            </div>
          </div>
          <div className="h-3 rounded-full overflow-hidden" style={{ background: "#E8E5DF" }}>
            <div
              className="h-full rounded-full transition-all duration-300"
              style={{ background: "#4F46E5", width: `${progress}%` }}
            />
          </div>
        </div>
      </div>

      <main className="flex-1 max-w-[960px] mx-auto px-6 pb-12 w-full">
        {/* 헤더 */}
        <div className="pt-8 pb-2">
          <div className="eyebrow">오늘의 학습</div>
          <h1 className="text-[32px] leading-tight mb-2" style={{ fontWeight: 800, color: "#1A1A1A" }}>
            <span className="serif-italic" style={{ fontWeight: 400 }}>오늘은</span>{" "}
            뭘 배워볼까요?
          </h1>
          <p className="text-base" style={{ color: "#6B6B6B", fontWeight: 400 }}>
            언어·레벨·상황만 고르면 AI가 대화 시작
          </p>
        </div>

        {/* 1. 언어 선택 — 데스크탑: 4열 */}
        <Section step={1} title="언어 선택" done={!!lang}>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {LANGUAGES.map((l) => {
              const selected = lang === l.code;
              return (
                <button
                  key={l.code}
                  onClick={() => setLang(l.code)}
                  className="text-left rounded-2xl p-5 transition-all"
                  style={{
                    background: selected ? l.bg : "#FFFFFF",
                    border: `1.5px solid ${selected ? l.color : "#E8E5DF"}`,
                    boxShadow: selected ? "none" : "0px 1px 4px rgba(0,0,0,0.06)",
                  }}
                >
                  <div className="text-4xl mb-2">{l.flag}</div>
                  <div className="text-base mb-0.5" style={{ fontWeight: 700, color: "#1A1A1A" }}>
                    {l.name}
                  </div>
                  <div className="text-sm" style={{ color: l.color, fontWeight: 700 }}>
                    {l.native}
                  </div>
                </button>
              );
            })}
          </div>
        </Section>

        {/* 2. 레벨 선택 — 데스크탑: 5열 가로 나열 */}
        {lang && (
          <Section step={2} title="레벨 선택" done={level !== null}>
            <div className="flex flex-col md:flex-row gap-2.5">
              {LEVELS.map((lv) => {
                const selected = level === lv.id;
                return (
                  <button
                    key={lv.id}
                    onClick={() => setLevel(lv.id)}
                    className="text-left rounded-2xl px-4 py-4 flex md:flex-col items-center md:items-start gap-4 md:gap-2 transition-all flex-1"
                    style={{
                      background: selected ? "#EEF2FF" : "#FFFFFF",
                      border: `1.5px solid ${selected ? lv.color : "#E8E5DF"}`,
                      boxShadow: selected ? "none" : "0px 1px 4px rgba(0,0,0,0.06)",
                    }}
                  >
                    <div
                      className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
                      style={{
                        background: lv.color,
                        color: "#FFFFFF",
                        fontWeight: 800,
                        fontSize: 18,
                      }}
                    >
                      {lv.id}
                    </div>
                    <div className="flex-1 md:flex-none">
                      <div className="text-base mb-0.5" style={{ fontWeight: 700, color: "#1A1A1A" }}>
                        Lv.{lv.id} {lv.name}
                      </div>
                      <div className="text-sm" style={{ color: "#6B6B6B" }}>
                        {lv.desc}
                      </div>
                    </div>
                    {lv.id === 1 && (
                      <span
                        className="text-xs px-2 py-1 rounded-full shrink-0"
                        style={{ background: "#EEF2FF", color: "#4F46E5", fontWeight: 700 }}
                      >
                        무료
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </Section>
        )}

        {/* 3. 상황 선택 — 데스크탑: 3열 */}
        {level !== null && (
          <Section step={3} title="상황 선택" done={!!situation}>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
              {SITUATIONS.map((s) => {
                const selected = situation === s.id;
                const accent = selectedLang?.color ?? "#4F46E5";
                return (
                  <button
                    key={s.id}
                    onClick={() => setSituation(s.id)}
                    className="text-left rounded-2xl p-4 transition-all"
                    style={{
                      background: selected ? selectedLang?.bg ?? "#EEF2FF" : "#FFFFFF",
                      border: `1.5px solid ${selected ? accent : "#E8E5DF"}`,
                      boxShadow: selected ? "none" : "0px 1px 4px rgba(0,0,0,0.06)",
                      minHeight: 110,
                    }}
                  >
                    <div className="text-3xl mb-2">{s.emoji}</div>
                    <div className="text-[15px] mb-0.5" style={{ fontWeight: 700, color: "#1A1A1A" }}>
                      {s.name}
                    </div>
                    <div className="text-xs" style={{ color: "#6B6B6B" }}>
                      {s.desc}
                    </div>
                  </button>
                );
              })}
            </div>
          </Section>
        )}

        {/* 데스크탑 CTA — 인라인 (모바일에서는 숨김) */}
        <div className="hidden md:block mt-10">
          <button
            className="btn-primary"
            style={{ fontSize: 17, height: 56, minWidth: 280 }}
            disabled={!ready}
            onClick={handleStart}
          >
            {ready ? "대화 시작하기 →" : "선택을 완료하세요"}
          </button>
        </div>
      </main>

      {/* 모바일 전용 하단 고정 CTA */}
      <div
        className="md:hidden fixed bottom-0 left-0 right-0 border-t"
        style={{ background: "#FAF8F4", borderColor: "#E8E5DF" }}
      >
        <div className="max-w-[960px] mx-auto px-5 py-4">
          <button
            className="btn-primary w-full"
            style={{ fontSize: 17, height: 56 }}
            disabled={!ready}
            onClick={handleStart}
          >
            {ready ? "대화 시작하기" : "선택을 완료하세요"}
          </button>
        </div>
      </div>
    </div>
  );
}

function Section({
  step,
  title,
  done,
  children,
}: {
  step: number;
  title: string;
  done: boolean;
  children: React.ReactNode;
}) {
  return (
    <section className="mt-8">
      <div className="flex items-center gap-2.5 mb-4">
        <span
          className="w-6 h-6 rounded-full flex items-center justify-center text-xs shrink-0"
          style={{
            background: done ? "#4F46E5" : "#E8E5DF",
            color: done ? "#FFFFFF" : "#6B6B6B",
            fontWeight: 800,
          }}
        >
          {done ? "✓" : step}
        </span>
        <div>
          <div className="eyebrow" style={{ marginBottom: 0 }}>Step {step}</div>
          <h2 className="text-[17px]" style={{ fontWeight: 800, color: "#1A1A1A", lineHeight: 1.2 }}>
            {title}
          </h2>
        </div>
      </div>
      {children}
    </section>
  );
}

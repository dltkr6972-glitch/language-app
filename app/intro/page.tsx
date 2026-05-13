"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import type { LangCode } from "../lib/types";

const LANG_COLOR: Record<LangCode, { color: string; bg: string; name: string; flag: string }> = {
  en: { color: "#2563EB", bg: "#EFF6FF", name: "영어", flag: "🇺🇸" },
  jp: { color: "#DC2626", bg: "#FFF5F5", name: "일본어", flag: "🇯🇵" },
  zh: { color: "#D97706", bg: "#FFFBEB", name: "중국어", flag: "🇨🇳" },
  es: { color: "#7C3AED", bg: "#F5F3FF", name: "스페인어", flag: "🇪🇸" },
};

type IntroData = {
  grammar_point: string;
  explanation: string;
  example_ko_slots: string[];
  example_target_slots: string[];
  tip: string;
};

function IntroView() {
  const router = useRouter();
  const params = useSearchParams();
  const lang = (params.get("lang") ?? "en") as LangCode;
  const level = params.get("level") ?? "1";
  const situation = params.get("situation") ?? "cafe";
  const accent = LANG_COLOR[lang] ?? LANG_COLOR.en;
  const learnUrl = `/learn?lang=${lang}&level=${level}&situation=${situation}`;

  const [data, setData] = useState<IntroData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8000);
    fetch("/api/generate-intro", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ lang, level: Number(level), situation }),
      signal: controller.signal,
    })
      .then((r) => r.json())
      .then((d) => {
        if (d.error) {
          setError(d.error);
          setTimeout(() => router.push(learnUrl), 2000);
        } else {
          setData(d);
        }
      })
      .catch((e) => {
        setError(e instanceof Error ? e.message : "네트워크 오류");
        setTimeout(() => router.push(learnUrl), 2000);
      })
      .finally(() => { clearTimeout(timeout); setLoading(false); });
    return () => { clearTimeout(timeout); controller.abort(); };
  }, [lang, level, situation]);

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center px-5" style={{ background: "#FAF8F4" }}>
        <div className="text-6xl mb-4 animate-bounce">📖</div>
        <p className="text-base" style={{ color: "#1A1A1A", fontWeight: 800 }}>
          오늘의 문법 포인트를 준비 중이에요
        </p>
        <p className="text-sm mt-2" style={{ color: "#6B6B6B" }}>잠시만요…</p>
        <div className="mt-6 w-40 h-2 rounded-full overflow-hidden" style={{ background: "#E8E5DF" }}>
          <div className="h-full animate-pulse" style={{ background: accent.color, width: "60%" }} />
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center px-5" style={{ background: "#FAF8F4" }}>
        <div className="text-5xl mb-4">😅</div>
        <p className="text-base mb-2" style={{ color: "#1A1A1A", fontWeight: 800 }}>
          문법 안내를 불러오지 못했어요
        </p>
        <p className="text-sm mb-6" style={{ color: "#6B6B6B" }}>2초 후 자동으로 학습을 시작합니다</p>
        <button className="btn-primary mb-3" onClick={() => router.push(learnUrl)}>
          그냥 학습 시작
        </button>
        <button className="btn-secondary" onClick={() => router.push("/start")}>처음으로</button>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col" style={{ background: "#FAF8F4" }}>
      <header className="sticky top-0 z-10 border-b" style={{ background: "#FAF8F4", borderColor: "#E8E5DF" }}>
        <div className="max-w-[960px] mx-auto px-6 py-4 flex items-center gap-3">
          <button
            onClick={() => router.push("/start")}
            className="text-xl"
            aria-label="뒤로"
            style={{ color: "#B0B0B0" }}
          >
            ✕
          </button>
          <span className="text-sm" style={{ color: "#6B6B6B", fontWeight: 700 }}>
            {accent.flag} {accent.name} · 학습 전 30초 문법 브리핑
          </span>
        </div>
      </header>

      <main className="flex-1 max-w-[960px] mx-auto px-6 pb-12 w-full">
        {/* 헤더 영역 */}
        <div className="pt-8 pb-6">
          <span
            className="inline-block text-xs px-3 py-1 rounded-full mb-3"
            style={{ background: accent.bg, color: accent.color, fontWeight: 800 }}
          >
            📖 오늘의 문법
          </span>
          <h1 className="text-[28px] leading-tight mb-2" style={{ fontWeight: 800, color: "#1A1A1A" }}>
            {data.grammar_point}
          </h1>
          <p className="text-base" style={{ color: "#6B6B6B" }}>
            {data.explanation}
          </p>
        </div>

        {/* 어순 슬롯 비교 카드 — 데스크탑: 한국어 | 화살표 | 외국어 나란히 */}
        <div className="rounded-2xl p-6 mb-5" style={{ background: "#F5F3EF", border: "1.5px solid #E8E5DF" }}>
          <div className="flex flex-col md:flex-row md:items-center md:gap-8">
            {/* 한국어 슬롯 */}
            <div className="flex-1">
              <div className="flex items-center gap-2 mb-3">
                <span
                  className="text-[11px] px-2 py-0.5 rounded-full"
                  style={{ background: "#E8E5DF", color: "#6B6B6B", fontWeight: 700 }}
                >
                  한국어 어순
                </span>
              </div>
              <div className="flex flex-wrap gap-2">
                {data.example_ko_slots.map((slot, i) => (
                  <span
                    key={i}
                    className="px-3 py-2 rounded-xl text-[15px]"
                    style={{ background: "#FFFFFF", border: "1.5px solid #E8E5DF", color: "#1A1A1A", fontWeight: 700 }}
                  >
                    {slot}
                  </span>
                ))}
              </div>
            </div>

            {/* 화살표 — 모바일: 아래 방향, 데스크탑: 오른쪽 방향 */}
            <div
              className="text-center my-4 md:my-0 md:shrink-0 md:px-2"
              style={{ color: accent.color, fontWeight: 800, fontSize: 18 }}
            >
              <span className="md:hidden">↓ {accent.name} 어순으로</span>
              <span className="hidden md:inline">→</span>
            </div>

            {/* 외국어 슬롯 */}
            <div className="flex-1">
              <div className="flex items-center gap-2 mb-3">
                <span
                  className="text-[11px] px-2 py-0.5 rounded-full"
                  style={{ background: accent.color, color: "#FFFFFF", fontWeight: 700 }}
                >
                  {accent.name} 어순
                </span>
              </div>
              <div className="flex flex-wrap gap-2">
                {data.example_target_slots.map((slot, i) => (
                  <span
                    key={i}
                    className="px-3 py-2 rounded-xl text-[15px]"
                    style={{
                      background: accent.bg,
                      border: `1.5px solid ${accent.color}`,
                      color: accent.color,
                      fontWeight: 800,
                    }}
                  >
                    {slot}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* 팁 */}
        <div
          className="rounded-2xl p-5 mb-8"
          style={{ background: "#ECFDF5", borderLeft: "6px solid #059669" }}
        >
          <p className="text-xs mb-1" style={{ color: "#047857", fontWeight: 800 }}>💡 오늘의 팁</p>
          <p className="text-sm" style={{ color: "#1A1A1A", fontWeight: 700 }}>
            {data.tip}
          </p>
        </div>

        {/* 데스크탑 CTA — 인라인 */}
        <div className="hidden md:block">
          <button
            className="btn-primary"
            style={{ fontSize: 17, height: 56, minWidth: 280 }}
            onClick={() => router.push(learnUrl)}
          >
            학습 시작하기 →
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
            onClick={() => router.push(learnUrl)}
          >
            학습 시작하기 →
          </button>
        </div>
      </div>
    </div>
  );
}

export default function IntroPage() {
  return (
    <Suspense fallback={<div />}>
      <IntroView />
    </Suspense>
  );
}

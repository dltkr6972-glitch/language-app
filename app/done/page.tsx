"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import type { LangCode } from "../lib/types";
import {
  loadHistory,
  getLatestSession,
  getLastSlotResult,
  calcStreak,
  calcTodayStats,
  type SessionRecord,
} from "../lib/history";
import { loadVocab } from "../lib/vocab";
import { savePrefs } from "../lib/prefs";

const LANG_COLOR: Record<LangCode, { color: string; bg: string; name: string; flag: string }> = {
  en: { color: "#2563EB", bg: "#EFF6FF", name: "영어", flag: "🇺🇸" },
  jp: { color: "#DC2626", bg: "#FFF5F5", name: "일본어", flag: "🇯🇵" },
  zh: { color: "#D97706", bg: "#FFFBEB", name: "중국어", flag: "🇨🇳" },
  es: { color: "#7C3AED", bg: "#F5F3FF", name: "스페인어", flag: "🇪🇸" },
};

const SITUATION_NAME: Record<string, string> = {
  intro: "자기소개",
  cafe: "카페·식당",
  airport: "공항·교통",
  travel: "여행·관광",
  business: "비즈니스",
  daily: "일상 대화",
};

function DoneView() {
  const router = useRouter();
  const params = useSearchParams();
  const lang = (params.get("lang") ?? "en") as LangCode;
  const level = Number(params.get("level") ?? 1);
  const situation = params.get("situation") ?? "cafe";
  const accent = LANG_COLOR[lang] ?? LANG_COLOR.en;

  const [session, setSession] = useState<SessionRecord | null>(null);
  const [streak, setStreak] = useState(0);
  const [todayPhrases, setTodayPhrases] = useState(0);
  const [vocabCount, setVocabCount] = useState(0);
  const [overcomeSlots, setOvercomeSlots] = useState<Array<{ ko: string; target: string }>>([]);
  const [leveledUp, setLeveledUp] = useState(false);

  useEffect(() => {
    const history = loadHistory();
    const latest = getLatestSession();
    setSession(latest);
    setStreak(calcStreak(history));
    const stats = calcTodayStats(history);
    setTodayPhrases(stats.phrasesToday);
    setVocabCount(loadVocab().length);

    const sessionsAtLevel = history.filter((s) => s.lang === lang && s.level === level).length;
    if (sessionsAtLevel === 3 && level < 5) {
      savePrefs({ lang, level: level + 1, situation });
      setLeveledUp(true);
    }

    if (latest) {
      const overcome: Array<{ ko: string; target: string }> = [];
      for (const phrase of latest.phrases) {
        for (const slot of phrase.slots) {
          if (slot.result === "correct") {
            const past = getLastSlotResult(slot.ko, latest.lang, latest.completedAt);
            if (past && past.result !== "correct") {
              overcome.push({ ko: slot.ko, target: slot.target });
            }
          }
        }
      }
      setOvercomeSlots(overcome);
    }
  }, []);

  const totalSlots = session?.phrases.reduce((sum, p) => sum + p.slots.length, 0) ?? 0;
  const correctSlots = session?.phrases.reduce(
    (sum, p) => sum + p.slots.filter((s) => s.result === "correct").length,
    0
  ) ?? 0;

  const learnMoreUrl = `/learn?lang=${lang}&level=${level}&situation=${situation}`;
  const situationName = SITUATION_NAME[situation] ?? situation;

  return (
    <div className="min-h-screen flex flex-col" style={{ background: "#FAF8F4" }}>
      {/* 헤더 */}
      <header className="sticky top-0 z-10 border-b" style={{ background: "#FAF8F4", borderColor: "#E8E5DF" }}>
        <div className="max-w-[960px] mx-auto px-6 py-4 flex items-center gap-3">
          <button
            onClick={() => router.push("/start")}
            className="text-xl"
            aria-label="처음으로"
            style={{ color: "#B0B0B0" }}
          >
            ✕
          </button>
          <span className="text-sm" style={{ color: "#6B6B6B", fontWeight: 700 }}>
            {accent.flag} {accent.name} · Lv.{level} {situationName}
          </span>
        </div>
      </header>

      <main className="flex-1 max-w-[960px] mx-auto px-6 pb-32 md:pb-12 w-full">
        {/* 히어로 — Cadence page-head 패턴 */}
        <div className="pt-8 pb-6">
          <div className="eyebrow">{accent.flag} {accent.name} · Lv.{level} {situationName}</div>
          <h1 className="text-[34px] leading-tight mb-5" style={{ fontWeight: 800, color: "#1A1A1A" }}>
            <span className="serif-italic" style={{ fontWeight: 400 }}>
              {session ? `${session.phrases.length}문장` : "학습"}
            </span>{" "}
            완료했어요!
          </h1>

          {/* meta-stat row */}
          <div className="meta-stat-row">
            <div className="meta-stat">
              <div className="v tabular">
                {todayPhrases}<span className="unit">표현</span>
              </div>
              <div className="k">오늘 학습</div>
            </div>
            <div className="meta-stat">
              <div className="v tabular">
                {totalSlots > 0 ? correctSlots : "—"}<span className="unit">{totalSlots > 0 ? `/${totalSlots}` : ""}</span>
              </div>
              <div className="k">슬롯 정답</div>
            </div>
            <div className="meta-stat">
              <div className="v tabular">
                {streak > 0 ? streak : "1"}<span className="unit">일째</span>
              </div>
              <div className="k">{streak > 0 ? "🔥 연속 학습" : "오늘 시작"}</div>
            </div>
          </div>
        </div>

        {/* 레벨업 배너 */}
        {leveledUp && (
          <div className="mb-6 rounded-2xl p-5" style={{ background: "#EEF2FF", border: "1.5px solid #6366F1" }}>
            <p className="text-sm mb-1" style={{ color: "#4338CA", fontWeight: 800 }}>
              🎉 Lv.{level + 1}로 레벨업!
            </p>
            <p className="text-sm" style={{ color: "#1A1A1A", fontWeight: 700 }}>
              {accent.name} Lv.{level}을 3번 완료했어요. 다음 학습부터 Lv.{level + 1}이 자동으로 설정됩니다.
            </p>
          </div>
        )}

        {/* 극복한 슬롯 섹션 */}
        {overcomeSlots.length > 0 && (
          <div className="mb-6 rounded-2xl p-5" style={{ background: "#ECFDF5", border: "1.5px solid #059669" }}>
            <h2 className="text-sm mb-3" style={{ fontWeight: 800, color: "#047857" }}>
              💪 이번에 극복했어요!
            </h2>
            <div className="flex flex-wrap gap-2">
              {overcomeSlots.map((s, i) => (
                <div
                  key={i}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs"
                  style={{ background: "#FFFFFF", border: "1.5px solid #059669", color: "#1A1A1A", fontWeight: 700 }}
                >
                  <span style={{ color: "#047857" }}>✓</span>
                  <span>{s.ko}</span>
                  <span style={{ color: "#6B6B6B" }}>= {s.target}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 이번 세션 표현 목록 — lesson-row 패턴 */}
        {session && session.phrases.length > 0 && (
          <div className="mb-6">
            <div className="flex items-center justify-between mb-3">
              <div className="eyebrow" style={{ marginBottom: 0 }}>이번 세션 표현</div>
              <span className="text-xs" style={{ color: "#B0B0B0", fontWeight: 700 }}>
                {session.phrases.length}개
              </span>
            </div>
            <div
              className="rounded-2xl"
              style={{ background: "#FFFFFF", border: "1.5px solid #E8E5DF", padding: "4px 20px" }}
            >
              {session.phrases.map((p, i) => {
                const allOk = p.slots.every((s) => s.result === "correct");
                return (
                  <div key={p.phraseId || i} className="lesson-row">
                    <div
                      className="lesson-num"
                      style={{
                        background: allOk ? "#ECFDF5" : "#F5F3EF",
                        color: allOk ? "#047857" : "#6B6B6B",
                      }}
                    >
                      {allOk ? "✓" : i + 1}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="lesson-sub">{p.koreanFull}</div>
                      <div className="lesson-title">{p.fullAnswer}</div>
                      {/* 슬롯 배지 */}
                      <div className="flex flex-wrap gap-1.5 mt-2">
                        {p.slots.map((slot, j) => {
                          const isOk = slot.result === "correct";
                          const isVocab = slot.result === "vocab";
                          return (
                            <span
                              key={j}
                              className="text-[11px] px-2 py-0.5 rounded-full"
                              style={{
                                background: isOk ? "#ECFDF5" : isVocab ? "#FFFBEB" : "#FEF2F2",
                                color: isOk ? "#047857" : isVocab ? "#92400E" : "#DC2626",
                                fontWeight: 700,
                              }}
                            >
                              {isOk ? "✓" : isVocab ? "📒" : "✗"} {slot.ko} = {slot.target}
                            </span>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* 데스크탑 CTA */}
        <div className="hidden md:flex flex-col gap-3 max-w-[400px]">
          <button
            className="btn-primary"
            style={{ fontSize: 17, height: 56 }}
            onClick={() => router.push(learnMoreUrl)}
          >
            한 문장 더 →
          </button>
          <button
            className="btn-secondary"
            style={{ fontSize: 17, height: 52 }}
            onClick={() => router.push("/start")}
          >
            다른 주제 학습하기
          </button>
          {vocabCount > 0 && (
            <button
              className="text-sm py-3 rounded-2xl transition-colors"
              style={{ color: "#92400E", fontWeight: 700, background: "#FFFBEB" }}
              onClick={() => router.push("/vocab")}
            >
              📒 내 단어장 보기 ({vocabCount}개)
            </button>
          )}
        </div>
      </main>

      {/* 모바일 전용 하단 고정 CTA */}
      <div
        className="md:hidden fixed bottom-0 left-0 right-0 border-t"
        style={{ background: "#FAF8F4", borderColor: "#E8E5DF" }}
      >
        <div className="max-w-[960px] mx-auto px-5 py-4 flex flex-col gap-2">
          <button
            className="btn-primary w-full"
            style={{ fontSize: 17, height: 56 }}
            onClick={() => router.push(learnMoreUrl)}
          >
            한 문장 더 →
          </button>
          <div className="flex gap-2">
            <button
              className="btn-secondary flex-1"
              style={{ fontSize: 15, height: 48 }}
              onClick={() => router.push("/start")}
            >
              다른 주제
            </button>
            {vocabCount > 0 && (
              <button
                className="flex-1 rounded-2xl text-sm"
                style={{ height: 48, background: "#FFFBEB", color: "#92400E", fontWeight: 700 }}
                onClick={() => router.push("/vocab")}
              >
                📒 단어장 ({vocabCount})
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default function DonePage() {
  return (
    <Suspense fallback={<div />}>
      <DoneView />
    </Suspense>
  );
}

"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  calcAllStats,
  calcWeeklyActivity,
  calcStreak,
  calcWeakSlots,
  loadHistory,
  type AllStats,
  type DayActivity,
  type WeakSlot,
} from "../lib/history";
import type { LangCode } from "../lib/types";

const LANG_META: Record<LangCode, { name: string; flag: string; color: string; bg: string }> = {
  en: { name: "영어",     flag: "🇺🇸", color: "#2563EB", bg: "#EFF6FF" },
  jp: { name: "일본어",   flag: "🇯🇵", color: "#DC2626", bg: "#FFF5F5" },
  zh: { name: "중국어",   flag: "🇨🇳", color: "#D97706", bg: "#FFFBEB" },
  es: { name: "스페인어", flag: "🇪🇸", color: "#7C3AED", bg: "#F5F3FF" },
};

function AccuracyRing({ pct }: { pct: number }) {
  const r = 54;
  const circ = 2 * Math.PI * r;
  const dash = (pct / 100) * circ;
  const color = pct >= 80 ? "#059669" : pct >= 50 ? "#D97706" : "#DC2626";
  return (
    <svg width={140} height={140} viewBox="0 0 140 140">
      <circle cx={70} cy={70} r={r} fill="none" stroke="#E8E5DF" strokeWidth={14} />
      <circle
        cx={70} cy={70} r={r} fill="none"
        stroke={color} strokeWidth={14}
        strokeDasharray={`${dash} ${circ}`}
        strokeLinecap="round"
        transform="rotate(-90 70 70)"
      />
      <text x={70} y={66} textAnchor="middle" fontSize={28} fontWeight={800} fill={color}>
        {pct}%
      </text>
      <text x={70} y={86} textAnchor="middle" fontSize={13} fontWeight={700} fill="#6B6B6B">
        정답률
      </text>
    </svg>
  );
}

function WeeklyChart({ data, streak }: { data: DayActivity[]; streak: number }) {
  const maxPhrases = Math.max(...data.map((d) => d.phrases), 1);
  const BAR_MAX_H = 72;

  return (
    <div className="rounded-2xl p-5 mb-6" style={{ background: "#F5F3EF", border: "1.5px solid #E8E5DF" }}>
      <div className="flex items-center justify-between mb-4">
        <span className="text-sm" style={{ fontWeight: 800, color: "#1A1A1A" }}>최근 7일 활동</span>
        {streak > 0 && (
          <span
            className="text-xs px-2.5 py-1 rounded-full"
            style={{ background: "#FFFBEB", color: "#92400E", fontWeight: 800 }}
          >
            🔥 {streak}일 연속
          </span>
        )}
      </div>

      <div className="flex items-end justify-between gap-1.5">
        {data.map((day, i) => {
          const isToday = i === data.length - 1;
          const active = day.phrases > 0;
          const barH = active
            ? Math.max(Math.round((day.phrases / maxPhrases) * BAR_MAX_H), 10)
            : 4;

          return (
            <div key={day.dateKey} className="flex flex-col items-center gap-1 flex-1">
              {active ? (
                <span
                  className="text-[10px] tabular"
                  style={{ color: isToday ? "#4F46E5" : "#6B6B6B", fontWeight: 700 }}
                >
                  {day.phrases}
                </span>
              ) : (
                <span className="text-[10px]">&nbsp;</span>
              )}
              <div
                className="w-full rounded-t-md"
                style={{
                  height: barH,
                  background: !active ? "#E8E5DF" : isToday ? "#4F46E5" : "#A5B4FC",
                  minHeight: 4,
                }}
              />
              <span
                className="text-[10px]"
                style={{ color: isToday ? "#4F46E5" : "#6B6B6B", fontWeight: isToday ? 800 : 600 }}
              >
                {day.label}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default function StatsPage() {
  const router = useRouter();
  const [stats, setStats] = useState<AllStats | null>(null);
  const [weeklyActivity, setWeeklyActivity] = useState<DayActivity[]>([]);
  const [streak, setStreak] = useState(0);
  const [weakSlots, setWeakSlots] = useState<WeakSlot[]>([]);

  useEffect(() => {
    setStats(calcAllStats());
    setWeeklyActivity(calcWeeklyActivity());
    setStreak(calcStreak(loadHistory()));
    setWeakSlots(calcWeakSlots(5));
  }, []);

  if (!stats) return null;

  const hasData = stats.totalSessions > 0;
  const langs = Object.keys(stats.byLang) as LangCode[];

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
            📊 내 학습 현황
          </span>
        </div>
      </header>

      <main className="flex-1 max-w-[960px] mx-auto px-6 pb-24 md:pb-12 w-full">
        {!hasData ? (
          <div className="flex flex-col items-center justify-center py-32 text-center">
            <div className="text-6xl mb-4">📭</div>
            <h2 className="text-xl mb-2" style={{ fontWeight: 800, color: "#1A1A1A" }}>
              아직 학습 기록이 없어요
            </h2>
            <p className="text-sm mb-8" style={{ color: "#6B6B6B" }}>
              첫 번째 세션을 완료하면 통계가 쌓여요!
            </p>
            <button
              className="btn-primary"
              style={{ minWidth: 200 }}
              onClick={() => router.push("/start")}
            >
              학습 시작하기 →
            </button>
          </div>
        ) : (
          <>
            {/* 히어로 */}
            <div className="pt-8 pb-6">
              <div className="eyebrow">학습 현황</div>
              <h1 className="text-[32px] leading-tight mb-5" style={{ fontWeight: 800, color: "#1A1A1A" }}>
                <span className="serif-italic" style={{ fontWeight: 400 }}>나의</span>{" "}
                학습 통계
              </h1>

              {/* meta-stat row */}
              <div className="meta-stat-row mb-6">
                <div className="meta-stat">
                  <div className="v tabular">{stats.totalSessions}<span className="unit">세션</span></div>
                  <div className="k">전체 완료</div>
                </div>
                <div className="meta-stat">
                  <div className="v tabular">{stats.totalPhrases}<span className="unit">표현</span></div>
                  <div className="k">학습 완료</div>
                </div>
                <div className="meta-stat">
                  <div className="v tabular">{stats.overallAccuracy}<span className="unit">%</span></div>
                  <div className="k">전체 정답률</div>
                </div>
                <div className="meta-stat">
                  <div className="v tabular">{stats.mastered}<span className="unit">개</span></div>
                  <div className="k">숙달 표현</div>
                </div>
              </div>

              {/* 정확도 링 */}
              <div className="flex items-center gap-6">
                <AccuracyRing pct={stats.overallAccuracy} />
                <div>
                  <p className="text-sm mb-1" style={{ color: "#6B6B6B", fontWeight: 700 }}>
                    전체 {stats.totalSlots}개 슬롯 기준
                  </p>
                  <div className="flex flex-wrap gap-3 mt-2">
                    <span className="text-xs px-2.5 py-1 rounded-full" style={{ background: "#ECFDF5", color: "#047857", fontWeight: 700 }}>
                      ✓ 숙달 {stats.mastered}개
                    </span>
                    <span className="text-xs px-2.5 py-1 rounded-full" style={{ background: "#FEF2F2", color: "#DC2626", fontWeight: 700 }}>
                      복습 {stats.needsReview}개
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* 최근 7일 활동 바 차트 */}
            <WeeklyChart data={weeklyActivity} streak={streak} />

            {/* 숙달 vs 복습 프로그레스 바 */}
            {(stats.mastered + stats.needsReview) > 0 && (
              <div className="mb-6 rounded-2xl p-5" style={{ background: "#F5F3EF", border: "1.5px solid #E8E5DF" }}>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm" style={{ fontWeight: 800, color: "#1A1A1A" }}>표현 숙달도</span>
                  <span className="text-sm" style={{ color: "#6B6B6B" }}>
                    {stats.mastered + stats.needsReview}개 학습 중
                  </span>
                </div>
                <div className="h-4 rounded-full overflow-hidden" style={{ background: "#FEF2F2" }}>
                  <div
                    className="h-full rounded-full transition-all"
                    style={{
                      background: "#059669",
                      width: `${Math.round((stats.mastered / (stats.mastered + stats.needsReview)) * 100)}%`,
                    }}
                  />
                </div>
                <div className="flex justify-between mt-2">
                  <span className="text-xs" style={{ color: "#047857", fontWeight: 700 }}>
                    ✓ 숙달 {stats.mastered}개
                  </span>
                  <span className="text-xs" style={{ color: "#DC2626", fontWeight: 700 }}>
                    복습 필요 {stats.needsReview}개
                  </span>
                </div>
              </div>
            )}

            {/* 어휘 vs 어순 정확도 (type 데이터가 있을 때만) */}
            {(stats.vocabTotal + stats.grammarTotal) > 0 && (
              <div className="mb-6 rounded-2xl p-5" style={{ background: "#F5F3EF", border: "1.5px solid #E8E5DF" }}>
                <div className="text-sm mb-4" style={{ fontWeight: 800, color: "#1A1A1A" }}>어휘 vs 어순 정확도</div>
                <div className="grid grid-cols-2 gap-3">
                  {stats.vocabTotal > 0 && (
                    <div className="rounded-xl p-4 text-center" style={{ background: "#EFF6FF" }}>
                      <div className="text-2xl mb-1" style={{ fontWeight: 800, color: "#2563EB" }}>
                        {Math.round((stats.vocabCorrect / stats.vocabTotal) * 100)}%
                      </div>
                      <div className="text-xs" style={{ color: "#2563EB", fontWeight: 700 }}>어휘 정확도</div>
                      <div className="text-[10px] mt-1" style={{ color: "#6B6B6B" }}>{stats.vocabTotal}개 슬롯</div>
                    </div>
                  )}
                  {stats.grammarTotal > 0 && (
                    <div className="rounded-xl p-4 text-center" style={{ background: "#F5F3FF" }}>
                      <div className="text-2xl mb-1" style={{ fontWeight: 800, color: "#7C3AED" }}>
                        {Math.round((stats.grammarCorrect / stats.grammarTotal) * 100)}%
                      </div>
                      <div className="text-xs" style={{ color: "#7C3AED", fontWeight: 700 }}>어순 정확도</div>
                      <div className="text-[10px] mt-1" style={{ color: "#6B6B6B" }}>{stats.grammarTotal}개 슬롯</div>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* 자주 틀린 표현 Top 5 */}
            {weakSlots.length > 0 && (
              <div className="mb-6 rounded-2xl p-5" style={{ background: "#F5F3EF", border: "1.5px solid #E8E5DF" }}>
                <div className="flex items-center justify-between mb-3">
                  <span className="text-sm" style={{ fontWeight: 800, color: "#1A1A1A" }}>자주 틀린 표현 Top {weakSlots.length}</span>
                  <span className="text-xs px-2 py-0.5 rounded-full" style={{ background: "#FEF2F2", color: "#DC2626", fontWeight: 700 }}>
                    복습 필요
                  </span>
                </div>
                <div className="flex flex-col gap-2">
                  {weakSlots.map((ws, i) => {
                    const meta = LANG_META[ws.lang];
                    const pct = Math.round(ws.errorRate * 100);
                    return (
                      <div
                        key={`${ws.lang}-${ws.ko}-${i}`}
                        className="rounded-xl p-3 flex items-center gap-3"
                        style={{ background: "#FFFFFF", border: "1.5px solid #E8E5DF" }}
                      >
                        <span
                          className="text-xs px-2 py-0.5 rounded shrink-0"
                          style={{ background: meta.bg, color: meta.color, fontWeight: 800 }}
                        >
                          {meta.flag}
                        </span>
                        <div className="flex-1 min-w-0">
                          <div className="text-sm" style={{ color: "#1A1A1A", fontWeight: 700 }}>{ws.ko}</div>
                          <div className="text-xs" style={{ color: meta.color, fontWeight: 700 }}>{ws.target}</div>
                        </div>
                        <div className="text-right shrink-0">
                          <div className="text-sm tabular" style={{ color: "#DC2626", fontWeight: 800 }}>{pct}%</div>
                          <div className="text-[10px]" style={{ color: "#B0B0B0" }}>오답률</div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* 언어별 카드 */}
            {langs.length > 0 && (
              <div>
                <h2 className="text-base mb-3" style={{ fontWeight: 800, color: "#1A1A1A" }}>
                  언어별 현황
                </h2>
                <div className="flex flex-col gap-3">
                  {langs.map((lang) => {
                    const ls = stats.byLang[lang]!;
                    const meta = LANG_META[lang];
                    const acc = ls.totalSlots > 0
                      ? Math.round((ls.correctSlots / ls.totalSlots) * 100)
                      : 0;
                    const masteredPct = (ls.mastered + ls.needsReview) > 0
                      ? Math.round((ls.mastered / (ls.mastered + ls.needsReview)) * 100)
                      : 0;
                    return (
                      <div
                        key={lang}
                        className="rounded-2xl p-5"
                        style={{ background: meta.bg, border: `1.5px solid ${meta.color}33` }}
                      >
                        {/* 언어명 + 정확도 */}
                        <div className="flex items-center justify-between mb-4">
                          <div className="flex items-center gap-2">
                            <span className="text-2xl">{meta.flag}</span>
                            <span className="text-base" style={{ fontWeight: 800, color: "#1A1A1A" }}>
                              {meta.name}
                            </span>
                          </div>
                          <span
                            className="text-lg px-3 py-1 rounded-full"
                            style={{ background: meta.color, color: "#FFFFFF", fontWeight: 800 }}
                          >
                            {acc}%
                          </span>
                        </div>

                        {/* 3개 수치 */}
                        <div className="grid grid-cols-3 gap-2 mb-4">
                          <MiniStat label="세션" value={ls.sessions} />
                          <MiniStat label="표현" value={ls.phrases} />
                          <MiniStat label="슬롯 정답" value={`${ls.correctSlots}/${ls.totalSlots}`} />
                        </div>

                        {/* 숙달 프로그레스 */}
                        {(ls.mastered + ls.needsReview) > 0 && (
                          <>
                            <div className="h-3 rounded-full overflow-hidden mb-1" style={{ background: "#FFFFFF99" }}>
                              <div
                                className="h-full rounded-full"
                                style={{ background: meta.color, width: `${masteredPct}%` }}
                              />
                            </div>
                            <div className="flex justify-between">
                              <span className="text-xs" style={{ color: meta.color, fontWeight: 700 }}>
                                숙달 {ls.mastered}개
                              </span>
                              <span className="text-xs" style={{ color: "#6B6B6B", fontWeight: 700 }}>
                                복습 {ls.needsReview}개
                              </span>
                            </div>
                          </>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </>
        )}
      </main>

      {/* 하단 CTA */}
      <div
        className="fixed bottom-0 left-0 right-0 border-t"
        style={{ background: "#FAF8F4", borderColor: "#E8E5DF" }}
      >
        <div className="max-w-[960px] mx-auto px-5 py-4">
          <button
            className="btn-primary w-full"
            style={{ fontSize: 16, height: 52 }}
            onClick={() => router.push("/start")}
          >
            학습 계속하기 →
          </button>
        </div>
      </div>
    </div>
  );
}

function MiniStat({ label, value }: { label: string; value: number | string }) {
  return (
    <div className="text-center rounded-xl py-2" style={{ background: "#FFFFFF66" }}>
      <p className="text-sm" style={{ fontWeight: 800, color: "#1A1A1A" }}>{value}</p>
      <p className="text-[10px]" style={{ color: "#6B6B6B", fontWeight: 700 }}>{label}</p>
    </div>
  );
}

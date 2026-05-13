"use client";

import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import type { LangCode, Phrase } from "../lib/types";
import { loadCachedPhrases, saveCachedPhrases, clearCachedPhrases } from "../lib/phrases-cache";
import { addToVocab, loadVocab } from "../lib/vocab";
import { saveSession, getLastSlotResult, type PhraseResult } from "../lib/history";
import { syncSessionToSupabase } from "../lib/supabaseSync";

const LANG_COLOR: Record<LangCode, { color: string; bg: string; name: string }> = {
  en: { color: "#2563EB", bg: "#EFF6FF", name: "영어" },
  jp: { color: "#DC2626", bg: "#FFF5F5", name: "일본어" },
  zh: { color: "#D97706", bg: "#FFFBEB", name: "중국어" },
  es: { color: "#7C3AED", bg: "#F5F3FF", name: "스페인어" },
};

type SlotState = {
  value: string;
  unknown: boolean;
  result?: "correct" | "wrong" | "vocab";
};

type InputMode = "typing" | "selection" | "voice";

function normalize(s: string) {
  return s.trim().toLowerCase().replace(/[.,!?。、]/g, "");
}

function checkAnswer(input: string, target: string, alts: string[] = []) {
  const n = normalize(input);
  return n === normalize(target) || alts.some((a) => normalize(a) === n);
}

function LearnView() {
  const router = useRouter();
  const params = useSearchParams();
  const lang = (params.get("lang") ?? "en") as LangCode;
  const level = Number(params.get("level") ?? 1);
  const situation = params.get("situation") ?? "cafe";
  const accent = LANG_COLOR[lang] ?? LANG_COLOR.en;

  const [phrases, setPhrases] = useState<Phrase[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [screen, setScreen] = useState<"primer" | "session">("primer");
  const [grammarTips, setGrammarTips] = useState<string[]>([]);

  const fetchPhrases = useMemo(
    () => async (forceRefresh = false) => {
      setLoading(true);
      setError(null);
      try {
        if (!forceRefresh) {
          const cached = loadCachedPhrases(lang, level, situation);
          if (cached) {
            const tips = [...new Set(
              cached.flatMap((p) => p.slots).map((s) => s.note).filter((n): n is string => !!n)
            )];
            setGrammarTips(tips);
            setScreen(tips.length > 0 ? "primer" : "session");
            setPhrases(cached);
            setLoading(false);
            return;
          }
        }
        const vocab = loadVocab().filter((v) => v.lang === lang).slice(0, 10).map((v) => v.ko);
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 30000);
        const res = await fetch("/api/generate-phrases", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ lang, level, situation, count: 4, vocab }),
          signal: controller.signal,
        });
        clearTimeout(timeout);
        const data = await res.json();
        if (!res.ok) {
          setError(data?.error || "학습 문장 생성 실패");
          setLoading(false);
          return;
        }
        const list: Phrase[] = data.phrases ?? [];
        if (list.length === 0) {
          setError("AI가 학습 문장을 생성하지 못했습니다.");
          setLoading(false);
          return;
        }
        saveCachedPhrases(lang, level, situation, list);
        const tips = [...new Set(
          list.flatMap((p) => p.slots).map((s) => s.note).filter((n): n is string => !!n)
        )];
        setGrammarTips(tips);
        setScreen(tips.length > 0 ? "primer" : "session");
        setPhrases(list);
      } catch (e) {
        setError(e instanceof Error ? e.message : "네트워크 오류");
      } finally {
        setLoading(false);
      }
    },
    [lang, level, situation]
  );

  useEffect(() => {
    fetchPhrases(false);
  }, [fetchPhrases]);

  if (loading) return <Loading lang={accent.name} color={accent.color} />;
  if (error) {
    return (
      <ErrorView
        message={error}
        onRetry={() => fetchPhrases(true)}
        onBack={() => router.push("/start")}
      />
    );
  }
  if (!phrases || phrases.length === 0) {
    return (
      <ErrorView
        message="학습 문장이 없습니다."
        onRetry={() => fetchPhrases(true)}
        onBack={() => router.push("/start")}
      />
    );
  }

  if (screen === "primer" && grammarTips.length > 0) {
    return (
      <PrimerView
        tips={grammarTips}
        lang={accent.name}
        level={level}
        color={accent.color}
        onStart={() => setScreen("session")}
      />
    );
  }

  return (
    <Session
      phrases={phrases}
      lang={lang}
      level={level}
      situation={situation}
      accent={accent}
      onRefresh={() => {
        clearCachedPhrases(lang, level, situation);
        setScreen("primer");
        fetchPhrases(true);
      }}
    />
  );
}

function Session({
  phrases,
  lang,
  level,
  situation,
  accent,
  onRefresh,
}: {
  phrases: Phrase[];
  lang: LangCode;
  level: number;
  situation: string;
  accent: { color: string; bg: string; name: string };
  onRefresh: () => void;
}) {
  const router = useRouter();
  const [idx, setIdx] = useState(0);
  const [submitted, setSubmitted] = useState(false);
  const [allCorrect, setAllCorrect] = useState(false);
  const [sessionPhraseResults, setSessionPhraseResults] = useState<PhraseResult[]>([]);
  const [pastResults, setPastResults] = useState<Record<string, "correct" | "wrong" | "vocab" | null>>({});
  const phrase = phrases[idx];

  const [slots, setSlots] = useState<SlotState[]>(
    () => phrase.slots.map(() => ({ value: "", unknown: false }))
  );
  const [inputMode, setInputMode] = useState<InputMode>("typing");
  const [recordingSlot, setRecordingSlot] = useState<number | null>(null);

  const lastPhraseId = useRef(phrase.id);
  if (phrase.id !== lastPhraseId.current) {
    lastPhraseId.current = phrase.id;
    setSlots(phrase.slots.map(() => ({ value: "", unknown: false })));
    setSubmitted(false);
    setAllCorrect(false);
    setRecordingSlot(null);
  }

  useEffect(() => {
    const map: Record<string, "correct" | "wrong" | "vocab" | null> = {};
    for (const slot of phrase.slots) {
      const past = getLastSlotResult(slot.ko, lang);
      map[slot.ko] = past?.result ?? null;
    }
    setPastResults(map);
  }, [idx]); // eslint-disable-line react-hooks/exhaustive-deps

  const updateSlot = (i: number, value: string) => {
    setSlots((prev) =>
      prev.map((s, j) => (j === i ? { ...s, value, unknown: false } : s))
    );
  };

  const markUnknown = (i: number) => {
    setSlots((prev) =>
      prev.map((s, j) =>
        j === i ? { value: phrase.slots[j].ko, unknown: true } : s
      )
    );
  };

  const handleSubmit = () => {
    let correctCount = 0;
    const next = slots.map((s, i) => {
      const slot = phrase.slots[i];
      if (s.unknown) {
        addToVocab(slot.ko, slot.target, lang);
        return { ...s, result: "vocab" as const };
      }
      const ok = checkAnswer(s.value, slot.target, slot.alternatives);
      if (ok) {
        correctCount += 1;
        return { ...s, result: "correct" as const };
      }
      addToVocab(slot.ko, slot.target, lang);
      return { ...s, result: "wrong" as const };
    });
    setSlots(next);
    setAllCorrect(correctCount === phrase.slots.length);
    setSubmitted(true);

    const phraseResult: PhraseResult = {
      phraseId: phrase.id,
      koreanFull: phrase.koreanFull,
      fullAnswer: phrase.fullAnswer,
      slots: next.map((s, i) => ({
        ko: phrase.slots[i].ko,
        target: phrase.slots[i].target,
        result: s.result ?? "wrong",
        type: phrase.slots[i].type,
      })),
    };
    setSessionPhraseResults((prev) => [...prev, phraseResult]);
  };

  const handleNext = () => {
    if (idx < phrases.length - 1) {
      setIdx((i) => i + 1);
    } else {
      const session = {
        id: `${lang}-${level}-${situation}-${Date.now()}`,
        lang,
        level,
        situation,
        completedAt: Date.now(),
        phrases: sessionPhraseResults,
      };
      saveSession(session);
      syncSessionToSupabase(session);
      router.push(`/done?lang=${lang}&level=${level}&situation=${situation}`);
    }
  };

  const canSubmit = !submitted && slots.every((s) => s.value.trim().length > 0);
  const progress = ((idx + (submitted ? 1 : 0)) / phrases.length) * 100;

  const TTS_LANG: Record<LangCode, string> = { en: "en-US", jp: "ja-JP", zh: "zh-CN", es: "es-ES" };
  const speakAnswer = () => {
    if (typeof window === "undefined" || !window.speechSynthesis) return;
    window.speechSynthesis.cancel();
    const utt = new SpeechSynthesisUtterance(phrase.fullAnswer);
    utt.lang = TTS_LANG[lang];
    window.speechSynthesis.speak(utt);
  };

  const startVoice = (slotIdx: number) => {
    if (typeof window === "undefined") return;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SR) {
      alert("이 브라우저는 음성 인식을 지원하지 않아요. Chrome을 사용해주세요.");
      return;
    }
    const recognition = new SR();
    recognition.lang = TTS_LANG[lang];
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;
    setRecordingSlot(slotIdx);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    recognition.onresult = (e: any) => {
      updateSlot(slotIdx, e.results[0][0].transcript);
      setRecordingSlot(null);
    };
    recognition.onerror = () => setRecordingSlot(null);
    recognition.onend = () => setRecordingSlot(null);
    recognition.start();
  };

  const slotOptions = useMemo(
    () =>
      phrase.slots.map((slot, i) => {
        const distractors = slot.distractors ?? [];
        const fallback = phrase.slots
          .filter((_, j) => j !== i)
          .map((s) => s.target)
          .filter((t) => t !== slot.target);
        const pool = [...new Set([...distractors, ...fallback])];
        const opts = [slot.target, ...pool.slice(0, 3)];
        for (let k = opts.length - 1; k > 0; k--) {
          const j = Math.floor(Math.random() * (k + 1));
          [opts[k], opts[j]] = [opts[j], opts[k]];
        }
        return opts;
      }),
    [phrase.id] // eslint-disable-line react-hooks/exhaustive-deps
  );

  /* 정답 결과 카드 (모바일 + 데스크탑 왼쪽 컬럼에서 공유) */
  const ResultCard = () => {
    if (!submitted) return null;
    const overcomeSlots = phrase.slots.filter((slot, i) => {
      const prev = pastResults[slot.ko];
      const curr = slots[i]?.result;
      return (prev === "wrong" || prev === "vocab") && curr === "correct";
    });
    return (
      <div
        className="rounded-2xl p-5"
        style={{
          background: allCorrect ? "#ECFDF5" : "#FFFBEB",
          borderLeft: `6px solid ${allCorrect ? "#059669" : "#D97706"}`,
        }}
      >
        <p className="text-xs mb-2" style={{ color: allCorrect ? "#047857" : "#92400E", fontWeight: 800 }}>
          {allCorrect ? "✅ 완벽해요!" : "📒 단어장에 저장됐어요"}
        </p>
        <div className="flex items-center gap-2">
          <p className="text-lg flex-1" style={{ color: "#1A1A1A", fontWeight: 800 }}>
            {phrase.fullAnswer}
          </p>
          <button
            onClick={speakAnswer}
            className="text-xl shrink-0"
            aria-label="발음 듣기"
            title="발음 듣기"
          >
            🔊
          </button>
        </div>
        <p className="text-sm mt-1" style={{ color: "#6B6B6B" }}>
          {phrase.koreanFull}
        </p>
        {overcomeSlots.length > 0 && (
          <div className="mt-3 pt-3 border-t" style={{ borderColor: "#05996933" }}>
            <p className="text-xs mb-2" style={{ color: "#047857", fontWeight: 800 }}>💪 이번에 극복했어요!</p>
            <div className="flex flex-wrap gap-1.5">
              {overcomeSlots.map((slot, i) => (
                <span
                  key={i}
                  className="text-[11px] px-2 py-0.5 rounded-full"
                  style={{ background: "#FFFFFF", border: "1.5px solid #059669", color: "#047857", fontWeight: 700 }}
                >
                  ✓ {slot.ko} = {slot.target}
                </span>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="min-h-screen flex flex-col" style={{ background: "#FAF8F4" }}>
      {/* 헤더 — 진행 바 */}
      <header className="sticky top-0 z-10 border-b" style={{ background: "#FAF8F4", borderColor: "#E8E5DF" }}>
        <div className="max-w-[1100px] mx-auto px-6 py-4 flex items-center gap-3">
          <button onClick={() => router.push("/start")} className="text-xl" aria-label="닫기" style={{ color: "#B0B0B0" }}>
            ✕
          </button>
          <div className="flex-1 h-3 rounded-full overflow-hidden" style={{ background: "#E8E5DF" }}>
            <div
              className="h-full rounded-full transition-all duration-300"
              style={{ background: "#4F46E5", width: `${progress}%` }}
            />
          </div>
          <button
            onClick={onRefresh}
            className="text-xs px-2 py-1 rounded-md"
            style={{ background: "#E8E5DF", color: "#6B6B6B", fontWeight: 700 }}
            aria-label="새 문장 생성"
            title="다른 문장으로 교체"
          >
            ↻
          </button>
          <div className="flex items-center rounded-lg overflow-hidden" style={{ border: "1.5px solid #E8E5DF" }}>
            {(["typing", "selection", "voice"] as InputMode[]).map((mode) => (
              <button
                key={mode}
                onClick={() => setInputMode(mode)}
                className="text-xs px-2.5 py-1 transition-colors"
                style={{
                  background: inputMode === mode ? "#4F46E5" : "#FAF8F4",
                  color: inputMode === mode ? "#FFFFFF" : "#6B6B6B",
                  fontWeight: 700,
                }}
                title={mode === "typing" ? "타이핑" : mode === "selection" ? "선택" : "말하기"}
              >
                {mode === "typing" ? "⌨️" : mode === "selection" ? "📋" : "🎤"}
              </button>
            ))}
          </div>
          <span className="text-xs" style={{ color: "#6B6B6B", fontWeight: 700 }}>
            {idx + 1}/{phrases.length}
          </span>
        </div>
      </header>

      {/* 본문 — 데스크탑: 2컬럼 (왼쪽: 맥락, 오른쪽: 슬롯 입력) */}
      <main className="flex-1 max-w-[1100px] mx-auto px-6 pb-40 md:pb-10 w-full">
        <div className="md:grid md:grid-cols-[1fr_1.3fr] md:gap-8 md:items-start">

          {/* ── 왼쪽 컬럼 (데스크탑) / 위 영역 (모바일) ── */}
          <div>
            {/* 맥락 카드 */}
            <div className="mt-6 mb-4 rounded-2xl p-5" style={{ background: accent.bg }}>
              <div className="eyebrow" style={{ color: accent.color, marginBottom: 8 }}>
                {accent.name} · Lv.{level} · {situation}
              </div>
              <div className="flex items-start gap-3">
                <div className="text-3xl shrink-0">🦜</div>
                <div className="flex-1">
                  <p className="text-base mb-1.5" style={{ fontWeight: 800, color: "#1A1A1A" }}>
                    {phrase.prompt}
                  </p>
                  <p className="text-sm" style={{ color: "#1A1A1A" }}>
                    {phrase.context}
                  </p>
                </div>
              </div>
            </div>

            {/* 정답 결과 — 데스크탑에서만 왼쪽 컬럼에 표시 */}
            <div className="hidden md:block">
              <ResultCard />
            </div>
          </div>

          {/* ── 오른쪽 컬럼 (데스크탑) / 아래 영역 (모바일) ── */}
          <div className="md:mt-6">
            {/* 슬롯 카드 */}
            <div className="rounded-2xl p-5 mb-4" style={{ background: "#F5F3EF", border: "1.5px solid #E8E5DF" }}>
              <div className="flex items-center justify-between mb-4">
                <div className="eyebrow" style={{ color: accent.color, marginBottom: 0 }}>
                  {accent.name} 어순으로 채우기
                </div>
                <span className="tabular text-xs" style={{ color: "#B0B0B0", fontWeight: 700 }}>
                  {idx + 1} / {phrases.length}
                </span>
              </div>

              <div className="flex flex-col gap-4">
                {phrase.slots.map((slot, i) => {
                  const state = slots[i];
                  const result = state?.result;
                  const isUnknown = state?.unknown;

                  const borderColor =
                    result === "correct" ? "#059669" :
                    result === "wrong"   ? "#DC2626" :
                    result === "vocab"   ? "#D97706" :
                    isUnknown            ? "#D97706" :
                    state?.value         ? accent.color :
                                           "#E8E5DF";

                  const bg =
                    result === "correct" ? "#ECFDF5" :
                    result === "wrong"   ? "#FEF2F2" :
                    result === "vocab"   ? "#FFFBEB" :
                    isUnknown            ? "#FFFBEB" :
                                           "#FFFFFF";

                  return (
                    <div key={i}>
                      <div className="flex items-center justify-between mb-1.5 px-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span
                            className="text-[13px] px-2.5 py-0.5 rounded-full inline-block"
                            style={{ color: accent.color, background: accent.bg, fontWeight: 800, letterSpacing: "-0.01em" }}
                          >
                            {slot.ko}
                          </span>
                          {!submitted && pastResults[slot.ko] && (
                            <span
                              className="text-[10px] px-2 py-0.5 rounded-full"
                              style={{
                                background: pastResults[slot.ko] === "correct" ? "#ECFDF5" : "#FFFBEB",
                                color: pastResults[slot.ko] === "correct" ? "#047857" : "#92400E",
                                fontWeight: 700,
                              }}
                            >
                              {pastResults[slot.ko] === "correct" ? "🔥 저번 정답" : "💪 저번 오답"}
                            </span>
                          )}
                        </div>
                        {!submitted && (
                          <button
                            onClick={() => markUnknown(i)}
                            className="text-xs px-2.5 py-1 rounded-full transition-colors shrink-0"
                            style={{
                              background: isUnknown ? "#D97706" : "#FFFBEB",
                              color: isUnknown ? "#FFFFFF" : "#92400E",
                              fontWeight: 700,
                            }}
                          >
                            모르겠어요
                          </button>
                        )}
                      </div>

                      {inputMode === "selection" && !submitted && !isUnknown ? (
                        <div className="grid grid-cols-2 gap-2">
                          {slotOptions[i].map((opt) => (
                            <button
                              key={opt}
                              onClick={() => updateSlot(i, opt)}
                              className="rounded-lg px-3 py-2 text-[13px] text-center transition-colors"
                              style={{
                                background: slots[i]?.value === opt ? "#4F46E5" : "#FFFFFF",
                                color: slots[i]?.value === opt ? "#FFFFFF" : "#1A1A1A",
                                border: `1.5px solid ${slots[i]?.value === opt ? "#4F46E5" : "#E8E5DF"}`,
                                fontWeight: 700,
                              }}
                            >
                              {opt}
                            </button>
                          ))}
                        </div>
                      ) : (
                        <div
                          className="rounded-xl px-4 py-3 transition-colors flex items-center gap-2"
                          style={{ background: bg, border: `1.5px solid ${borderColor}` }}
                        >
                          <input
                            type="text"
                            value={state?.value ?? ""}
                            onChange={(e) => updateSlot(i, e.target.value)}
                            readOnly={submitted || isUnknown}
                            placeholder={`${accent.name} 단어`}
                            className="flex-1 bg-transparent outline-none text-[17px]"
                            style={{
                              fontWeight: state?.value ? 700 : 400,
                              color: isUnknown ? "#92400E" : "#1A1A1A",
                            }}
                          />
                          {inputMode === "voice" && !submitted && !isUnknown && (
                            <button
                              onClick={() => startVoice(i)}
                              className="shrink-0 text-xl transition-opacity"
                              style={{ opacity: recordingSlot === i ? 1 : 0.5 }}
                              aria-label="음성 입력"
                              title="음성으로 입력"
                            >
                              {recordingSlot === i ? "🔴" : "🎤"}
                            </button>
                          )}
                        </div>
                      )}

                      {submitted && (
                        <div className="mt-1.5 text-xs flex items-center gap-1.5 px-1" style={{ minHeight: 18 }}>
                          {result === "correct" && (
                            <span style={{ color: "#047857", fontWeight: 700 }}>✓ 정답</span>
                          )}
                          {result === "wrong" && (
                            <div className="flex flex-col gap-1">
                              <span style={{ color: "#DC2626", fontWeight: 700 }}>
                                ✗ 정답: <b>{slot.target}</b> · 📒 단어장 추가
                              </span>
                              {slot.note && (
                                <span
                                  className="text-[12px] px-2.5 py-1 rounded-lg inline-block"
                                  style={{ background: "#EEF2FF", color: "#4338CA", fontWeight: 600, lineHeight: 1.5 }}
                                >
                                  💡 {slot.note}
                                </span>
                              )}
                            </div>
                          )}
                          {result === "vocab" && (
                            <span style={{ color: "#92400E", fontWeight: 700 }}>
                              📒 단어장에 추가: <b>{slot.ko} = {slot.target}</b>
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* 정답 결과 — 모바일에서만 슬롯 아래에 표시 */}
            <div className="md:hidden mb-4">
              <ResultCard />
            </div>

            {/* 데스크탑 CTA — 오른쪽 컬럼 하단 인라인 */}
            <div className="hidden md:block">
              {!submitted ? (
                <button
                  className="btn-primary w-full"
                  style={{ fontSize: 17, height: 56 }}
                  disabled={!canSubmit}
                  onClick={handleSubmit}
                >
                  정답 확인
                </button>
              ) : (
                <button
                  className="btn-primary w-full"
                  style={{ fontSize: 17, height: 56 }}
                  onClick={handleNext}
                >
                  {idx < phrases.length - 1 ? "다음 문장 →" : "학습 마치기 →"}
                </button>
              )}
            </div>
          </div>
        </div>
      </main>

      {/* 모바일 전용 하단 고정 CTA */}
      <div
        className="md:hidden fixed bottom-0 left-0 right-0 border-t"
        style={{ background: "#FAF8F4", borderColor: "#E8E5DF" }}
      >
        <div className="max-w-[1100px] mx-auto px-5 py-4">
          {!submitted ? (
            <button
              className="btn-primary w-full"
              style={{ fontSize: 17, height: 56 }}
              disabled={!canSubmit}
              onClick={handleSubmit}
            >
              정답 확인
            </button>
          ) : (
            <button
              className="btn-primary w-full"
              style={{ fontSize: 17, height: 56 }}
              onClick={handleNext}
            >
              {idx < phrases.length - 1 ? "다음 문장" : "학습 마치기"}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

function PrimerView({
  tips,
  lang,
  level,
  color,
  onStart,
}: {
  tips: string[];
  lang: string;
  level: number;
  color: string;
  onStart: () => void;
}) {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-5 py-12" style={{ background: "#FAF8F4" }}>
      <div className="w-full max-w-[480px]">
        <div className="mb-6 text-center">
          <div className="text-3xl mb-3">📚</div>
          <div className="text-xs mb-1" style={{ color, fontWeight: 800, letterSpacing: "0.06em", textTransform: "uppercase" }}>
            {lang} · Lv.{level}
          </div>
          <h2 className="text-[20px]" style={{ fontWeight: 800, color: "#1A1A1A" }}>
            학습 전 문법 포인트
          </h2>
          <p className="text-sm mt-1" style={{ color: "#6B6B6B" }}>
            오늘 연습에서 나올 핵심 규칙이에요
          </p>
        </div>

        <div className="flex flex-col gap-3 mb-8">
          {tips.slice(0, 5).map((tip, i) => (
            <div
              key={i}
              className="rounded-2xl px-4 py-4"
              style={{ background: "#EEF2FF", border: "1.5px solid #C7D2FE" }}
            >
              <p className="text-[14px] leading-relaxed" style={{ color: "#1A1A1A", fontWeight: 600 }}>
                💡 {tip}
              </p>
            </div>
          ))}
        </div>

        <button
          className="w-full rounded-2xl py-4 text-[16px] mb-3 transition-opacity hover:opacity-90"
          style={{ background: color, color: "#FFFFFF", fontWeight: 800 }}
          onClick={onStart}
        >
          이해했어요, 시작할게요 →
        </button>
        <button
          className="w-full text-sm py-2 transition-colors"
          style={{ color: "#6B6B6B" }}
          onClick={onStart}
        >
          건너뛰기
        </button>
      </div>
    </div>
  );
}

function Loading({ lang, color }: { lang: string; color: string }) {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-5" style={{ background: "#FAF8F4" }}>
      <div className="text-6xl mb-4 animate-bounce">🦜</div>
      <p className="text-base" style={{ color: "#1A1A1A", fontWeight: 800 }}>
        AI가 {lang} 학습 문장을 만들고 있어요
      </p>
      <p className="text-sm mt-2" style={{ color: "#6B6B6B" }}>잠시만요…</p>
      <div className="mt-6 w-40 h-2 rounded-full overflow-hidden" style={{ background: "#E8E5DF" }}>
        <div className="h-full animate-pulse" style={{ background: color, width: "60%" }} />
      </div>
    </div>
  );
}

function ErrorView({
  message,
  onRetry,
  onBack,
}: {
  message: string;
  onRetry: () => void;
  onBack: () => void;
}) {
  return (
    <div className="min-h-screen flex items-center justify-center px-5" style={{ background: "#FAF8F4" }}>
      <div className="max-w-[420px] text-center">
        <div className="text-5xl mb-4">😅</div>
        <p className="text-base mb-2" style={{ color: "#1A1A1A", fontWeight: 800 }}>
          학습 문장을 불러오지 못했어요
        </p>
        <p className="text-sm mb-6 break-words" style={{ color: "#6B6B6B" }}>{message}</p>
        <div className="flex flex-col gap-3">
          <button className="btn-primary" onClick={onRetry}>다시 시도</button>
          <button className="btn-secondary" onClick={onBack}>처음으로</button>
        </div>
      </div>
    </div>
  );
}

export default function LearnPage() {
  return (
    <Suspense fallback={<div />}>
      <LearnView />
    </Suspense>
  );
}

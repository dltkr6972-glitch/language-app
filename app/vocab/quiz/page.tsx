"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import type { LangCode, VocabEntry } from "../../lib/types";
import { LANG_META } from "../../lib/lang";
import { loadVocab, pickQuizSet, removeFromVocab } from "../../lib/vocab";

const QUIZ_SIZE = 8;

function normalize(s: string) {
  return s.trim().toLowerCase().replace(/[.,!?。、]/g, "");
}

function QuizView() {
  const router = useRouter();
  const params = useSearchParams();
  const filter = params.get("filter") ?? "all";

  const [items, setItems] = useState<VocabEntry[]>([]);
  const [idx, setIdx] = useState(0);
  const [input, setInput] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [stats, setStats] = useState({ correct: 0, wrong: 0 });
  const [done, setDone] = useState(false);

  useEffect(() => {
    const all = loadVocab().filter((v) => filter === "all" || v.lang === filter);
    setItems(pickQuizSet(all, QUIZ_SIZE));
  }, [filter]);

  const current = items[idx];
  const meta = useMemo(() => current && LANG_META[current.lang as LangCode], [current]);

  if (items.length === 0) {
    return <Empty onBack={() => router.push("/vocab")} />;
  }
  if (done) {
    return (
      <ResultView
        total={items.length}
        correct={stats.correct}
        wrong={stats.wrong}
        onAgain={() => {
          setIdx(0);
          setInput("");
          setSubmitted(false);
          setStats({ correct: 0, wrong: 0 });
          setDone(false);
          const all = loadVocab().filter((v) => filter === "all" || v.lang === filter);
          setItems(pickQuizSet(all, QUIZ_SIZE));
        }}
        onBack={() => router.push("/vocab")}
      />
    );
  }
  if (!current || !meta) return null;

  const correct = normalize(input) === normalize(current.target);
  const progress = ((idx + (submitted ? 1 : 0)) / items.length) * 100;

  const handleSubmit = () => {
    if (!input.trim()) return;
    if (correct) {
      setStats((s) => ({ ...s, correct: s.correct + 1 }));
    } else {
      setStats((s) => ({ ...s, wrong: s.wrong + 1 }));
    }
    setSubmitted(true);
  };

  const handleNext = (markKnown: boolean) => {
    if (markKnown && correct) {
      removeFromVocab(current.ko, current.target, current.lang);
    }
    if (idx < items.length - 1) {
      setIdx((i) => i + 1);
      setInput("");
      setSubmitted(false);
    } else {
      setDone(true);
    }
  };

  return (
    <div className="min-h-screen flex flex-col" style={{ background: "#FAF8F4" }}>
      <header className="sticky top-0 z-10 border-b" style={{ background: "#FAF8F4", borderColor: "#E8E5DF" }}>
        <div className="max-w-[640px] mx-auto px-5 py-4 flex items-center gap-3">
          <button
            onClick={() => router.push("/vocab")}
            className="text-xl"
            aria-label="닫기"
            style={{ color: "#B0B0B0" }}
          >
            ✕
          </button>
          <div className="flex-1 h-3 rounded-full overflow-hidden" style={{ background: "#E8E5DF" }}>
            <div
              className="h-full rounded-full transition-all duration-300"
              style={{ background: "#4F46E5", width: `${progress}%` }}
            />
          </div>
          <span className="text-xs tabular" style={{ color: "#6B6B6B", fontWeight: 700 }}>
            {idx + 1}/{items.length}
          </span>
        </div>
      </header>

      <main className="flex-1 max-w-[640px] mx-auto px-5 pb-40 w-full">
        <div className="mt-8 text-center">
          <span
            className="inline-block text-[11px] px-2.5 py-1 rounded-full mb-4"
            style={{ background: meta.bg, color: meta.color, fontWeight: 800 }}
          >
            {meta.flag} {meta.name} 시험
          </span>
          <p className="text-sm mb-3" style={{ color: "#6B6B6B", fontWeight: 700 }}>
            이 단어를 {meta.name}로?
          </p>
          <div className="text-3xl mb-8" style={{ color: "#1A1A1A", fontWeight: 800 }}>
            {current.ko}
          </div>
        </div>

        <div
          className="rounded-2xl px-5 py-4 transition-colors"
          style={{
            background: submitted ? (correct ? "#ECFDF5" : "#FEF2F2") : "#FFFFFF",
            border: `1.5px solid ${submitted ? (correct ? "#059669" : "#DC2626") : (input ? meta.color : "#E8E5DF")}`,
          }}
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && !submitted && handleSubmit()}
            readOnly={submitted}
            autoFocus
            placeholder={`${meta.name}로 입력`}
            className="w-full bg-transparent outline-none text-xl text-center"
            style={{ fontWeight: 800, color: "#1A1A1A" }}
          />
        </div>

        {submitted && (
          <div
            className="mt-4 rounded-2xl p-5"
            style={{
              background: correct ? "#ECFDF5" : "#FFFBEB",
              borderLeft: `4px solid ${correct ? "#059669" : "#D97706"}`,
            }}
          >
            <p className="text-xs mb-1" style={{ color: correct ? "#047857" : "#92400E", fontWeight: 800 }}>
              {correct ? "✅ 정답!" : "📒 정답은"}
            </p>
            <p className="text-2xl" style={{ color: "#1A1A1A", fontWeight: 800 }}>
              {current.target}
            </p>
          </div>
        )}
      </main>

      <div
        className="fixed bottom-0 left-0 right-0 border-t"
        style={{ background: "#FAF8F4", borderColor: "#E8E5DF" }}
      >
        <div className="max-w-[640px] mx-auto px-5 py-4 flex flex-col gap-2">
          {!submitted ? (
            <button
              className="btn-primary w-full"
              style={{ fontSize: 17, height: 56 }}
              disabled={!input.trim()}
              onClick={handleSubmit}
            >
              정답 확인
            </button>
          ) : correct ? (
            <>
              <button
                className="btn-primary w-full"
                style={{ fontSize: 17, height: 56 }}
                onClick={() => handleNext(true)}
              >
                ✓ 외웠어요 (단어장 제거)
              </button>
              <button
                className="btn-secondary w-full"
                style={{ fontSize: 15, height: 44 }}
                onClick={() => handleNext(false)}
              >
                한 번 더 보고 싶어요
              </button>
            </>
          ) : (
            <button
              className="btn-primary w-full"
              style={{ fontSize: 17, height: 56 }}
              onClick={() => handleNext(false)}
            >
              {idx < items.length - 1 ? "다음 단어" : "시험 마치기"}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

function ResultView({
  total, correct, wrong, onAgain, onBack,
}: {
  total: number; correct: number; wrong: number;
  onAgain: () => void; onBack: () => void;
}) {
  const rate = Math.round((correct / total) * 100);
  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-5" style={{ background: "#FAF8F4" }}>
      <div className="max-w-[420px] w-full text-center">
        <div className="eyebrow mb-2">시험 결과</div>
        <h1 className="text-[32px] leading-tight mb-2" style={{ fontWeight: 800, color: "#1A1A1A" }}>
          <span className="serif-italic" style={{ fontWeight: 400 }}>
            {total}개 중 {correct}개
          </span>{" "}
          정답!
        </h1>
        <p className="text-base mb-8" style={{ color: "#6B6B6B" }}>
          {rate >= 80 ? "🏆 훌륭해요!" : rate >= 50 ? "👏 잘하고 있어요" : "💪 계속 연습하면 늘어요"}
        </p>

        <div className="meta-stat-row justify-center mb-8">
          <div className="meta-stat">
            <div className="v tabular" style={{ color: "#059669" }}>{correct}<span className="unit">개</span></div>
            <div className="k">정답</div>
          </div>
          <div className="meta-stat">
            <div className="v tabular" style={{ color: "#DC2626" }}>{wrong}<span className="unit">개</span></div>
            <div className="k">오답</div>
          </div>
          <div className="meta-stat">
            <div className="v tabular">{rate}<span className="unit">%</span></div>
            <div className="k">정답률</div>
          </div>
        </div>

        <div className="flex flex-col gap-3">
          <button className="btn-primary w-full" style={{ height: 52 }} onClick={onAgain}>
            🔁 다시 시험 보기
          </button>
          <button className="btn-secondary w-full" style={{ height: 48 }} onClick={onBack}>
            단어장으로
          </button>
        </div>
      </div>
    </div>
  );
}

function Empty({ onBack }: { onBack: () => void }) {
  return (
    <div className="min-h-screen flex items-center justify-center px-5" style={{ background: "#FAF8F4" }}>
      <div className="max-w-[420px] text-center">
        <div className="text-6xl mb-4">📒</div>
        <p className="text-base mb-2" style={{ color: "#1A1A1A", fontWeight: 800 }}>
          시험 볼 단어가 없어요
        </p>
        <p className="text-sm mb-6" style={{ color: "#6B6B6B" }}>
          단어장에 단어를 먼저 추가해주세요
        </p>
        <button className="btn-primary" onClick={onBack}>단어장으로</button>
      </div>
    </div>
  );
}

export default function QuizPage() {
  return (
    <Suspense fallback={<div />}>
      <QuizView />
    </Suspense>
  );
}

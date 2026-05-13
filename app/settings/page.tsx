"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

const HISTORY_KEY = "lang-app-history-v1";
const VOCAB_KEY = "lang-app-vocab-v1";

export default function SettingsPage() {
  const router = useRouter();
  const [confirm, setConfirm] = useState<null | "history" | "vocab" | "all">(null);
  const [done, setDone] = useState<string | null>(null);

  const reset = (target: "history" | "vocab" | "all") => {
    if (target === "history" || target === "all") localStorage.removeItem(HISTORY_KEY);
    if (target === "vocab" || target === "all") localStorage.removeItem(VOCAB_KEY);
    setConfirm(null);
    setDone(
      target === "history" ? "학습 기록이 초기화됐어요." :
      target === "vocab" ? "단어장이 초기화됐어요." :
      "모든 데이터가 초기화됐어요."
    );
  };

  return (
    <div className="min-h-screen flex flex-col" style={{ background: "#FAF8F4" }}>
      <header className="sticky top-0 z-10 border-b" style={{ background: "#FAF8F4", borderColor: "#E8E5DF" }}>
        <div className="max-w-[640px] mx-auto px-5 py-4 flex items-center gap-3">
          <button
            onClick={() => router.push("/start")}
            className="text-xl"
            aria-label="닫기"
            style={{ color: "#B0B0B0" }}
          >
            ✕
          </button>
          <span className="text-sm" style={{ color: "#6B6B6B", fontWeight: 700 }}>
            ⚙️ 설정
          </span>
        </div>
      </header>

      <main className="flex-1 max-w-[640px] mx-auto px-5 py-8 w-full flex flex-col gap-4">
        {done && (
          <div className="rounded-2xl p-4" style={{ background: "#ECFDF5", borderLeft: "6px solid #059669" }}>
            <p className="text-sm" style={{ color: "#047857", fontWeight: 700 }}>✅ {done}</p>
          </div>
        )}

        {/* 학습 기록 초기화 */}
        <div className="rounded-2xl p-5" style={{ background: "#FFFFFF", border: "1.5px solid #E8E5DF" }}>
          <h2 className="text-base mb-1" style={{ fontWeight: 800, color: "#1A1A1A" }}>학습 기록 초기화</h2>
          <p className="text-sm mb-4" style={{ color: "#6B6B6B" }}>
            모든 세션 기록, 정답률, 통계가 삭제됩니다. 단어장은 유지됩니다.
          </p>
          {confirm === "history" ? (
            <div className="flex gap-2">
              <button
                className="flex-1 py-2 rounded-xl text-sm"
                style={{ background: "#DC2626", color: "#FFFFFF", fontWeight: 700 }}
                onClick={() => reset("history")}
              >
                삭제 확인
              </button>
              <button
                className="flex-1 py-2 rounded-xl text-sm"
                style={{ background: "#E8E5DF", color: "#6B6B6B", fontWeight: 700 }}
                onClick={() => setConfirm(null)}
              >
                취소
              </button>
            </div>
          ) : (
            <button
              className="w-full py-2.5 rounded-xl text-sm"
              style={{ background: "#FEF2F2", color: "#DC2626", fontWeight: 700 }}
              onClick={() => setConfirm("history")}
            >
              학습 기록 삭제
            </button>
          )}
        </div>

        {/* 단어장 초기화 */}
        <div className="rounded-2xl p-5" style={{ background: "#FFFFFF", border: "1.5px solid #E8E5DF" }}>
          <h2 className="text-base mb-1" style={{ fontWeight: 800, color: "#1A1A1A" }}>단어장 초기화</h2>
          <p className="text-sm mb-4" style={{ color: "#6B6B6B" }}>
            저장된 모든 단어가 삭제됩니다. 학습 기록은 유지됩니다.
          </p>
          {confirm === "vocab" ? (
            <div className="flex gap-2">
              <button
                className="flex-1 py-2 rounded-xl text-sm"
                style={{ background: "#DC2626", color: "#FFFFFF", fontWeight: 700 }}
                onClick={() => reset("vocab")}
              >
                삭제 확인
              </button>
              <button
                className="flex-1 py-2 rounded-xl text-sm"
                style={{ background: "#E8E5DF", color: "#6B6B6B", fontWeight: 700 }}
                onClick={() => setConfirm(null)}
              >
                취소
              </button>
            </div>
          ) : (
            <button
              className="w-full py-2.5 rounded-xl text-sm"
              style={{ background: "#FEF2F2", color: "#DC2626", fontWeight: 700 }}
              onClick={() => setConfirm("vocab")}
            >
              단어장 삭제
            </button>
          )}
        </div>

        {/* 전체 초기화 */}
        <div className="rounded-2xl p-5" style={{ background: "#FFFFFF", border: "1.5px solid #DC262633" }}>
          <h2 className="text-base mb-1" style={{ fontWeight: 800, color: "#DC2626" }}>전체 데이터 초기화</h2>
          <p className="text-sm mb-4" style={{ color: "#6B6B6B" }}>
            학습 기록 + 단어장 모두 삭제됩니다. 되돌릴 수 없습니다.
          </p>
          {confirm === "all" ? (
            <div className="flex gap-2">
              <button
                className="flex-1 py-2 rounded-xl text-sm"
                style={{ background: "#DC2626", color: "#FFFFFF", fontWeight: 700 }}
                onClick={() => reset("all")}
              >
                전부 삭제 확인
              </button>
              <button
                className="flex-1 py-2 rounded-xl text-sm"
                style={{ background: "#E8E5DF", color: "#6B6B6B", fontWeight: 700 }}
                onClick={() => setConfirm(null)}
              >
                취소
              </button>
            </div>
          ) : (
            <button
              className="w-full py-2.5 rounded-xl text-sm"
              style={{ background: "#DC2626", color: "#FFFFFF", fontWeight: 700 }}
              onClick={() => setConfirm("all")}
            >
              전체 초기화
            </button>
          )}
        </div>
      </main>
    </div>
  );
}

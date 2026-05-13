"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import type { LangCode, VocabEntry } from "../lib/types";
import { LANG_META } from "../lib/lang";
import { loadVocab, removeFromVocab, addToVocab } from "../lib/vocab";
import { upsertVocabToSupabase, removeVocabFromSupabase, loadVocabFromSupabase } from "../lib/supabaseSync";

type Filter = "all" | LangCode;

export default function VocabPage() {
  const router = useRouter();
  const [items, setItems] = useState<VocabEntry[]>([]);
  const [filter, setFilter] = useState<Filter>("all");
  const [query, setQuery] = useState("");

  useEffect(() => {
    const local = loadVocab();
    setItems(local);
    loadVocabFromSupabase().then((remote) => {
      if (remote.length > 0) setItems(remote);
    });
  }, []);

  const filtered = useMemo(() => {
    return items.filter((v) => {
      if (filter !== "all" && v.lang !== filter) return false;
      if (query) {
        const q = query.toLowerCase();
        if (!v.ko.toLowerCase().includes(q) && !v.target.toLowerCase().includes(q)) return false;
      }
      return true;
    });
  }, [items, filter, query]);

  const counts: Record<Filter, number> = useMemo(() => {
    const c: Record<Filter, number> = { all: items.length, en: 0, jp: 0, zh: 0, es: 0 };
    items.forEach((v) => { c[v.lang] += 1; });
    return c;
  }, [items]);

  const handleRemove = (v: VocabEntry) => {
    removeFromVocab(v.ko, v.target, v.lang);
    removeVocabFromSupabase(v.ko, v.target, v.lang);
    setItems(loadVocab());
  };

  const handleReview = (v: VocabEntry) => {
    addToVocab(v.ko, v.target, v.lang);
    upsertVocabToSupabase({ ...v, reviewCount: v.reviewCount + 1 });
    setItems(loadVocab());
  };

  const startQuiz = () => {
    if (filtered.length < 1) return;
    router.push(`/vocab/quiz?filter=${filter}`);
  };

  return (
    <div className="min-h-screen flex flex-col" style={{ background: "#FAF8F4" }}>
      {/* 헤더 */}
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
          <div className="flex-1">
            <div className="eyebrow" style={{ marginBottom: 1 }}>단어장</div>
            <h1 className="text-lg" style={{ fontWeight: 800, color: "#1A1A1A", lineHeight: 1.2 }}>
              <span className="serif-italic" style={{ fontWeight: 400 }}>내</span> 단어장
            </h1>
          </div>
          <span
            className="text-xs px-2 py-0.5 rounded-full"
            style={{ background: "#FFFBEB", color: "#92400E", fontWeight: 800 }}
          >
            {items.length}개
          </span>
        </div>

        {/* 언어 필터 */}
        <div className="max-w-[640px] mx-auto px-5 pb-3 flex gap-2 overflow-x-auto">
          <FilterChip
            active={filter === "all"}
            label={`전체 ${counts.all}`}
            color="#6B6B6B"
            bg="#E8E5DF"
            onClick={() => setFilter("all")}
          />
          {(["en", "jp", "zh", "es"] as const).map((code) => (
            <FilterChip
              key={code}
              active={filter === code}
              label={`${LANG_META[code].flag} ${LANG_META[code].name} ${counts[code]}`}
              color={LANG_META[code].color}
              bg={LANG_META[code].bg}
              onClick={() => setFilter(code)}
            />
          ))}
        </div>
      </header>

      <main className="flex-1 max-w-[640px] mx-auto px-5 pb-32 w-full">
        {/* 검색 */}
        {items.length > 0 && (
          <div className="mt-4 mb-3">
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="🔍 한국어 또는 외국어로 검색"
              className="w-full px-4 py-3 rounded-xl outline-none text-base"
              style={{ background: "#F5F3EF", border: "1.5px solid #E8E5DF" }}
            />
          </div>
        )}

        {/* 단어 목록 */}
        {items.length === 0 ? (
          <EmptyState onStart={() => router.push("/start")} />
        ) : filtered.length === 0 ? (
          <p className="text-center py-12 text-sm" style={{ color: "#B0B0B0" }}>
            검색 결과가 없어요
          </p>
        ) : (
          <div className="flex flex-col gap-2 mt-2">
            {filtered.map((v, i) => {
              const meta = LANG_META[v.lang];
              return (
                <div
                  key={`${v.ko}-${v.target}-${i}`}
                  className="rounded-xl p-4 flex items-center gap-3"
                  style={{ background: "#FFFFFF", border: "1.5px solid #E8E5DF" }}
                >
                  <span
                    className="text-[10px] px-2 py-0.5 rounded shrink-0"
                    style={{ background: meta.bg, color: meta.color, fontWeight: 800 }}
                  >
                    {meta.flag}
                  </span>
                  <div className="flex-1 min-w-0">
                    <div className="text-sm truncate" style={{ color: "#1A1A1A", fontWeight: 700 }}>
                      {v.ko}
                    </div>
                    <div className="text-base truncate" style={{ color: meta.color, fontWeight: 800 }}>
                      {v.target}
                    </div>
                  </div>
                  {v.reviewCount > 1 && (
                    <span
                      className="text-[10px] px-1.5 py-0.5 rounded shrink-0"
                      style={{ background: "#FFFBEB", color: "#92400E", fontWeight: 700 }}
                    >
                      ×{v.reviewCount}
                    </span>
                  )}
                  <div className="srs-controls shrink-0">
                    <button
                      onClick={() => handleReview(v)}
                      className="btn-ghost danger"
                      title="아직 모르겠어요"
                      style={{ fontSize: 12 }}
                    >
                      다시
                    </button>
                    <button
                      onClick={() => handleRemove(v)}
                      className="btn-ghost good"
                      title="외웠어요"
                      style={{ fontSize: 12 }}
                    >
                      외움 ✓
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>

      {/* 하단 CTA */}
      {filtered.length >= 1 && (
        <div className="fixed bottom-0 left-0 right-0 border-t" style={{ background: "#FAF8F4", borderColor: "#E8E5DF" }}>
          <div className="max-w-[640px] mx-auto px-5 py-4">
            <button
              className="btn-primary w-full"
              style={{ fontSize: 17, height: 56 }}
              onClick={startQuiz}
            >
              📝 시험 모드로 복습하기 ({filtered.length}개)
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function FilterChip({
  active, label, color, bg, onClick,
}: {
  active: boolean;
  label: string;
  color: string;
  bg: string;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className="text-xs px-3 py-1.5 rounded-full whitespace-nowrap shrink-0 transition-all"
      style={{
        background: active ? color : bg,
        color: active ? "#FFFFFF" : color,
        fontWeight: 800,
        border: `1.5px solid ${active ? color : "transparent"}`,
      }}
    >
      {label}
    </button>
  );
}

function EmptyState({ onStart }: { onStart: () => void }) {
  return (
    <div className="text-center py-16">
      <div className="text-6xl mb-4">📒</div>
      <p className="text-base mb-2" style={{ color: "#1A1A1A", fontWeight: 800 }}>
        아직 단어가 없어요
      </p>
      <p className="text-sm mb-6" style={{ color: "#6B6B6B" }}>
        학습하다 모르는 단어가 나오면<br />
        자동으로 여기에 쌓입니다
      </p>
      <button className="btn-primary" onClick={onStart}>
        지금 학습 시작
      </button>
    </div>
  );
}

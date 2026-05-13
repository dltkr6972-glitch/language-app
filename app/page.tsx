"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { LangCode } from "./lib/types";
import { LANG_META } from "./lib/lang";

type Demo = {
  korean: string;
  slots: { ko: string; target: string }[];
  full: string;
};

const DEMOS: Record<LangCode, Demo> = {
  en: {
    korean: "저는 아메리카노 한 잔 주문할게요.",
    slots: [
      { ko: "저는",            target: "I" },
      { ko: "주문할게요",       target: "will order" },
      { ko: "아메리카노 한 잔을", target: "an Americano" },
    ],
    full: "I will order an Americano.",
  },
  jp: {
    korean: "저는 밥을 먹습니다.",
    slots: [
      { ko: "저는",   target: "私は" },
      { ko: "밥을",   target: "ご飯を" },
      { ko: "먹습니다", target: "食べます" },
    ],
    full: "私は ご飯を 食べます。",
  },
  zh: {
    korean: "저는 밥을 먹어요.",
    slots: [
      { ko: "저는", target: "我" },
      { ko: "먹어요", target: "吃" },
      { ko: "밥을", target: "米饭" },
    ],
    full: "我 吃 米饭。",
  },
  es: {
    korean: "저는 커피 한 잔 주문할게요.",
    slots: [
      { ko: "저는",         target: "Yo" },
      { ko: "주문할게요",    target: "pido" },
      { ko: "커피 한 잔을", target: "un café" },
    ],
    full: "Yo pido un café.",
  },
};

const PAIN_POINTS = [
  { emoji: "📚", title: "단어는 외웠는데 말이 안 나와요", desc: "어순이 막혀서 머릿속에선 알아도 입에선 안 나옵니다. 문법 따로, 단어 따로 외운 결과예요." },
  { emoji: "🔍", title: "모르는 단어는 검색 후 잊어버려요", desc: "그때그때 번역기 돌리고 닫으면 끝. 다음번에 같은 단어가 나와도 또 검색하고 있죠." },
  { emoji: "😩", title: "문법책은 펴자마자 잠이 와요", desc: "규칙 외우기보다 직접 써보면서 익히는 게 빠릅니다. 그런데 써볼 곳이 없어요." },
];

const HOW_STEPS = [
  { step: "01", title: "한국어 어순 슬롯 제시",   desc: "외국어 어순에 맞춰 한국어를 조각으로 보여드려요. 영어는 영어 어순, 일본어는 일본어 어순으로." },
  { step: "02", title: "슬롯에 외국어 채우기",    desc: "각 자리에 외국어 단어만 넣으면 끝. 어순+단어가 한 번에 손에 익습니다." },
  { step: "03", title: "모르면 한국어 → 단어장",  desc: "\"모르겠어요\" 한 번이면 한국어 그대로 채워지고, 자동으로 내 단어장에 저장돼요." },
];

const COMPARE_ROWS: [string, string, string][] = [
  ["어순 학습 방식",      "외국어 문장 통째 외움",   "한국어 슬롯에 채우며 체화"],
  ["모르는 단어 처리",    "검색 후 잊어버림",         "한국어로 입력 → 자동 단어장"],
  ["복습 시스템",         "수동 단어장",              "다음 학습에 자동 재등장"],
  ["언어 지원",           "언어별 분리",              "한 곳에서 4개 언어"],
];

export default function Landing() {
  const router = useRouter();
  const [lang, setLang] = useState<LangCode>("jp");
  const demo = DEMOS[lang];
  const meta = LANG_META[lang];

  return (
    <div className="min-h-screen" style={{ background: "#FAF8F4" }}>
      {/* 네비 */}
      <nav className="border-b" style={{ borderColor: "#E8E5DF", background: "#FFFFFF" }}>
        <div className="max-w-6xl mx-auto px-5 md:px-8 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="text-2xl">🦜</span>
            <span className="text-lg" style={{ fontWeight: 800, color: "#1A1A1A" }}>나만의 외국어</span>
          </div>
          <button
            onClick={() => router.push("/start")}
            className="text-sm px-4 py-2 rounded-xl"
            style={{ background: "#4F46E5", color: "#FFFFFF", fontWeight: 800 }}
          >
            무료로 시작
          </button>
        </div>
      </nav>

      {/* 히어로 */}
      <section className="px-5 md:px-8 pt-12 md:pt-20 pb-16 md:pb-24" style={{ background: "linear-gradient(180deg, #FAF8F4 0%, #F5F3EF 100%)" }}>
        <div className="max-w-5xl mx-auto text-center">
          <span
            className="inline-block text-xs md:text-sm px-3 py-1 rounded-full mb-6"
            style={{ background: "#EEF2FF", color: "#4F46E5", fontWeight: 800 }}
          >
            🔥 한국인을 위한 외국어 학습법
          </span>

          <h1 className="text-3xl md:text-5xl mb-4 leading-tight tracking-tight" style={{ fontWeight: 800, color: "#1A1A1A" }}>
            한국어 단어 자리에<br className="md:hidden" />
            {" "}
            <span style={{ color: meta.color, transition: "color 0.3s" }}>{meta.name}</span>만 넣으면 됩니다
          </h1>

          <p className="text-base md:text-lg mb-10" style={{ color: "#6B6B6B" }}>
            영어·일본어·중국어·스페인어 — 어순 슬롯에 단어만 채우는 새로운 학습 경험
          </p>

          {/* 언어 토글 */}
          <div className="flex flex-wrap gap-2 justify-center mb-8">
            {(Object.keys(DEMOS) as LangCode[]).map((code) => {
              const m = LANG_META[code];
              const active = lang === code;
              return (
                <button
                  key={code}
                  onClick={() => setLang(code)}
                  className="text-sm px-4 py-2 rounded-full transition-all"
                  style={{
                    background: active ? m.color : "#FFFFFF",
                    color: active ? "#FFFFFF" : m.color,
                    border: `1.5px solid ${m.color}`,
                    fontWeight: 800,
                  }}
                >
                  {m.flag} {m.name}
                </button>
              );
            })}
          </div>

          {/* 인터랙티브 데모 카드 */}
          <div
            className="max-w-2xl mx-auto rounded-3xl p-6 md:p-10 text-left"
            style={{
              background: "#FFFFFF",
              border: "1.5px solid #E8E5DF",
              boxShadow: "0 2px 12px rgba(0,0,0,0.06)",
            }}
          >
            <div className="flex items-center justify-between mb-5">
              <span className="text-xs px-2 py-1 rounded-full" style={{ background: meta.bg, color: meta.color, fontWeight: 800 }}>
                {meta.flag} {meta.name} 어순
              </span>
              <span className="text-xs" style={{ color: "#B0B0B0", fontWeight: 700 }}>실제 학습 화면</span>
            </div>

            {/* 슬롯 — 한국어 위, 외국어 아래 */}
            <div className="flex flex-col gap-4 mb-5">
              {demo.slots.map((s, i) => (
                <div key={`${lang}-${i}`}>
                  <div className="text-sm mb-1.5 px-1" style={{ color: "#6B6B6B", fontWeight: 700 }}>
                    {s.ko}
                  </div>
                  <div
                    className="rounded-xl px-4 py-3 text-xl md:text-2xl"
                    style={{
                      background: meta.bg,
                      border: `1.5px solid ${meta.color}`,
                      color: "#1A1A1A",
                      fontWeight: 800,
                      transition: "all 0.3s",
                    }}
                    key={`${lang}-${i}-anim`}
                  >
                    {s.target}
                  </div>
                </div>
              ))}
            </div>

            {/* 합쳐진 정답 */}
            <div className="rounded-2xl p-4 text-center" style={{ background: "#ECFDF5", borderLeft: "4px solid #059669" }}>
              <p className="text-xs mb-1" style={{ color: "#047857", fontWeight: 800 }}>✅ 완성</p>
              <p className="text-xl md:text-2xl" style={{ color: "#1A1A1A", fontWeight: 800 }}>{demo.full}</p>
              <p className="text-sm mt-1" style={{ color: "#6B6B6B" }}>{demo.korean}</p>
            </div>
          </div>

          {/* CTA */}
          <div className="mt-10 flex flex-col items-center gap-3">
            <button
              onClick={() => router.push("/start")}
              className="text-base md:text-lg px-10 py-4 rounded-xl transition-all"
              style={{
                background: "#4F46E5",
                color: "#FFFFFF",
                fontWeight: 800,
                minWidth: 260,
              }}
            >
              지금 무료로 시작하기
            </button>
            <p className="text-xs" style={{ color: "#6B6B6B" }}>가입 불필요 · 무료 체험 가능</p>
          </div>
        </div>
      </section>

      {/* 공감 — Pain Points */}
      <section className="px-5 md:px-8 py-16 md:py-24" style={{ background: "#F5F3EF" }}>
        <div className="max-w-5xl mx-auto">
          <h2 className="text-2xl md:text-3xl text-center mb-3" style={{ fontWeight: 800, color: "#1A1A1A" }}>
            이런 적, 있으시죠?
          </h2>
          <p className="text-sm md:text-base text-center mb-12" style={{ color: "#6B6B6B" }}>
            단어장은 늘고 있는데 외국어로 말은 안 나오는 분들을 위해 만들었습니다
          </p>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 md:gap-6">
            {PAIN_POINTS.map((p) => (
              <div
                key={p.title}
                className="rounded-2xl p-6"
                style={{ background: "#FFFFFF", border: "1.5px solid #E8E5DF", boxShadow: "0 1px 4px rgba(0,0,0,0.06)" }}
              >
                <div className="text-4xl mb-4">{p.emoji}</div>
                <h3 className="text-base md:text-lg mb-2" style={{ fontWeight: 800, color: "#1A1A1A" }}>{p.title}</h3>
                <p className="text-sm leading-relaxed" style={{ color: "#6B6B6B" }}>{p.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 작동 원리 */}
      <section className="px-5 md:px-8 py-16 md:py-24" style={{ background: "#FFFFFF" }}>
        <div className="max-w-3xl mx-auto">
          <h2 className="text-2xl md:text-3xl text-center mb-3" style={{ fontWeight: 800, color: "#1A1A1A" }}>
            3단계면 끝납니다
          </h2>
          <p className="text-sm md:text-base text-center mb-12" style={{ color: "#6B6B6B" }}>
            한국어 어순 슬롯 → 외국어 단어 채우기 → 모르면 자동 단어장
          </p>
          <div className="flex flex-col gap-6">
            {HOW_STEPS.map((s, i) => (
              <div
                key={s.step}
                className="flex gap-5 items-start rounded-2xl p-5 md:p-6"
                style={{ background: "#F5F3EF", border: "1.5px solid #E8E5DF" }}
              >
                <div
                  className="w-12 h-12 md:w-14 md:h-14 rounded-2xl flex items-center justify-center shrink-0"
                  style={{ background: ["#4F46E5", "#2563EB", "#D97706"][i], color: "#FFFFFF", fontWeight: 800, fontSize: 18 }}
                >
                  {String(i + 1).padStart(2, "0")}
                </div>
                <div className="pt-1">
                  <h3 className="text-base md:text-lg mb-1.5" style={{ fontWeight: 800, color: "#1A1A1A" }}>{s.title}</h3>
                  <p className="text-sm leading-relaxed" style={{ color: "#6B6B6B" }}>{s.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 비교 테이블 */}
      <section className="px-5 md:px-8 py-16 md:py-24" style={{ background: "#F5F3EF" }}>
        <div className="max-w-3xl mx-auto">
          <h2 className="text-2xl md:text-3xl text-center mb-3" style={{ fontWeight: 800, color: "#1A1A1A" }}>
            기존 서비스와 다른 점
          </h2>
          <p className="text-sm md:text-base text-center mb-10" style={{ color: "#6B6B6B" }}>
            듀오링고·스픽·케이크에는 없는 한국어 어순 매핑
          </p>
          <div className="rounded-2xl overflow-hidden" style={{ background: "#FFFFFF", border: "1.5px solid #E8E5DF" }}>
            <table className="w-full text-sm md:text-base">
              <thead>
                <tr style={{ background: "#E8E5DF" }}>
                  <th className="text-left py-4 px-4 md:px-6" style={{ fontWeight: 800, color: "#1A1A1A" }}>항목</th>
                  <th className="text-center py-4 px-4 md:px-6 text-sm" style={{ fontWeight: 700, color: "#6B6B6B" }}>기존 앱</th>
                  <th className="text-center py-4 px-4 md:px-6" style={{ fontWeight: 800, color: "#4F46E5" }}>우리</th>
                </tr>
              </thead>
              <tbody>
                {COMPARE_ROWS.map(([k, a, b], i) => (
                  <tr key={k} style={{ borderTop: i === 0 ? "none" : "1px solid #E8E5DF" }}>
                    <td className="py-4 px-4 md:px-6 text-sm md:text-base" style={{ color: "#1A1A1A", fontWeight: 700 }}>{k}</td>
                    <td className="py-4 px-4 md:px-6 text-center text-sm" style={{ color: "#B0B0B0" }}>{a}</td>
                    <td className="py-4 px-4 md:px-6 text-center text-sm md:text-base" style={{ color: "#1A1A1A", fontWeight: 700 }}>{b}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* 가격 */}
      <section className="px-5 md:px-8 py-16 md:py-24" style={{ background: "#FFFFFF" }}>
        <div className="max-w-3xl mx-auto">
          <h2 className="text-2xl md:text-3xl text-center mb-3" style={{ fontWeight: 800, color: "#1A1A1A" }}>
            먼저 무료로 써보세요
          </h2>
          <p className="text-sm md:text-base text-center mb-10" style={{ color: "#6B6B6B" }}>가입 없이 바로 학습 시작 가능</p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-6">
            <div
              className="rounded-2xl p-6 md:p-8"
              style={{ background: "#FFFFFF", border: "1.5px solid #E8E5DF" }}
            >
              <p className="text-xs uppercase tracking-widest mb-3" style={{ color: "#4F46E5", fontWeight: 800 }}>무료</p>
              <p className="text-3xl mb-1" style={{ color: "#1A1A1A", fontWeight: 800 }}>₩0</p>
              <p className="text-sm mb-5" style={{ color: "#6B6B6B" }}>지금 바로 사용 가능</p>
              <ul className="flex flex-col gap-2.5 text-sm">
                <Li>4개 언어 (영어·일본어·중국어·스페인어)</Li>
                <Li>레벨 1 (입문) 무제한 학습</Li>
                <Li>자동 단어장 + 시험 모드</Li>
                <Li>AI 실시간 문장 생성</Li>
              </ul>
            </div>
            <div
              className="rounded-2xl p-6 md:p-8 text-white relative"
              style={{ background: "#4F46E5" }}
            >
              <span
                className="absolute top-4 right-4 text-[10px] px-2 py-1 rounded"
                style={{ background: "#FFFFFF", color: "#4338CA", fontWeight: 800 }}
              >
                준비 중
              </span>
              <p className="text-xs uppercase tracking-widest mb-3" style={{ color: "rgba(255,255,255,0.7)", fontWeight: 800 }}>유료</p>
              <p className="text-3xl mb-1" style={{ fontWeight: 800 }}>월정액</p>
              <p className="text-sm mb-5" style={{ color: "rgba(255,255,255,0.85)" }}>가격 곧 공개</p>
              <ul className="flex flex-col gap-2.5 text-sm">
                <LiLight>레벨 1~5 전체 잠금 해제</LiLight>
                <LiLight>학습 이력 클라우드 저장</LiLight>
                <LiLight>발음 듣기 (TTS)</LiLight>
                <LiLight>주제별 심화 콘텐츠</LiLight>
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* 하단 CTA */}
      <section className="px-5 md:px-8 py-20 md:py-28 text-center" style={{ background: "#F5F3EF" }}>
        <div className="max-w-2xl mx-auto">
          <h2 className="text-2xl md:text-4xl mb-3 tracking-tight leading-tight" style={{ fontWeight: 800, color: "#1A1A1A" }}>
            오늘 5분으로 충분합니다
          </h2>
          <p className="text-sm md:text-base mb-8" style={{ color: "#6B6B6B" }}>
            지금 첫 문장을 풀어보세요. 무료입니다.
          </p>
          <button
            onClick={() => router.push("/start")}
            className="text-base md:text-lg px-12 py-4 rounded-xl"
            style={{ background: "#4F46E5", color: "#FFFFFF", fontWeight: 800 }}
          >
            무료로 시작하기
          </button>
          <p className="text-xs mt-4" style={{ color: "#6B6B6B" }}>가입 없이 1분 안에 시작</p>
        </div>
      </section>

      {/* 푸터 */}
      <footer className="px-5 md:px-8 py-8 text-center text-sm border-t" style={{ borderColor: "#E8E5DF", color: "#B0B0B0" }}>
        © 2026 나만의 외국어 · 한국어 어순 학습 SaaS
      </footer>
    </div>
  );
}

function Li({ children }: { children: React.ReactNode }) {
  return (
    <li className="flex items-start gap-2">
      <span style={{ color: "#059669", fontWeight: 800 }}>✓</span>
      <span style={{ color: "#1A1A1A" }}>{children}</span>
    </li>
  );
}

function LiLight({ children }: { children: React.ReactNode }) {
  return (
    <li className="flex items-start gap-2">
      <span style={{ color: "#FFFFFF", fontWeight: 800 }}>✓</span>
      <span>{children}</span>
    </li>
  );
}

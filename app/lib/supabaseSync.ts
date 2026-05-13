import { createClient } from "./supabase";
import type { SessionRecord } from "./history";
import type { VocabEntry } from "./types";

export async function getCurrentUser() {
  const supabase = createClient();
  const { data } = await supabase.auth.getUser();
  return data.user ?? null;
}

export async function syncSessionToSupabase(session: SessionRecord) {
  const user = await getCurrentUser();
  if (!user) return;
  const supabase = createClient();
  await supabase.from("user_sessions").upsert({
    id: session.id,
    user_id: user.id,
    lang: session.lang,
    level: session.level,
    situation: session.situation,
    completed_at: session.completedAt,
    phrases: session.phrases,
  });
}

export async function loadSessionsFromSupabase(): Promise<SessionRecord[]> {
  const supabase = createClient();
  const { data } = await supabase
    .from("user_sessions")
    .select("*")
    .order("completed_at", { ascending: false })
    .limit(100);

  if (!data) return [];
  return data.map((row) => ({
    id: row.id,
    lang: row.lang,
    level: row.level,
    situation: row.situation,
    completedAt: row.completed_at,
    phrases: row.phrases,
  }));
}

export async function upsertVocabToSupabase(item: VocabEntry) {
  const user = await getCurrentUser();
  if (!user) return;
  const supabase = createClient();
  await supabase.from("user_vocab").upsert(
    {
      user_id: user.id,
      ko: item.ko,
      target: item.target,
      lang: item.lang,
      added_at: item.addedAt,
      review_count: item.reviewCount,
    },
    { onConflict: "user_id,ko,target,lang" }
  );
}

export async function removeVocabFromSupabase(ko: string, target: string, lang: string) {
  const user = await getCurrentUser();
  if (!user) return;
  const supabase = createClient();
  await supabase
    .from("user_vocab")
    .delete()
    .eq("user_id", user.id)
    .eq("ko", ko)
    .eq("target", target)
    .eq("lang", lang);
}

export async function loadVocabFromSupabase(): Promise<VocabEntry[]> {
  const supabase = createClient();
  const { data } = await supabase
    .from("user_vocab")
    .select("*")
    .order("added_at", { ascending: false });

  if (!data) return [];
  return data.map((row) => ({
    ko: row.ko,
    target: row.target,
    lang: row.lang,
    addedAt: row.added_at,
    reviewCount: row.review_count,
  }));
}

/** 첫 로그인 시 localStorage 데이터를 Supabase로 마이그레이션 */
export async function migrateLocalToSupabase() {
  const user = await getCurrentUser();
  if (!user) return;

  const { loadHistory } = await import("./history");
  const { loadVocab } = await import("./vocab");

  const history = loadHistory();
  for (const session of history) {
    await syncSessionToSupabase(session);
  }

  const vocab = loadVocab();
  for (const item of vocab) {
    await upsertVocabToSupabase(item);
  }
}

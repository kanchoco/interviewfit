import "server-only";
import { tx } from "@/lib/db/file-repository";
import { fromAnswer, fromExperience, fromSession } from "@/lib/db/supabase-mappers";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import type { DemoRecords } from "./fixture";

/**
 * 시드 전용 쓰기. 결정적 ID로 upsert하므로 여러 번 실행해도 중복이 생기지 않는다.
 * 삭제는 해당 계정(userId)의 샘플 행(is_sample)만 대상으로 한다.
 */
export interface DemoSeedStore {
  readonly kind: "file" | "supabase";
  upsert(userId: string, r: DemoRecords): Promise<void>;
  deleteSamples(userId: string): Promise<{ sessions: number; experiences: number }>;
}

export const fileDemoStore: DemoSeedStore = {
  kind: "file",
  upsert: (userId, r) =>
    tx((t) => {
      const put = <T extends { id: string }>(list: T[], rows: T[]) => {
        for (const row of rows) {
          const i = list.findIndex((x) => x.id === row.id);
          if (i >= 0) list[i] = row;
          else list.push(row);
        }
      };
      const p = t.profiles.find((x) => x.userId === userId);
      if (p) Object.assign(p, r.profile, { updatedAt: new Date().toISOString() });
      else t.profiles.push({ userId, ...r.profile, updatedAt: new Date().toISOString() });
      put(t.experiences, r.experiences);
      put(t.sessions, r.sessions);
      put(t.answers, r.answers);
      put(t.evaluations, r.evaluations);
    }),
  deleteSamples: (userId) =>
    tx((t) => {
      const sessionIds = new Set(t.sessions.filter((s) => s.userId === userId && s.isSample).map((s) => s.id));
      // 샘플 세션에 딸린 답변(샘플 세션에서 다시 답한 기록 포함)과 그 평가
      const answerIds = new Set(t.answers.filter((a) => a.userId === userId && (a.isSample || sessionIds.has(a.sessionId))).map((a) => a.id));
      const before = { s: t.sessions.length, e: t.experiences.length };
      t.evaluations = t.evaluations.filter((e) => !(e.userId === userId && answerIds.has(e.answerId)));
      t.answers = t.answers.filter((a) => !answerIds.has(a.id));
      t.sessions = t.sessions.filter((s) => !sessionIds.has(s.id));
      t.experiences = t.experiences.filter((e) => !(e.userId === userId && e.isSample));
      return { sessions: before.s - t.sessions.length, experiences: before.e - t.experiences.length };
    }),
};

export const supabaseDemoStore: DemoSeedStore = {
  kind: "supabase",
  async upsert(userId, r) {
    const db = getSupabaseAdmin();
    const run = async (what: string, p: PromiseLike<{ error: { message: string; code?: string } | null }>) => {
      const { error } = await p;
      if (error) throw new Error(`[supabase] seed ${what}: ${error.code ?? ""} ${error.message}`);
    };
    await run("profile", db.from("profiles").upsert({ user_id: userId, display_name: r.profile.displayName, target_airline_id: r.profile.targetAirlineId, updated_at: new Date().toISOString() }, { onConflict: "user_id" }));
    await run("experiences", db.from("experiences").upsert(r.experiences.map(fromExperience), { onConflict: "id" }));
    await run("sessions", db.from("interview_sessions").upsert(r.sessions.map(fromSession), { onConflict: "id" }));
    const answers = [...r.answers].sort((a, b) => a.attempt - b.attempt || a.submittedAt.localeCompare(b.submittedAt));
    await run("answers", db.from("answers").upsert(answers.map(fromAnswer), { onConflict: "id" }));
    await run(
      "evaluations",
      db.from("evaluations").upsert(
        r.evaluations.map((e) => ({ id: e.id, answer_id: e.answerId, user_id: e.userId, rubric_version: e.rubricVersion, model_version: e.modelVersion, result: e.result, created_at: e.createdAt })),
        { onConflict: "id" },
      ),
    );
  },
  async deleteSamples(userId) {
    const db = getSupabaseAdmin();
    // 세션 삭제 시 answers·evaluations는 cascade (샘플 세션에서 다시 답한 기록 포함)
    const s = await db.from("interview_sessions").delete().eq("user_id", userId).eq("is_sample", true).select("id");
    if (s.error) throw new Error(`[supabase] delete sample sessions: ${s.error.message}`);
    const a = await db.from("answers").delete().eq("user_id", userId).eq("is_sample", true);
    if (a.error) throw new Error(`[supabase] delete sample answers: ${a.error.message}`);
    const e = await db.from("experiences").delete().eq("user_id", userId).eq("is_sample", true).select("id");
    if (e.error) throw new Error(`[supabase] delete sample experiences: ${e.error.message}`);
    return { sessions: s.data?.length ?? 0, experiences: e.data?.length ?? 0 };
  },
};

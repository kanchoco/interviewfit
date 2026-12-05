import "server-only";
import type { PostgrestError } from "@supabase/supabase-js";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import {
  answerPatch,
  fromAnswer,
  fromSession,
  toAnswer,
  toConsent,
  toEvaluation,
  toExperience,
  toProfile,
  toSession,
  type AnswerRow,
  type ConsentRow,
  type EvaluationRow,
  type ExperienceRow,
  type ProfileRow,
  type SessionRow,
} from "./supabase-mappers";
import type { Repository } from "./types";

/**
 * Supabase(Postgres) 저장소. 모든 쿼리에 user_id 조건을 걸어 소유권을 제한한다.
 * (service role 키는 RLS를 우회하므로 소유권 조건은 여기서 반드시 지킨다)
 */
const db = () => getSupabaseAdmin();

function check(error: PostgrestError | null, what: string) {
  if (error) throw new Error(`[supabase] ${what}: ${error.code ?? ""} ${error.message}`);
}

const now = () => new Date().toISOString();

export const supabaseRepository: Repository = {
  kind: "supabase",

  async getProfile(userId) {
    const { data, error } = await db().from("profiles").select("*").eq("user_id", userId).maybeSingle<ProfileRow>();
    check(error, "getProfile");
    return data ? toProfile(data) : null;
  },

  async upsertProfile(userId, patch) {
    const row: Partial<ProfileRow> & { user_id: string } = { user_id: userId, updated_at: now() };
    if (patch.displayName !== undefined) row.display_name = patch.displayName;
    if (patch.targetAirlineId !== undefined) row.target_airline_id = patch.targetAirlineId;
    const { data, error } = await db().from("profiles").upsert(row, { onConflict: "user_id" }).select("*").single<ProfileRow>();
    check(error, "upsertProfile");
    return toProfile(data!);
  },

  async listExperiences(userId) {
    const { data, error } = await db().from("experiences").select("*").eq("user_id", userId).order("updated_at", { ascending: false });
    check(error, "listExperiences");
    return (data as ExperienceRow[]).map(toExperience);
  },

  async getExperience(userId, id) {
    if (!isUuid(id)) return null;
    const { data, error } = await db().from("experiences").select("*").eq("user_id", userId).eq("id", id).maybeSingle<ExperienceRow>();
    check(error, "getExperience");
    return data ? toExperience(data) : null;
  },

  async createExperience(userId, input) {
    const { data, error } = await db()
      .from("experiences")
      .insert({ user_id: userId, ...input, created_at: now(), updated_at: now() })
      .select("*")
      .single<ExperienceRow>();
    check(error, "createExperience");
    return toExperience(data!);
  },

  async updateExperience(userId, id, input) {
    if (!isUuid(id)) return null;
    const { data, error } = await db()
      .from("experiences")
      .update({ ...input, updated_at: now() })
      .eq("user_id", userId)
      .eq("id", id)
      .select("*")
      .maybeSingle<ExperienceRow>();
    check(error, "updateExperience");
    return data ? toExperience(data) : null;
  },

  async deleteExperience(userId, id) {
    if (!isUuid(id)) return false;
    const { data, error } = await db().from("experiences").delete().eq("user_id", userId).eq("id", id).select("id");
    check(error, "deleteExperience");
    return (data ?? []).length > 0;
  },

  async createSession(s) {
    const { data, error } = await db().from("interview_sessions").insert(fromSession(s)).select("*").single<SessionRow>();
    check(error, "createSession");
    return toSession(data!);
  },

  async getSession(userId, id) {
    if (!isUuid(id)) return null;
    const { data, error } = await db().from("interview_sessions").select("*").eq("user_id", userId).eq("id", id).maybeSingle<SessionRow>();
    check(error, "getSession");
    return data ? toSession(data) : null;
  },

  async listSessions(userId) {
    const { data, error } = await db().from("interview_sessions").select("*").eq("user_id", userId).order("created_at", { ascending: false });
    check(error, "listSessions");
    return (data as SessionRow[]).map(toSession);
  },

  async updateSession(userId, id, patch) {
    if (!isUuid(id)) return null;
    const row: Partial<SessionRow> = {};
    if (patch.status !== undefined) row.status = patch.status;
    if (patch.completedAt !== undefined) row.completed_at = patch.completedAt;
    if (patch.questions !== undefined) row.questions = patch.questions;
    const { data, error } = await db().from("interview_sessions").update(row).eq("user_id", userId).eq("id", id).select("*").maybeSingle<SessionRow>();
    check(error, "updateSession");
    return data ? toSession(data) : null;
  },

  async listAnswers(userId, filter) {
    let q = db().from("answers").select("*").eq("user_id", userId);
    if (filter?.sessionId) {
      if (!isUuid(filter.sessionId)) return [];
      q = q.eq("session_id", filter.sessionId);
    }
    const { data, error } = await q.order("submitted_at", { ascending: true });
    check(error, "listAnswers");
    return (data as AnswerRow[]).map(toAnswer);
  },

  async getAnswer(userId, id) {
    if (!isUuid(id)) return null;
    const { data, error } = await db().from("answers").select("*").eq("user_id", userId).eq("id", id).maybeSingle<AnswerRow>();
    check(error, "getAnswer");
    return data ? toAnswer(data) : null;
  },

  async findAnswerByIdempotencyKey(userId, key) {
    const { data, error } = await db().from("answers").select("*").eq("user_id", userId).eq("idempotency_key", key).maybeSingle<AnswerRow>();
    check(error, "findAnswerByIdempotencyKey");
    return data ? toAnswer(data) : null;
  },

  async createAnswer(a) {
    const { data, error } = await db().from("answers").insert(fromAnswer(a)).select("*").single<AnswerRow>();
    // 동시 중복 제출: unique(user_id, idempotency_key) 위반이면 기존 행 반환
    if (error?.code === "23505") {
      const existing = await supabaseRepository.findAnswerByIdempotencyKey(a.userId, a.idempotencyKey);
      if (existing) return existing;
    }
    check(error, "createAnswer");
    return toAnswer(data!);
  },

  async updateAnswer(userId, id, patch) {
    if (!isUuid(id)) return null;
    const { data, error } = await db().from("answers").update(answerPatch(patch)).eq("user_id", userId).eq("id", id).select("*").maybeSingle<AnswerRow>();
    check(error, "updateAnswer");
    return data ? toAnswer(data) : null;
  },

  async saveEvaluation(r) {
    const row: EvaluationRow = {
      id: r.id,
      answer_id: r.answerId,
      user_id: r.userId,
      rubric_version: r.rubricVersion,
      model_version: r.modelVersion,
      result: r.result,
      created_at: r.createdAt,
    };
    const { data, error } = await db().from("evaluations").insert(row).select("*").single<EvaluationRow>();
    check(error, "saveEvaluation");
    return toEvaluation(data!);
  },

  async listEvaluations(userId) {
    const { data, error } = await db().from("evaluations").select("*").eq("user_id", userId).order("created_at", { ascending: true });
    check(error, "listEvaluations");
    return (data as EvaluationRow[]).map(toEvaluation);
  },

  async listConsents(userId) {
    const { data, error } = await db().from("consents").select("*").eq("user_id", userId);
    check(error, "listConsents");
    return (data as ConsentRow[]).map(toConsent);
  },

  async setConsent(userId, purpose, granted, version) {
    const row: ConsentRow = granted
      ? { user_id: userId, purpose, version, granted_at: now(), revoked_at: null }
      : { user_id: userId, purpose, version, granted_at: now(), revoked_at: now() };
    if (!granted) {
      // 기존 동의 시각은 유지하고 철회 시각만 기록
      const { data: cur } = await db().from("consents").select("*").eq("user_id", userId).eq("purpose", purpose).maybeSingle<ConsentRow>();
      if (cur) row.granted_at = cur.granted_at;
    }
    const { data, error } = await db().from("consents").upsert(row, { onConflict: "user_id,purpose" }).select("*").single<ConsentRow>();
    check(error, "setConsent");
    return toConsent(data!);
  },

  async deleteAllUserData(userId) {
    // answers·evaluations는 세션 삭제 시 cascade, 그래도 user_id 기준으로 모두 정리
    for (const table of ["evaluations", "answers", "interview_sessions", "experiences", "consents", "profiles"]) {
      const { error } = await db().from(table).delete().eq("user_id", userId);
      check(error, `deleteAllUserData:${table}`);
    }
  },
};

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
/** uuid 컬럼에 잘못된 값을 넣으면 DB 오류(22P02)가 나므로 미리 걸러 404로 처리 */
function isUuid(v: string): boolean {
  return UUID_RE.test(v);
}

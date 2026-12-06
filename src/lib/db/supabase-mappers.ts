/**
 * DB 행(snake_case) ↔ 도메인 객체(camelCase) 변환. 순수 함수라 단위 테스트한다.
 */
import type { EvaluationResult } from "@/domain/evaluation";
import type { Answer, InterviewSession, SessionQuestion } from "@/domain/interview";
import type { Experience } from "@/domain/experience";
import type { Consent, ConsentPurpose, EvaluationRecord, Profile } from "./types";

export type ProfileRow = { user_id: string; display_name: string | null; target_airline_id: string | null; updated_at: string };
export type ExperienceRow = {
  id: string;
  user_id: string;
  title: string;
  tags: string[] | null;
  situation: string;
  task: string;
  action: string;
  result: string;
  lesson: string;
  created_at: string;
  updated_at: string;
  is_sample?: boolean;
};
export type SessionRow = {
  id: string;
  user_id: string;
  airline_id: string;
  type: InterviewSession["type"];
  mode: InterviewSession["mode"];
  input_mode: InterviewSession["inputMode"];
  experience_ids: string[] | null;
  questions: SessionQuestion[] | null;
  status: InterviewSession["status"];
  created_at: string;
  completed_at: string | null;
  is_sample?: boolean;
};
export type AnswerRow = {
  id: string;
  session_id: string;
  user_id: string;
  question_id: string;
  attempt: number;
  parent_answer_id: string | null;
  mode: Answer["mode"];
  active_ms: number | null;
  duration_source: Answer["durationSource"];
  submitted_at: string;
  audio_key: string | null;
  audio_mime: string | null;
  transcript: string | null;
  transcript_source: Answer["transcriptSource"];
  segments: Answer["segments"];
  status: Answer["status"];
  error: string | null;
  idempotency_key: string;
  is_sample?: boolean;
};
export type EvaluationRow = {
  id: string;
  answer_id: string;
  user_id: string;
  rubric_version: string;
  model_version: string;
  result: EvaluationResult;
  created_at: string;
};
export type ConsentRow = { user_id: string; purpose: ConsentPurpose; version: string; granted_at: string; revoked_at: string | null };

/** Postgres timestamptz 문자열을 ISO(UTC, Z)로 통일해 문자열 비교·정렬이 일관되도록 */
export const iso = (v: string | null): string | null => (v ? new Date(v).toISOString() : null);

export const toProfile = (r: ProfileRow): Profile => ({
  userId: r.user_id,
  displayName: r.display_name,
  targetAirlineId: r.target_airline_id,
  updatedAt: iso(r.updated_at)!,
});

export const toExperience = (r: ExperienceRow): Experience => ({
  id: r.id,
  userId: r.user_id,
  title: r.title,
  tags: r.tags ?? [],
  situation: r.situation,
  task: r.task,
  action: r.action,
  result: r.result,
  lesson: r.lesson,
  createdAt: iso(r.created_at)!,
  updatedAt: iso(r.updated_at)!,
  isSample: r.is_sample ?? false,
});

export const fromExperience = (e: Experience): ExperienceRow => ({
  id: e.id,
  user_id: e.userId,
  title: e.title,
  tags: e.tags,
  situation: e.situation,
  task: e.task,
  action: e.action,
  result: e.result,
  lesson: e.lesson,
  created_at: e.createdAt,
  updated_at: e.updatedAt,
  is_sample: e.isSample ?? false,
});

export const toSession = (r: SessionRow): InterviewSession => ({
  id: r.id,
  userId: r.user_id,
  airlineId: r.airline_id,
  type: r.type,
  mode: r.mode,
  inputMode: r.input_mode,
  experienceIds: r.experience_ids ?? [],
  questions: Array.isArray(r.questions) ? r.questions : [],
  status: r.status,
  createdAt: iso(r.created_at)!,
  completedAt: iso(r.completed_at),
  isSample: r.is_sample ?? false,
});

export const fromSession = (s: InterviewSession): SessionRow => ({
  id: s.id,
  user_id: s.userId,
  airline_id: s.airlineId,
  type: s.type,
  mode: s.mode,
  input_mode: s.inputMode,
  experience_ids: s.experienceIds,
  questions: s.questions,
  status: s.status,
  created_at: s.createdAt,
  completed_at: s.completedAt,
  is_sample: s.isSample ?? false,
});

export const toAnswer = (r: AnswerRow): Answer => ({
  id: r.id,
  sessionId: r.session_id,
  userId: r.user_id,
  questionId: r.question_id,
  attempt: r.attempt,
  parentAnswerId: r.parent_answer_id,
  mode: r.mode,
  activeMs: r.active_ms,
  durationSource: r.duration_source,
  submittedAt: iso(r.submitted_at)!,
  audioKey: r.audio_key,
  audioMime: r.audio_mime,
  transcript: r.transcript,
  transcriptSource: r.transcript_source,
  segments: r.segments,
  status: r.status,
  error: r.error,
  idempotencyKey: r.idempotency_key,
  isSample: r.is_sample ?? false,
});

const answerColumns: Record<keyof Omit<Answer, "id" | "userId" | "sessionId">, keyof AnswerRow> = {
  questionId: "question_id",
  attempt: "attempt",
  parentAnswerId: "parent_answer_id",
  mode: "mode",
  activeMs: "active_ms",
  durationSource: "duration_source",
  submittedAt: "submitted_at",
  audioKey: "audio_key",
  audioMime: "audio_mime",
  transcript: "transcript",
  transcriptSource: "transcript_source",
  segments: "segments",
  status: "status",
  error: "error",
  idempotencyKey: "idempotency_key",
  isSample: "is_sample",
};

export const fromAnswer = (a: Answer): AnswerRow => ({
  id: a.id,
  session_id: a.sessionId,
  user_id: a.userId,
  ...(Object.fromEntries(Object.entries(answerColumns).map(([k, col]) => [col, a[k as keyof Answer]])) as Omit<AnswerRow, "id" | "session_id" | "user_id">),
});

/** 부분 수정: 소유자·세션·ID는 바꾸지 않는다 */
export function answerPatch(p: Partial<Answer>): Partial<AnswerRow> {
  const out: Record<string, unknown> = {};
  for (const [k, col] of Object.entries(answerColumns)) {
    if (k in p) out[col] = p[k as keyof Answer];
  }
  return out as Partial<AnswerRow>;
}

export const toEvaluation = (r: EvaluationRow): EvaluationRecord => ({
  id: r.id,
  answerId: r.answer_id,
  userId: r.user_id,
  rubricVersion: r.rubric_version,
  modelVersion: r.model_version,
  result: r.result,
  createdAt: iso(r.created_at)!,
});

export const toConsent = (r: ConsentRow): Consent => ({
  userId: r.user_id,
  purpose: r.purpose,
  version: r.version,
  grantedAt: iso(r.granted_at)!,
  revokedAt: iso(r.revoked_at),
});

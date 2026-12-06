/**
 * 발표용 합성 샘플(seed/demo-fixture.json) → 기존 도메인 모델 변환. 순수 함수라 시드 스크립트와 단위 테스트가 함께 쓴다.
 *
 * - fixture의 고정 ID는 "demo-fixture" 네임스페이스 + 실제 계정 ID로 결정적 UUID를 만든다 (재실행해도 같은 ID → 중복 없음)
 * - 날짜는 anchorDate와 실행일(KST)의 날짜 차이만큼 세션·답변·평가 시각을 함께 옮긴다. 순서를 유지하고 미래 시각은 만들지 않는다.
 * - 샘플은 isSample=true, 답변 시간 출처는 synthetic_fixture, 음원 없음, 평가 모델은 fixture-not-ai (AI 평가 아님)
 */
import { createHash } from "crypto";
import type { EvaluationResult, Habit, HabitKind } from "@/domain/evaluation";
import { locateQuote } from "@/domain/evaluation";
import type { Experience } from "@/domain/experience";
import type { Answer, InterviewSession, SessionQuestion } from "@/domain/interview";
import { weeklyVoiceDuration } from "@/domain/metrics";
import type { InterviewType } from "@/config/interview-policy";
import type { EvaluationRecord, Profile } from "@/lib/db/types";

/* ───────── fixture JSON 형태 ───────── */
export type FixtureEvidence = { quote: string; startChar?: number; endChar?: number };
export type DemoFixture = {
  schemaVersion: number;
  description: string;
  anchorDate: string;
  timezone: string;
  profile: { username: string; email: string; displayName: string; targetAirlineId: string; isDemo: boolean };
  experiences: { id: string; title: string; tags: string[]; s: string; t: string; a: string; r: string; lesson: string }[];
  questions: { id: string; category: string; text: string; source: string; experienceId?: string }[];
  sessions: { id: string; airlineId: string; mode: string; status: string; createdAt: string; questionIds: string[] }[];
  answers: {
    id: string;
    sessionId: string;
    questionId: string;
    parentAnswerId: string | null;
    attempt: number;
    mode: string;
    activeMs: number;
    submittedAt: string;
    transcript: string;
    experienceIds: string[];
  }[];
  evaluations: {
    id: string;
    answerId: string;
    rubricVersion: string;
    modelVersion: string;
    evaluatedAt: string;
    totalScore: number;
    dimensions: { key: string; score: number; reason: string; evidence: FixtureEvidence[] }[];
    strengths: { quote: string; comment: string }[];
    improvements: { quote: string; comment: string }[];
    habits: { kind: string; quote: string; suggestion: string; confidence: number }[];
    revisionExample: string;
    limitations: string[];
  }[];
};

export type ExpectedSummary = {
  sessions: number;
  answers: number;
  evaluations: number;
  experiences: number;
  questions: number;
  weeklyActiveSecondsAtAnchor: number;
  weeklyAnswersAtAnchor: number;
  allActiveSeconds: number;
  repeatAnswers: number;
};

/* ───────── ID / 날짜 ───────── */
const NAMESPACE = "interviewfit:demo-fixture:v1";

/** 이름 기반 UUID (v5 형식, SHA-1). 같은 계정·같은 fixture ID면 항상 같은 값 */
export function demoUuid(userId: string, fixtureId: string): string {
  const h = createHash("sha1").update(`${NAMESPACE}:${userId}:${fixtureId}`).digest();
  h[6] = (h[6] & 0x0f) | 0x50;
  h[8] = (h[8] & 0x3f) | 0x80;
  const x = h.subarray(0, 16).toString("hex");
  return `${x.slice(0, 8)}-${x.slice(8, 12)}-${x.slice(12, 16)}-${x.slice(16, 20)}-${x.slice(20, 32)}`;
}

const DAY = 24 * 60 * 60 * 1000;
const KST = 9 * 60 * 60 * 1000;
export const kstDate = (d: Date) => new Date(d.getTime() + KST).toISOString().slice(0, 10);
const dateDiffDays = (from: string, to: string) => Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / DAY);

/**
 * 시각 이동량. 날짜 차이(일)만큼 옮기고, 그래도 가장 늦은 기록이 지금보다 뒤라면(같은 날 오전 실행 등)
 * 모든 기록을 같은 양만큼 더 당겨 가장 늦은 기록이 지금보다 1분 앞에 오도록 한다.
 */
export function computeShift(fx: DemoFixture, now: Date): { dayShift: number; shiftMs: number } {
  const dayShift = dateDiffDays(fx.anchorDate, kstDate(now));
  let shiftMs = dayShift * DAY;
  const latest = Math.max(
    ...fx.sessions.map((s) => Date.parse(s.createdAt)),
    ...fx.answers.map((a) => Date.parse(a.submittedAt)),
    ...fx.evaluations.map((e) => Date.parse(e.evaluatedAt)),
  );
  const overflow = latest + shiftMs - (now.getTime() - 60_000);
  if (overflow > 0) shiftMs -= overflow;
  return { dayShift, shiftMs };
}

/* ───────── 변환 ───────── */
const typeMap: Record<string, InterviewType> = { basic: "basic", advanced: "advanced", personalized: "custom", custom: "custom" };
const habitKindMap: Record<string, HabitKind> = { 습관어: "filler", "장황한 표현": "connector", "장황한 연결 표현": "connector", "불필요한 반복": "repetition", 반복: "repetition" };
const confidence = (v: number): Habit["confidence"] => (v >= 0.8 ? "high" : v >= 0.5 ? "medium" : "low");
const clip = (s: string, n: number) => (s.length > n ? `${s.slice(0, n)}…` : s);
const withQuote = (comment: string, quote: string) => (quote ? `${comment} (근거: “${clip(quote, 40)}”)` : comment);

export const SAMPLE_RUBRIC_LABEL = "공통 모의 기준(demo-common-v1)";
export const SAMPLE_MODEL_VERSION = "fixture-not-ai";

export type DemoRecords = {
  profile: Pick<Profile, "displayName" | "targetAirlineId">;
  experiences: Experience[];
  sessions: InterviewSession[];
  answers: Answer[];
  evaluations: EvaluationRecord[];
  dayShift: number;
  shiftMs: number;
};

export function buildDemoRecords(fx: DemoFixture, userId: string, now: Date = new Date()): DemoRecords {
  const { dayShift, shiftMs } = computeShift(fx, now);
  const at = (iso: string) => new Date(Date.parse(iso) + shiftMs).toISOString();
  const id = (fixtureId: string) => demoUuid(userId, fixtureId);
  const questionById = new Map(fx.questions.map((q) => [q.id, q]));

  const firstSessionAt = Math.min(...fx.sessions.map((s) => Date.parse(s.createdAt))) + shiftMs;
  const experiences: Experience[] = fx.experiences.map((e, i) => {
    const t = new Date(firstSessionAt - DAY + i * 60_000).toISOString();
    return {
      id: id(e.id),
      userId,
      title: e.title,
      tags: e.tags,
      situation: e.s,
      task: e.t,
      action: e.a,
      result: e.r,
      lesson: e.lesson,
      createdAt: t,
      updatedAt: t,
      isSample: true,
    };
  });

  const answersBySession = new Map<string, DemoFixture["answers"]>();
  for (const a of fx.answers) answersBySession.set(a.sessionId, [...(answersBySession.get(a.sessionId) ?? []), a]);
  const evalByAnswer = new Map(fx.evaluations.map((e) => [e.answerId, e]));

  const sessions: InterviewSession[] = fx.sessions.map((s) => {
    const own = answersBySession.get(s.id) ?? [];
    const lastEval = Math.max(...own.map((a) => Date.parse(evalByAnswer.get(a.id)?.evaluatedAt ?? a.submittedAt)));
    const questions: SessionQuestion[] = s.questionIds.map((qid) => {
      const q = questionById.get(qid);
      if (!q) throw new Error(`fixture 질문을 찾을 수 없어요: ${qid}`);
      return { questionId: qid, parentQuestionId: null, snapshot: { text: q.text, categoryLabel: q.category, source: q.source.replace(/^가상\s*/, "") } };
    });
    return {
      id: id(s.id),
      userId,
      airlineId: s.airlineId,
      type: typeMap[s.mode] ?? "basic",
      mode: "mock",
      inputMode: "voice",
      experienceIds: [...new Set(own.flatMap((a) => a.experienceIds))].map(id),
      questions,
      status: s.status === "completed" ? "completed" : "in_progress",
      createdAt: at(s.createdAt),
      completedAt: s.status === "completed" && own.length ? new Date(lastEval + shiftMs).toISOString() : null,
      isSample: true,
    };
  });

  const answers: Answer[] = fx.answers.map((a) => ({
    id: id(a.id),
    sessionId: id(a.sessionId),
    userId,
    questionId: a.questionId,
    attempt: a.attempt,
    parentAnswerId: a.parentAnswerId ? id(a.parentAnswerId) : null,
    mode: a.mode === "text" ? "text" : "voice",
    activeMs: a.mode === "text" ? null : a.activeMs,
    durationSource: a.mode === "text" ? null : "synthetic_fixture",
    submittedAt: at(a.submittedAt),
    audioKey: null,
    audioMime: null,
    transcript: a.transcript,
    transcriptSource: null,
    segments: null,
    status: "answered",
    error: null,
    idempotencyKey: `demo-fixture-${a.id}`,
    isSample: true,
  }));
  const transcriptOf = new Map(fx.answers.map((a) => [a.id, a.transcript]));

  const evaluations: EvaluationRecord[] = fx.evaluations.map((e) => {
    const transcript = transcriptOf.get(e.answerId) ?? "";
    const habits: Habit[] = e.habits.flatMap((h) => {
      const loc = locateQuote(transcript, h.quote);
      if (!loc) return [];
      return [{ kind: habitKindMap[h.kind] ?? "filler", quote: loc.quote, startChar: loc.startChar, suggestion: h.suggestion, confidence: confidence(h.confidence) }];
    });
    const result: EvaluationResult = {
      rubricVersion: e.rubricVersion,
      modelVersion: e.modelVersion,
      evaluatedAt: at(e.evaluatedAt),
      dimensions: e.dimensions
        .filter((d): d is typeof d & { key: "structure" | "content" | "delivery" } => d.key === "structure" || d.key === "content" || d.key === "delivery")
        .map((d) => ({
          key: d.key,
          score: Number.isFinite(d.score) && d.score >= 0 && d.score <= 100 ? Math.round(d.score) : null,
          reason: d.reason,
          evidence: d.evidence.flatMap((ev) => {
            const loc = locateQuote(transcript, ev.quote);
            return loc ? [loc] : [];
          }),
        })),
      strengths: e.strengths.map((x) => withQuote(x.comment, x.quote)),
      improvements: e.improvements.map((x) => withQuote(x.comment, x.quote)),
      habits,
      revisionExample: e.revisionExample || null,
      limitations: ["공통 모의 기준으로 평가한 연습용 피드백이에요. 합격 여부를 판단하지 않아요."],
      expertReview: "not_requested",
    };
    return {
      id: id(e.id),
      answerId: id(e.answerId),
      userId,
      rubricVersion: e.rubricVersion,
      modelVersion: e.modelVersion,
      result,
      createdAt: result.evaluatedAt,
    };
  });

  return {
    profile: { displayName: fx.profile.displayName, targetAirlineId: fx.profile.targetAirlineId },
    experiences,
    sessions,
    answers,
    evaluations,
    dayShift,
    shiftMs,
  };
}

/* ───────── 검산 ───────── */
export type DemoSummary = {
  sessions: number;
  answers: number;
  evaluations: number;
  experiences: number;
  questions: number;
  repeatAnswers: number;
  allActiveSeconds: number;
  weeklyActiveSeconds: number;
  weeklyAnswers: number;
};

/** 저장된(또는 저장할) 기록으로 다시 계산한 요약. 주간 시간은 metrics.weeklyVoiceDuration과 같은 규칙 */
export function summarize(r: Pick<DemoRecords, "sessions" | "answers" | "evaluations" | "experiences">, now: Date): DemoSummary {
  const weekly = weeklyVoiceDuration(r.answers, now);
  return {
    sessions: r.sessions.length,
    answers: r.answers.length,
    evaluations: r.evaluations.length,
    experiences: r.experiences.length,
    questions: new Set(r.sessions.flatMap((s) => s.questions.map((q) => q.questionId))).size,
    repeatAnswers: r.answers.filter((a) => a.parentAnswerId).length,
    allActiveSeconds: Math.round(r.answers.reduce((sum, a) => sum + (a.activeMs ?? 0), 0) / 1000),
    weeklyActiveSeconds: Math.round(weekly.currentMs / 1000),
    weeklyAnswers: weekly.answerCount,
  };
}

/** 기대값과 비교. 날짜를 옮긴 경우(dayShift≠0) 주간 수치는 다시 계산한 값을 그대로 보고하고 비교하지 않는다 */
export function compareSummary(actual: DemoSummary, expected: ExpectedSummary, dayShift: number): string[] {
  const issues: string[] = [];
  const eq = (label: string, a: number, b: number) => {
    if (a !== b) issues.push(`${label}: 기대 ${b}, 실제 ${a}`);
  };
  eq("sessions", actual.sessions, expected.sessions);
  eq("answers", actual.answers, expected.answers);
  eq("evaluations", actual.evaluations, expected.evaluations);
  eq("experiences", actual.experiences, expected.experiences);
  eq("questions", actual.questions, expected.questions);
  eq("repeatAnswers", actual.repeatAnswers, expected.repeatAnswers);
  eq("allActiveSeconds", actual.allActiveSeconds, expected.allActiveSeconds);
  if (dayShift === 0) {
    eq("weeklyActiveSecondsAtAnchor", actual.weeklyActiveSeconds, expected.weeklyActiveSecondsAtAnchor);
    eq("weeklyAnswersAtAnchor", actual.weeklyAnswers, expected.weeklyAnswersAtAnchor);
  }
  return issues;
}

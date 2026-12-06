import { currentRubric } from "@/content/rubrics";
import { countedHabits, totalScore, type EvaluationResult } from "./evaluation";
import { hasMeasuredAudio, type Answer } from "./interview";
import { average, classifyAnswerDuration, countSpokenChars, kstDateKey, type DurationClass } from "./metrics";

/**
 * 대시보드·반복 훈련·성장 리포트가 공유하는 집계. 실제 기록만 사용하며, 표본이 부족하면 null/빈 값.
 * 학습 지표일 뿐 합격 확률이 아니다.
 */
export type AnswerWithEval = { answer: Answer; evaluation: EvaluationResult | null };

export function joinEvaluations(answers: Answer[], evals: { answerId: string; result: EvaluationResult; createdAt: string }[]): AnswerWithEval[] {
  const latest = new Map<string, { result: EvaluationResult; createdAt: string }>();
  for (const e of evals) {
    const cur = latest.get(e.answerId);
    if (!cur || cur.createdAt < e.createdAt) latest.set(e.answerId, e);
  }
  return answers.map((answer) => ({ answer, evaluation: latest.get(answer.id)?.result ?? null }));
}

/**
 * 점수 집계에 쓸 평가 기준 버전: 총점이 있는 가장 최근 평가의 버전.
 * 버전이 다른 점수(예: 발표용 모의 기준과 연습용 기준)는 섞지 않는다.
 */
export function scoreRubricVersion(items: AnswerWithEval[]): string | null {
  let best: { at: string; version: string } | null = null;
  for (const x of items) {
    if (!x.evaluation || totalScore(x.evaluation.dimensions, currentRubric.weights) === null) continue;
    if (!best || x.answer.submittedAt > best.at) best = { at: x.answer.submittedAt, version: x.evaluation.rubricVersion };
  }
  return best?.version ?? null;
}

/** 최근 평균 평가 점수: 같은 rubric 버전, 총점이 있는 답변 최근 n개. 없으면 null */
export function recentAverageScore(items: AnswerWithEval[], n = 5, version: string | null = scoreRubricVersion(items)): { value: number; count: number; rubricVersion: string } | null {
  if (!version) return null;
  const scored = items
    .filter((x) => x.evaluation && x.evaluation.rubricVersion === version)
    .map((x) => ({ at: x.answer.submittedAt, total: totalScore(x.evaluation!.dimensions, currentRubric.weights) }))
    .filter((x): x is { at: string; total: number } => x.total !== null)
    .sort((a, b) => b.at.localeCompare(a.at))
    .slice(0, n);
  const avg = average(scored.map((x) => x.total));
  return avg === null ? null : { value: Math.round(avg), count: scored.length, rubricVersion: version };
}

/** 최근 평가된 답변 n개의 불필요한 언어 습관 (확신도 높음·보통 후보) */
export function recentHabits(items: AnswerWithEval[], n = 5): { total: number; answers: number; perMinute: number | null } | null {
  const recent = items
    .filter((x) => x.evaluation)
    .sort((a, b) => b.answer.submittedAt.localeCompare(a.answer.submittedAt))
    .slice(0, n);
  if (!recent.length) return null;
  const total = recent.reduce((sum, x) => sum + countedHabits(x.evaluation!.habits).length, 0);
  // 분당 횟수는 실제 녹음 시간이 있는 답변만 (합성 샘플 시간 제외)
  const voice = recent.filter((x) => hasMeasuredAudio(x.answer) && x.answer.activeMs);
  const minutes = voice.reduce((m, x) => m + (x.answer.activeMs ?? 0) / 60000, 0);
  const voiceHabits = voice.reduce((sum, x) => sum + countedHabits(x.evaluation!.habits).length, 0);
  return { total, answers: recent.length, perMinute: minutes > 0 ? Math.round((voiceHabits / minutes) * 10) / 10 : null };
}

/** 최근 음성 답변 n개의 평균 답변 시간 */
export function recentAverageDuration(answers: Answer[], n = 10): { ms: number; count: number } | null {
  const voice = answers
    .filter((a) => a.mode === "voice" && a.activeMs && a.activeMs > 0)
    .sort((a, b) => b.submittedAt.localeCompare(a.submittedAt))
    .slice(0, n);
  const avg = average(voice.map((a) => a.activeMs!));
  return avg === null ? null : { ms: Math.round(avg), count: voice.length };
}

/* ───────── 취약점 ───────── */
export type WeaknessKey = "habit" | "structure" | "duration" | "specificity";

export const weaknessMeta: Record<WeaknessKey, { label: string; icon: "mic" | "layers" | "clock" | "folder"; hint: string }> = {
  habit: { label: "언어 습관 개선", icon: "mic", hint: "'음', '어' 같은 습관어와 반복 표현 줄이기" },
  structure: { label: "답변 구조 보완", icon: "layers", hint: "결론-근거-마무리 흐름으로 정리" },
  duration: { label: "답변 시간 조절", icon: "clock", hint: "40~60초 안에 간결하게 말하기" },
  specificity: { label: "경험 구체성 높이기", icon: "folder", hint: "상황과 나의 행동을 구체적으로" },
};

export type Weakness = {
  key: WeaknessKey;
  /** 해당 취약점이 보인 답변 수 / 살펴본 답변 수 */
  hits: number;
  sample: number;
  reason: string;
  /** 다시 답변해 볼 가장 최근 답변 */
  target: Answer;
};

const LOW_SCORE = 70;

/** 최근 답변(기본 10개)에서 취약점 도출. 같은 질문의 재답변은 최신 시도만 본다 */
export function findWeaknesses(items: AnswerWithEval[], n = 10): Weakness[] {
  const latestByQuestion = new Map<string, AnswerWithEval>();
  for (const x of [...items].sort((a, b) => a.answer.submittedAt.localeCompare(b.answer.submittedAt))) {
    if (x.evaluation) latestByQuestion.set(`${x.answer.sessionId}:${x.answer.questionId}`, x);
  }
  const recent = [...latestByQuestion.values()].sort((a, b) => b.answer.submittedAt.localeCompare(a.answer.submittedAt)).slice(0, n);
  if (!recent.length) return [];

  const version = scoreRubricVersion(items);
  const dim = (x: AnswerWithEval, key: "structure" | "content") =>
    x.evaluation?.rubricVersion === version ? x.evaluation.dimensions.find((d) => d.key === key)?.score ?? null : null;

  const tests: { key: WeaknessKey; hit: (x: AnswerWithEval) => boolean; eligible: (x: AnswerWithEval) => boolean; reason: (h: number, s: number) => string }[] = [
    {
      key: "habit",
      eligible: () => true,
      hit: (x) => countedHabits(x.evaluation!.habits).length > 0,
      reason: (h, s) => `최근 답변 ${s}개 중 ${h}개에서 불필요한 언어 습관 후보가 확인됐어요.`,
    },
    {
      key: "duration",
      eligible: (x) => x.answer.mode === "voice",
      hit: (x) => ["short", "long"].includes(classifyAnswerDuration(x.answer.activeMs)),
      reason: (h, s) => `최근 음성 답변 ${s}개 중 ${h}개가 권장 시간(40~60초)을 벗어났어요.`,
    },
    {
      key: "structure",
      eligible: (x) => dim(x, "structure") !== null,
      hit: (x) => (dim(x, "structure") ?? 100) < LOW_SCORE,
      reason: (h, s) => `평가된 답변 ${s}개 중 ${h}개의 답변 구조 점수가 ${LOW_SCORE}점 미만이에요.`,
    },
    {
      key: "specificity",
      eligible: (x) => dim(x, "content") !== null,
      hit: (x) => (dim(x, "content") ?? 100) < LOW_SCORE,
      reason: (h, s) => `평가된 답변 ${s}개 중 ${h}개의 내용 적합성 점수가 ${LOW_SCORE}점 미만이에요.`,
    },
  ];

  const out: Weakness[] = [];
  for (const t of tests) {
    const pool = recent.filter(t.eligible);
    const hits = pool.filter(t.hit);
    if (hits.length) out.push({ key: t.key, hits: hits.length, sample: pool.length, reason: t.reason(hits.length, pool.length), target: hits[0].answer });
  }
  return out.sort((a, b) => b.hits / b.sample - a.hits / a.sample);
}

/* ───────── 성장 추세 ───────── */
export const MIN_TREND_SAMPLES = 3;

export type DailyPoint = { date: string; voiceMs: number; avgDurationMs: number | null; habitsPerMin: number | null; habitsPerAnswer: number | null; avgScore: number | null; answers: number };

export function dailySeries(items: AnswerWithEval[], from: Date | null, now: Date = new Date(), version: string | null = scoreRubricVersion(items)): DailyPoint[] {
  const days = new Map<string, AnswerWithEval[]>();
  for (const x of items) {
    const t = new Date(x.answer.submittedAt);
    if ((from && t < from) || t > now) continue;
    const k = kstDateKey(t);
    days.set(k, [...(days.get(k) ?? []), x]);
  }
  return [...days.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, xs]) => {
      const voice = xs.filter((x) => x.answer.mode === "voice" && x.answer.activeMs);
      const voiceMs = voice.reduce((s, x) => s + (x.answer.activeMs ?? 0), 0);
      const habitAnswers = voice.filter((x) => x.evaluation && hasMeasuredAudio(x.answer));
      const habitMin = habitAnswers.reduce((m, x) => m + (x.answer.activeMs ?? 0) / 60000, 0);
      const habitCount = habitAnswers.reduce((s, x) => s + countedHabits(x.evaluation!.habits).length, 0);
      const scores = xs
        .filter((x) => x.evaluation?.rubricVersion === version)
        .map((x) => totalScore(x.evaluation!.dimensions, currentRubric.weights))
        .filter((v): v is number => v !== null);
      const evaluated = xs.filter((x) => x.evaluation);
      const habitsPerAnswer = evaluated.length ? Math.round((evaluated.reduce((s, x) => s + countedHabits(x.evaluation!.habits).length, 0) / evaluated.length) * 10) / 10 : null;
      const avgScore = average(scores);
      const avgDur = average(voice.map((x) => x.answer.activeMs!));
      return {
        date,
        voiceMs,
        avgDurationMs: avgDur === null ? null : Math.round(avgDur),
        habitsPerMin: habitMin > 0 ? Math.round((habitCount / habitMin) * 10) / 10 : null,
        habitsPerAnswer,
        avgScore: avgScore === null ? null : Math.round(avgScore),
        answers: xs.length,
      };
    });
}

export function durationBreakdown(answers: Answer[]): Record<DurationClass, number> {
  const out: Record<DurationClass, number> = { short: 0, recommended: 0, long: 0, unmeasurable: 0 };
  for (const a of answers) out[classifyAnswerDuration(a.mode === "voice" ? a.activeMs : null)]++;
  return out;
}

export function transcriptChars(a: Answer): number {
  return a.transcript ? countSpokenChars(a.transcript) : 0;
}

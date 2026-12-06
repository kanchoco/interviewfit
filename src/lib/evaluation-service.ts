import "server-only";
import { randomUUID } from "crypto";
import { currentRubric } from "@/content/rubrics";
import { resolveQuestionInSession } from "@/content/questions";
import {
  countedHabits,
  detectHabits,
  dimensionLabels,
  sanitizeModelEvaluation,
  type DimensionKey,
  type DimensionResult,
  type EvaluationResult,
} from "@/domain/evaluation";
import type { Answer } from "@/domain/interview";
import { classifyAnswerDuration } from "@/domain/metrics";
import { interviewPolicy } from "@/config/interview-policy";
import { aiStatus, evaluateAnswer, NotConfiguredError } from "./ai";
import type { EvaluationRecord, Repository } from "./db";

/**
 * 답변 평가 파이프라인 (제출 이후 비동기 단계에서 실행).
 * - 규칙 기반: 답변 시간 판정, 불필요한 언어 습관 후보 (전사문 근거)
 * - AI: 구조·내용·전달력 (키가 없으면 측정하지 않고 null)
 */
export async function runEvaluation(repo: Repository, userId: string, answer: Answer): Promise<EvaluationRecord> {
  const session = await repo.getSession(userId, answer.sessionId);
  const question = session ? resolveQuestionInSession(session, answer.questionId) : null;
  const transcript = answer.transcript ?? "";
  if (!question || !transcript) throw new Error("평가할 답변 원문이 없어요.");

  const voice = answer.mode === "voice";
  const habits = detectHabits(transcript);
  const limitations: string[] = [`${currentRubric.label}(${currentRubric.version})으로 평가했어요. 합격 여부를 판단하지 않아요.`];
  if (answer.transcriptSource === "stt")
    limitations.push("전사 과정에서 '음', '어' 같은 습관어가 지워졌을 수 있어 실제보다 적게 측정될 수 있어요.");
  if (!voice) limitations.push("텍스트 답변은 답변 시간과 전달력을 측정하지 않아요.");

  const nullDims = (reason: string): DimensionResult[] =>
    (Object.keys(dimensionLabels) as DimensionKey[]).map((key) => ({ key, score: null, reason, evidence: [] }));

  let dimensions = nullDims("AI 평가가 연결되지 않아 측정하지 않았어요.");
  let strengths: string[] = [];
  let improvements: string[] = [];
  let revisionExample: string | null = null;
  let modelVersion = "rules-only";

  if (aiStatus().evaluation) {
    try {
      const { raw, model } = await evaluateAnswer({ question, transcript, voice });
      const clean = sanitizeModelEvaluation(raw, transcript);
      dimensions = clean.dimensions;
      strengths = clean.strengths;
      improvements = clean.improvements;
      revisionExample = clean.revisionExample;
      modelVersion = model;
      if (clean.issues.length) limitations.push("AI 출력 중 원문에 없는 근거 구절은 제외했어요.");
    } catch (e) {
      if (!(e instanceof NotConfiguredError)) throw e;
    }
  } else {
    limitations.push("AI 평가가 연결되지 않아 구조·내용·전달력 점수와 수정 예시는 제공하지 않아요.");
  }

  if (!voice) {
    dimensions = dimensions.map((d) =>
      d.key === "delivery" ? { ...d, score: null, reason: "텍스트 답변은 전달력을 측정할 수 없어요.", evidence: [] } : d,
    );
  }

  // 규칙 기반 개선 포인트 (측정값에서 직접 도출)
  const dc = classifyAnswerDuration(answer.activeMs);
  if (dc === "short") improvements.unshift(`답변이 권장 시간(${interviewPolicy.recommendedMinSec}~${interviewPolicy.recommendedMaxSec}초)보다 짧았어요. 경험 속 행동을 한 문장 더 덧붙여 보세요.`);
  if (dc === "long") improvements.unshift(`답변이 권장 시간(${interviewPolicy.recommendedMinSec}~${interviewPolicy.recommendedMaxSec}초)보다 길었어요. 결론을 먼저 말하고 근거를 줄여 보세요.`);
  if (countedHabits(habits).length > 0) improvements.push("표시된 불필요한 언어 습관 구간을 줄이면 전달이 더 또렷해져요.");

  const result: EvaluationResult = {
    rubricVersion: currentRubric.version,
    modelVersion,
    evaluatedAt: new Date().toISOString(),
    dimensions,
    strengths,
    improvements: [...new Set(improvements)].slice(0, 6),
    habits,
    revisionExample,
    limitations,
    expertReview: "not_requested",
  };

  return repo.saveEvaluation({
    id: randomUUID(),
    answerId: answer.id,
    userId,
    rubricVersion: result.rubricVersion,
    modelVersion,
    result,
    createdAt: result.evaluatedAt,
  });
}

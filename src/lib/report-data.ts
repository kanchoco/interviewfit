import "server-only";
import { resolveQuestion, resolveSessionQuestion } from "@/content/questions";
import { joinEvaluations } from "@/domain/insights";
import type { InterviewSession } from "@/domain/interview";
import type { QuestionView } from "@/components/reports/AnswerTabs";
import { signedAudioUrl } from "./storage";
import type { Viewer } from "./viewer";

/** 리포트 화면용 직렬화 데이터 (세션의 질문 순서, 질문별 시도 목록) */
export async function buildReport(v: Viewer, session: InterviewSession) {
  const [answers, allAnswers, evals] = await Promise.all([
    v.repo.listAnswers(v.dataUserId, { sessionId: session.id }),
    v.repo.listAnswers(v.dataUserId),
    v.repo.listEvaluations(v.dataUserId),
  ]);
  const items = joinEvaluations(answers, evals);
  const allItems = new Map(joinEvaluations(allAnswers, evals).map((x) => [x.answer.id, x]));
  const toView = ({ answer: a, evaluation }: (typeof items)[number], fromSessionId: string | null) => ({
    id: a.id,
    attempt: a.attempt,
    mode: a.mode,
    activeMs: a.activeMs,
    durationSource: a.durationSource,
    submittedAt: a.submittedAt,
    status: a.status,
    error: a.error,
    transcript: a.transcript,
    transcriptSource: a.transcriptSource,
    segments: a.segments,
    audioUrl: a.audioKey ? signedAudioUrl(a.id, v.dataUserId) : null,
    isSample: !!a.isSample,
    fromSessionId,
    evaluation,
  });
  let baseNo = 0;
  const questions: QuestionView[] = [];
  for (const sq of session.questions) {
    const r = resolveSessionQuestion(sq);
    if (!r) continue;
    if (!sq.parentQuestionId) baseNo++;
    const own = items.filter((x) => x.answer.questionId === sq.questionId).sort((a, b) => a.answer.attempt - b.answer.attempt);
    if (!own.length) continue;
    // 이전 면접에서 답한 같은 질문(부모 답변)이 있으면 비교용으로 앞에 붙인다
    const parentId = own[0].answer.parentAnswerId;
    const parent = parentId ? allItems.get(parentId) : undefined;
    const attempts = [...(parent && parent.answer.sessionId !== session.id ? [toView(parent, parent.answer.sessionId)] : []), ...own.map((x) => toView(x, null))];
    questions.push({
      questionId: sq.questionId,
      text: r.text,
      isFollowUp: r.isFollowUp,
      label: r.isFollowUp ? `Q${baseNo} 꼬리질문` : `Q${baseNo} ${r.categoryLabel}`,
      sourceLabel: r.sourceLabel,
      attempts,
    });
  }
  // 꼬리질문은 기본 문항 바로 뒤로
  const ordered: QuestionView[] = [];
  for (const q of questions.filter((x) => !x.isFollowUp)) {
    ordered.push(q);
    const f = questions.find((x) => x.isFollowUp && resolveQuestion(x.questionId)?.parentId === q.questionId);
    if (f) ordered.push(f);
  }
  return { questions: ordered, items };
}

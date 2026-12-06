import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { EmptyState } from "@/components/app/ui";
import a from "@/components/app/app.module.css";
import { InterviewRunner, type RunnerQuestion } from "@/components/interview/InterviewRunner";
import { ButtonLink } from "@/components/ui/Button";
import { getAirline } from "@/config/airlines";
import { interviewTypes } from "@/config/interview-policy";
import { questions as bank, resolveQuestion, resolveSessionQuestion } from "@/content/questions";
import { requirePageViewer } from "@/lib/viewer";

export const metadata: Metadata = { title: "모의면접 진행" };

export default async function InterviewPage({
  params,
  searchParams,
}: {
  params: Promise<{ sessionId: string }>;
  searchParams: Promise<{ retry?: string }>;
}) {
  const v = await requirePageViewer();
  const { sessionId } = await params;
  const { retry } = await searchParams;
  const session = await v.repo.getSession(v.dataUserId, sessionId);
  if (!session) notFound();
  const answers = await v.repo.listAnswers(v.dataUserId, { sessionId });

  // 재답변: 본인 답변이며 같은 세션이어야 함. 같은 질문의 가장 최근 시도를 부모로
  let retryInfo: { questionId: string; parentAnswerId: string } | null = null;
  if (retry) {
    const target = answers.find((x) => x.id === retry);
    if (!target) notFound();
    const latest = answers.filter((x) => x.questionId === target.questionId).sort((x, y) => y.attempt - x.attempt)[0];
    retryInfo = { questionId: target.questionId, parentAnswerId: latest.id };
  }

  if (!retryInfo && (session.status === "completed" || session.status === "cancelled")) {
    return (
      <div className={a.card}>
        <EmptyState
          icon="check"
          title={session.status === "completed" ? "이미 마친 면접이에요." : "그만둔 면접이에요."}
          description="리포트에서 답변을 확인하고 같은 질문으로 다시 연습할 수 있어요."
          action={<ButtonLink href={session.status === "completed" ? `/reports/${session.id}` : "/interview/setup"}>{session.status === "completed" ? "리포트 보기" : "새 면접 시작"}</ButtonLink>}
        />
      </div>
    );
  }

  const runnerQuestions: RunnerQuestion[] = session.questions
    .filter((q) => !q.parentQuestionId)
    .flatMap((q) => {
      const r = resolveSessionQuestion(q);
      if (!r) return [];
      const f = bank.find((b) => b.id === q.questionId)?.followUps[0] ?? null;
      const fr = f ? resolveQuestion(f.id) : null;
      return [{ id: r.id, text: r.text, category: r.category, categoryLabel: r.categoryLabel, guide: r.guide, followUp: f && fr ? { id: f.id, text: f.text, guide: fr.guide } : null }];
    });

  const title = `${session.mode === "practice" ? "반복 훈련" : "모의면접"} · ${getAirline(session.airlineId)?.name ?? ""} · ${interviewTypes.find((t) => t.id === session.type)?.label ?? ""}`;

  return (
    <InterviewRunner
      sessionId={session.id}
      title={title}
      inputMode={session.inputMode}
      practice={session.mode === "practice"}
      questions={runnerQuestions}
      answeredIds={[...new Set(answers.map((x) => x.questionId))]}
      retry={retryInfo}
     
    />
  );
}

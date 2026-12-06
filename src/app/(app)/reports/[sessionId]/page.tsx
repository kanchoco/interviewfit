import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { EmptyState, PageBanner, SampleNotice } from "@/components/app/ui";
import a from "@/components/app/app.module.css";
import { AnswerTabs } from "@/components/reports/AnswerTabs";
import { ReportSummary } from "@/components/reports/ReportSummary";
import { ButtonLink } from "@/components/ui/Button";
import { getAirline } from "@/config/airlines";
import { interviewTypes } from "@/config/interview-policy";
import { buildReport } from "@/lib/report-data";
import { requirePageViewer } from "@/lib/viewer";
import s from "@/components/reports/reports.module.css";

export const metadata: Metadata = { title: "피드백 리포트" };

const dateFmt = new Intl.DateTimeFormat("ko-KR", { timeZone: "Asia/Seoul", year: "numeric", month: "2-digit", day: "2-digit" });

export default async function ReportDetailPage({ params, searchParams }: { params: Promise<{ sessionId: string }>; searchParams: Promise<{ q?: string }> }) {
  const v = await requirePageViewer();
  const { sessionId } = await params;
  const { q } = await searchParams;
  const session = await v.repo.getSession(v.dataUserId, sessionId);
  if (!session) notFound();
  const { questions } = await buildReport(v, session);
  const meta = `${getAirline(session.airlineId)?.name} · ${interviewTypes.find((t) => t.id === session.type)?.label} (${dateFmt.format(new Date(session.createdAt))})`;

  return (
    <>
      <PageBanner compact title="피드백 리포트" description="모의면접 답변에 대한 분석과 개선 방향을 확인하세요." aside={<span className={s.sessionChip}>{meta}</span>} />
      {questions.length === 0 ? (
        <div className={a.card}>
          <EmptyState
            icon="file"
            title="아직 제출한 답변이 없어요."
            action={session.status === "completed" || session.status === "cancelled" ? undefined : <ButtonLink href={`/interview/${session.id}`}>면접 이어서 하기</ButtonLink>}
          />
        </div>
      ) : (
        <div className={a.stack}>
          {session.isSample ? <SampleNotice>발표용 합성 샘플 기록이에요. 점수와 피드백은 모의 기준으로 만든 예시이며 실제 AI 평가나 전문가 평가가 아니에요. 음성 파일은 없어요.</SampleNotice> : null}
          <ReportSummary questions={questions} />
          <AnswerTabs sessionId={session.id} questions={questions} initialQuestionId={q} sessionOpen={session.status === "in_progress" || session.status === "created"} />
        </div>
      )}
    </>
  );
}

import type { Metadata } from "next";
import Link from "next/link";
import { Card, EmptyState, PageBanner, Pill, SampleNotice } from "@/components/app/ui";
import { ButtonLink } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { getAirline } from "@/config/airlines";
import { interviewTypes } from "@/config/interview-policy";
import { routes } from "@/config/routes";
import { requirePageViewer } from "@/lib/viewer";
import s from "@/components/reports/reports.module.css";

export const metadata: Metadata = { title: "피드백 리포트" };

const dateFmt = new Intl.DateTimeFormat("ko-KR", { timeZone: "Asia/Seoul", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" });

export default async function ReportsPage() {
  const v = await requirePageViewer();
  const [sessions, answers] = await Promise.all([v.repo.listSessions(v.dataUserId), v.repo.listAnswers(v.dataUserId)]);
  const withAnswers = sessions.filter((x) => answers.some((a) => a.sessionId === x.id));

  return (
    <>
      <PageBanner compact title="피드백 리포트" description="모의면접 답변에 대한 분석과 개선 방향을 확인하세요." />
      {withAnswers.some((x) => x.isSample) ? <SampleNotice /> : null}
      <Card title="면접 기록" icon="file" id="history">
        {withAnswers.length === 0 ? (
          <EmptyState icon="file" title="아직 기록이 없습니다" description="모의면접에서 답변을 제출하면 이곳에서 리포트를 볼 수 있어요." action={<ButtonLink href={routes.interviewSetup}>모의면접 시작</ButtonLink>} />
        ) : (
          <ul className={s.history}>
            {withAnswers.map((ses) => {
              const as = answers.filter((a) => a.sessionId === ses.id);
              const pending = as.filter((a) => a.status !== "answered").length;
              return (
                <li key={ses.id}>
                  <Link href={`/reports/${ses.id}`} className={s.historyRow}>
                    <Icon name="plane" size={18} className={s.historyIcon} />
                    <span className={s.historyMain}>
                      <b>{getAirline(ses.airlineId)?.name}</b> · {interviewTypes.find((t) => t.id === ses.type)?.label}
                      {ses.mode === "practice" ? " · 반복 훈련" : ""}
                      <small>{dateFmt.format(new Date(ses.createdAt))}</small>
                    </span>
                    <span className={s.historyMeta}>답변 {as.length}개</span>
                    {ses.isSample ? <Pill tone="planned">샘플</Pill> : null}
                    {pending ? <Pill tone="warn">분석 대기 {pending}</Pill> : <Pill tone="good">분석 완료</Pill>}
                    <Icon name="chevron-right" size={18} />
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </Card>
    </>
  );
}

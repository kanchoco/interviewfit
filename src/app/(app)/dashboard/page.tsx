import type { Metadata } from "next";
import Link from "next/link";
import { Card, EmptyState, MetricCard, PageBanner, Pill, SampleNotice } from "@/components/app/ui";
import a from "@/components/app/app.module.css";
import { TargetAirlineForm } from "@/components/settings/TargetAirlineForm";
import { ButtonLink } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { getAirline } from "@/config/airlines";
import { interviewPolicy, interviewTypes } from "@/config/interview-policy";
import { routes } from "@/config/routes";
import { questionLookup, questions } from "@/content/questions";
import { rubricLabel } from "@/content/rubrics";
import { findWeaknesses, joinEvaluations, recentAverageDuration, recentAverageScore, recentHabits, weaknessMeta } from "@/domain/insights";
import { classifyAnswerDuration, durationClassLabel, formatDuration, weeklyVoiceDuration } from "@/domain/metrics";
import { requirePageViewer } from "@/lib/viewer";
import s from "./dashboard.module.css";

export const metadata: Metadata = { title: "홈" };

const dateFmt = new Intl.DateTimeFormat("ko-KR", { timeZone: "Asia/Seoul", month: "numeric", day: "numeric", weekday: "short", hour: "2-digit", minute: "2-digit" });

export default async function DashboardPage() {
  const v = await requirePageViewer();
  const [profile, sessions, answers, evals] = await Promise.all([
    v.repo.getProfile(v.dataUserId),
    v.repo.listSessions(v.dataUserId),
    v.repo.listAnswers(v.dataUserId),
    v.repo.listEvaluations(v.dataUserId),
  ]);
  const items = joinEvaluations(answers, evals);
  const weekly = weeklyVoiceDuration(answers);
  const score = recentAverageScore(items);
  const habits = recentHabits(items);
  const duration = recentAverageDuration(answers);
  const weaknesses = findWeaknesses(items).slice(0, 3);
  const target = getAirline(profile?.targetAirlineId);
  const name = profile?.displayName;

  const diff = weekly.previousSamePeriodMs === null ? null : weekly.currentMs - weekly.previousSamePeriodMs;
  const lookup = questionLookup(sessions);
  const hasSample = sessions.some((x) => x.isSample);
  const recommendation = weaknesses[0]
    ? { question: lookup(weaknesses[0].target.questionId), reason: weaknesses[0].reason, href: `/interview/${weaknesses[0].target.sessionId}?retry=${weaknesses[0].target.id}` }
    : null;
  const starter = questions.find((q) => q.id === "b-intro-1")!;

  return (
    <>
      <PageBanner
        title={
          <>
            {name ? (
              <>
                {name}님,
                <br />
              </>
            ) : null}
            오늘도 면접 연습을 시작해볼까요?
          </>
        }
        description="꾸준한 연습 기록이 쌓이면 나에게 필요한 연습을 추천해 드려요."
      />

      {hasSample ? <SampleNotice /> : null}
      <section aria-labelledby="kpi-title" className={s.kpis}>
        <h2 id="kpi-title" className="sr-only">
          학습 지표
        </h2>
        <MetricCard
          icon="clock"
          label="한 주 인터뷰 연습 누적 시간"
          value={weekly.currentMs > 0 ? formatDuration(weekly.currentMs) : "—"}
          sub="이번 주(월요일 0시부터) 음성 답변의 실제 녹음 시간이에요."
          note={
            diff === null ? "텍스트 답변은 포함하지 않아요." : `지난주 같은 기간보다 ${formatDuration(Math.abs(diff))} ${diff >= 0 ? "더" : "덜"} 연습했어요.`
          }
        />
        {score ? (
          <MetricCard icon="chart" label="최근 평균 평가 점수" value={`${score.value}점`} sub={`최근 평가 ${score.count}개 평균 · ${rubricLabel(score.rubricVersion)}`} note="합격 가능성을 뜻하지 않아요." />
        ) : null}
        <MetricCard
          icon="chat"
          label="불필요한 언어 습관"
          value={habits ? `${habits.total}개` : "—"}
          sub={habits ? `최근 답변 ${habits.answers}개에서 확인한 습관어·반복 표현 후보예요.` : "최근 연습에서 확인한 습관어 후보 수예요."}
          note={habits?.perMinute != null ? `음성 1분당 ${habits.perMinute}회` : undefined}
        />
        <MetricCard
          icon="waveform"
          label="답변 시간"
          badge={`${interviewPolicy.recommendedMinSec}~${interviewPolicy.recommendedMaxSec}초 권장`}
          value={duration ? formatDuration(duration.ms) : "—"}
          sub={duration ? `최근 음성 답변 ${duration.count}개의 평균이에요.` : "평균 답변 시간이에요."}
          note={duration ? <Pill tone={classifyAnswerDuration(duration.ms) === "recommended" ? "good" : "warn"}>{durationClassLabel[classifyAnswerDuration(duration.ms)]}</Pill> : undefined}
        />
      </section>

      <section aria-labelledby="quick-title" className={s.quick}>
        <h2 id="quick-title" className={s.sectionTitle}>
          빠른 시작
        </h2>
        <div className={s.quickGrid}>
          <ButtonLink href={routes.interviewSetup} icon="arrow-right" className={s.quickPrimary}>
            <span className={s.quickInner}>
              <Icon name="mic" size={22} /> 모의면접 시작하기
            </span>
          </ButtonLink>
          <Link href={`${routes.experiences}?new=1`} className={s.quickCard}>
            <Icon name="file" size={22} /> 경험 카드 작성
          </Link>
          <Link href={routes.reports} className={s.quickCard}>
            <Icon name="chart" size={22} /> 최근 피드백 보기
          </Link>
        </div>
      </section>

      <div className={s.columns}>
        <div className={a.stack}>
          <Card title="최근 훈련" icon="calendar" id="recent" actions={sessions.length ? <Link href={routes.reports} className={s.more}>전체 보기</Link> : null}>
            {sessions.length === 0 ? (
              <EmptyState icon="mic" title="아직 기록이 없습니다" description="첫 모의면접을 시작하면 이곳에 기록이 쌓여요." action={<ButtonLink href={routes.interviewSetup} size="sm">모의면접 시작</ButtonLink>} />
            ) : (
              <ul className={s.list}>
                {sessions.slice(0, 5).map((ses) => {
                  const count = answers.filter((x) => x.sessionId === ses.id).length;
                  return (
                    <li key={ses.id}>
                      <Link href={`/reports/${ses.id}`} className={s.row}>
                        <Icon name="plane" size={18} className={s.rowIcon} />
                        <span className={s.rowMain}>
                          <b>{getAirline(ses.airlineId)?.name ?? "항공사"}</b> · {interviewTypes.find((t) => t.id === ses.type)?.label}
                          {ses.mode === "practice" ? " · 반복 훈련" : ""}
                        </span>
                        <span className={s.rowMeta}>
                          답변 {count}개 · {dateFmt.format(new Date(ses.createdAt))}
                        </span>
                        {ses.isSample ? <Pill tone="planned">샘플</Pill> : null}
                        <Pill tone={ses.status === "completed" ? "good" : ses.status === "cancelled" ? "neutral" : "brand"}>
                          {ses.status === "completed" ? "완료" : ses.status === "cancelled" ? "취소" : "진행 중"}
                        </Pill>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </Card>

          <Card title="반복 취약점" icon="target" id="weak" actions={weaknesses.length ? <Link href={routes.practice} className={s.more}>반복 훈련</Link> : null}>
            {weaknesses.length === 0 ? (
              <EmptyState icon="target" title="아직 분석할 기록이 없습니다" description="답변 평가가 쌓이면 자주 반복되는 보완점을 알려 드려요." />
            ) : (
              <ol className={s.weakList}>
                {weaknesses.map((w, i) => (
                  <li key={w.key}>
                    <span className={s.weakNum} aria-hidden="true">{i + 1}</span>
                    <span>
                      <b>{weaknessMeta[w.key].label}</b>
                      <small>{w.reason}</small>
                    </span>
                  </li>
                ))}
              </ol>
            )}
          </Card>
        </div>

        <div className={a.stack}>
          <Card title="목표 항공사" icon="plane" id="target">
            <p className={s.targetNow}>
              {target ? (
                <>
                  현재 목표: <b>{target.name}</b>
                </>
              ) : (
                "아직 목표 항공사를 정하지 않았어요."
              )}
            </p>
            <TargetAirlineForm current={profile?.targetAirlineId ?? null} />
            <p className={s.hint}>항공사별 검수 질문이 준비되기 전까지는 공통 연습 질문으로 연습해요.</p>
          </Card>

          <Card title="추천 질문" icon="sparkles" id="reco">
            {recommendation?.question ? (
              <>
                <p className={s.recoQ}>“{recommendation.question.text}”</p>
                <p className={s.hint}>{recommendation.reason}</p>
                <ButtonLink href={recommendation.href} size="sm" icon="arrow-right">
                  같은 질문 다시 답변하기
                </ButtonLink>
              </>
            ) : (
              <>
                <p className={s.recoQ}>“{starter.text}”</p>
                <p className={s.hint}>처음이라면 자주 나오는 공통 연습 질문부터 시작해 보세요.</p>
                <ButtonLink href={routes.interviewSetup} size="sm" icon="arrow-right">
                  모의면접 설정하기
                </ButtonLink>
              </>
            )}
          </Card>
        </div>
      </div>
    </>
  );
}

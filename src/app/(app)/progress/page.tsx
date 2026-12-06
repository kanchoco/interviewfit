import type { Metadata } from "next";
import Link from "next/link";
import { Card, EmptyState, MetricCard, PageBanner } from "@/components/app/ui";
import a from "@/components/app/app.module.css";
import { TrainingTabs } from "@/components/practice/TrainingTabs";
import { PracticeRecommendation } from "@/components/progress/PracticeRecommendation";
import { ScoreTrend } from "@/components/progress/ScoreTrend";
import { WeeklyDurationChart } from "@/components/progress/WeeklyDurationChart";
import { ButtonLink } from "@/components/ui/Button";
import { interviewPolicy } from "@/config/interview-policy";
import { routes } from "@/config/routes";
import { questionLookup } from "@/content/questions";
import { rubricLabel } from "@/content/rubrics";
import { SampleNotice } from "@/components/app/ui";
import { dailySeries, durationBreakdown, findWeaknesses, joinEvaluations, recentAverageScore } from "@/domain/insights";
import { average, durationClassLabel, formatDuration, kstDateKey, kstWeekStart, rangeStart, type RangeKey } from "@/domain/metrics";
import { requirePageViewer } from "@/lib/viewer";
import s from "@/components/progress/progress.module.css";

export const metadata: Metadata = { title: "성장 리포트" };

const ranges: { key: RangeKey; label: string }[] = [
  { key: "7d", label: "최근 7일" },
  { key: "30d", label: "최근 30일" },
  { key: "all", label: "전체" },
];
const DAY = 86_400_000;
const md = (key: string) => `${Number(key.slice(5, 7))}.${Number(key.slice(8, 10))}`;

/** ?week=YYYY-MM-DD (월요일): 주간 리포트 알림에서 들어온 특정 주 (한국 시간 월~일) */
function parseWeek(w: string | undefined): Date | null {
  if (!w || !/^\d{4}-\d{2}-\d{2}$/.test(w)) return null;
  const start = new Date(Date.parse(`${w}T00:00:00+09:00`));
  if (Number.isNaN(start.getTime()) || kstDateKey(kstWeekStart(start)) !== w) return null;
  return start;
}

export default async function ProgressPage({ searchParams }: { searchParams: Promise<{ range?: string; week?: string }> }) {
  const v = await requirePageViewer();
  const { range: r, week: w } = await searchParams;
  const weekStart = parseWeek(w);
  const range: RangeKey = weekStart ? "7d" : r === "7d" || r === "all" ? r : "30d";
  const realNow = new Date();
  // 특정 주를 볼 때는 그 주 일요일 끝을 '지금'으로 보고 계산 (미래 주는 허용하지 않음)
  const weekEnd = weekStart ? new Date(Math.min(weekStart.getTime() + 7 * DAY, realNow.getTime())) : null;
  const now = weekEnd ? new Date(weekEnd.getTime() - 1) : realNow;
  const from = weekStart ?? rangeStart(range, now);

  const [answers, evals, sessions] = await Promise.all([v.repo.listAnswers(v.dataUserId), v.repo.listEvaluations(v.dataUserId), v.repo.listSessions(v.dataUserId)]);
  const all = joinEvaluations(answers, evals);
  const items = all.filter((x) => (!from || new Date(x.answer.submittedAt) >= from) && (!weekEnd || new Date(x.answer.submittedAt) < weekEnd));
  const inRange = items.map((x) => x.answer);
  const series = dailySeries(all, from, now);

  // 누적 시간 막대: 7일/30일은 일별(빈 날 포함), 전체는 주별
  let bars: { label: string; ms: number }[];
  if (range === "all") {
    const weeks = new Map<string, number>();
    for (const p of series) {
      const wk = kstDateKey(kstWeekStart(new Date(Date.parse(p.date + "T03:00:00Z"))));
      weeks.set(wk, (weeks.get(wk) ?? 0) + p.voiceMs);
    }
    bars = [...weeks.entries()].sort(([x], [y]) => x.localeCompare(y)).slice(-12).map(([k, ms]) => ({ label: `${md(k)}주`, ms }));
  } else {
    const days = range === "7d" ? 7 : 30;
    const byDate = new Map(series.map((p) => [p.date, p.voiceMs]));
    bars = Array.from({ length: days }, (_, i) => {
      const k = kstDateKey(new Date(now.getTime() - (days - 1 - i) * DAY));
      return { label: md(k), ms: byDate.get(k) ?? 0 };
    });
  }

  const voice = inRange.filter((x) => x.mode === "voice" && x.activeMs);
  const totalMs = voice.reduce((n, x) => n + (x.activeMs ?? 0), 0);
  const avgDur = average(voice.map((x) => x.activeMs!));
  const score = recentAverageScore(items, 1000);
  // 실제 녹음 시간이 있으면 분당 횟수, 합성 샘플만 있으면 답변당 개수로 표시
  const perMinPoints = series.filter((p) => p.habitsPerMin !== null).map((p) => ({ label: md(p.date), value: p.habitsPerMin! }));
  const habitByMinute = perMinPoints.length > 0;
  const habitPoints = habitByMinute ? perMinPoints : series.filter((p) => p.habitsPerAnswer !== null).map((p) => ({ label: md(p.date), value: p.habitsPerAnswer! }));
  const hasSample = items.some((x) => x.answer.isSample);
  const scorePoints = series.filter((p) => p.avgScore !== null).map((p) => ({ label: md(p.date), value: p.avgScore! }));
  const durPoints = series.filter((p) => p.avgDurationMs !== null).map((p) => ({ label: md(p.date), value: Math.round(p.avgDurationMs! / 1000) }));
  const breakdown = durationBreakdown(voice);
  const weaknesses = findWeaknesses(items).slice(0, 2);
  const habitAvg = average(habitPoints.map((p) => p.value));

  return (
    <>
      <TrainingTabs current="progress" />
      <PageBanner
        compact
        title="성장 리포트"
        description={
          weekStart
            ? `${kstDateKey(weekStart).replaceAll("-", ".")} ~ ${kstDateKey(new Date(weekStart.getTime() + 6 * DAY)).replaceAll("-", ".")} 주간 리포트예요. 합격 가능성을 뜻하지 않아요.`
            : "연습 기록으로 확인하는 나의 변화예요. 합격 가능성을 뜻하지 않아요."
        }
        aside={
          <nav aria-label="기간" className={s.ranges}>
            {ranges.map((x) => (
              <Link key={x.key} href={`/progress?range=${x.key}`} aria-current={!weekStart && range === x.key ? "page" : undefined} className={!weekStart && range === x.key ? s.rangeOn : s.range}>
                {x.label}
              </Link>
            ))}
          </nav>
        }
      />

      {inRange.length === 0 ? (
        <div className={a.card}>
          <EmptyState icon="chart" title="아직 기록이 없습니다" description="이 기간에 제출한 답변이 없어요. 모의면접을 진행하면 성장 추세를 보여 드려요." action={<ButtonLink href={routes.interviewSetup}>모의면접 시작</ButtonLink>} />
        </div>
      ) : (
        <div className={a.stack}>
          {hasSample ? <SampleNotice /> : null}
          <div className={s.kpis}>
            <MetricCard icon="clock" label="누적 인터뷰 시간" value={totalMs ? formatDuration(totalMs) : "—"} sub="음성 답변의 실제 녹음 시간 합계 (재답변 포함, 텍스트 제외)" />
            <MetricCard icon="waveform" label="평균 답변 시간" badge={`${interviewPolicy.recommendedMinSec}~${interviewPolicy.recommendedMaxSec}초 권장`} value={avgDur ? formatDuration(avgDur) : "—"} sub={`음성 답변 ${voice.length}개 기준`} />
            <MetricCard
              icon="chat"
              label="불필요한 언어 습관"
              value={habitAvg !== null ? (habitByMinute ? `분당 ${Math.round(habitAvg * 10) / 10}회` : `답변당 ${Math.round(habitAvg * 10) / 10}개`) : "—"}
              sub={habitByMinute ? "음성 1분당 습관어·반복 표현 후보 (보조 지표)" : "답변 1개당 습관어·장황한 표현 후보 (보조 지표)"}
            />
            {score ? <MetricCard icon="chart" label="평균 평가 점수" value={`${score.value}점`} sub={`평가 ${score.count}개 · ${rubricLabel(score.rubricVersion)}`} /> : null}
          </div>

          <div className={a.grid2}>
            <Card title="누적 인터뷰 시간" icon="calendar" id="dur">
              <WeeklyDurationChart points={bars} caption={range === "all" ? "주별(월요일 시작, 한국 시간) 음성 답변 녹음 시간" : "일별(한국 시간) 음성 답변 녹음 시간"} />
            </Card>
            <Card title="답변 시간 분포" icon="clock" id="dist">
              <ul className={s.dist}>
                {(["short", "recommended", "long"] as const).map((k) => (
                  <li key={k}>
                    <span>{durationClassLabel[k]}</span>
                    <span className={s.distTrack} aria-hidden="true">
                      <span className={s[`dist_${k}`]} style={{ width: `${voice.length ? (breakdown[k] / voice.length) * 100 : 0}%` }} />
                    </span>
                    <b>{breakdown[k]}개</b>
                  </li>
                ))}
              </ul>
              <p className={s.caption}>
                권장 {interviewPolicy.recommendedMinSec}~{interviewPolicy.recommendedMaxSec}초 포함, 미만은 짧음, 초과는 김. 텍스트 답변 제외.
              </p>
              <ScoreTrend points={durPoints} unit="초" caption="일별 평균 답변 시간(초)" />
            </Card>
          </div>

          <div className={a.grid2}>
            <Card title="불필요한 언어 습관 추세" icon="chat" id="habit">
              <ScoreTrend
                points={habitPoints}
                unit={habitByMinute ? "회/분" : "개"}
                caption={habitByMinute ? "일별 음성 1분당 습관어·반복 표현 후보 수 (전사 기준, 습관어가 지워졌을 수 있음)" : "일별 답변 1개당 언어 습관 후보 수 (합성 샘플은 녹음 시간이 없어 분당 횟수를 계산하지 않아요)"}
                min={0}
              />
            </Card>
            <Card title="평가 점수 추세" icon="chart" id="score">
              <ScoreTrend points={scorePoints} unit="점" caption={`일별 평균 종합 점수 (${rubricLabel(score?.rubricVersion)}만 포함, 기준이 다른 점수는 섞지 않아요)`} min={0} max={100} />
            </Card>
          </div>

          {weaknesses.length ? (
            <Card title="다음 연습 추천" icon="target" id="next">
              <PracticeRecommendation items={weaknesses} lookup={questionLookup(sessions)} />
            </Card>
          ) : null}

          <p className={s.caption}>
            집계 기준: 한국 시간(Asia/Seoul). 같은 답변은 한 번만 집계하며 제출하지 않은 녹음은 제외해요. 항공사마다 질문 기준이 다를 수 있어 항공사별 점수를 합산하지 않아요.
          </p>
        </div>
      )}
    </>
  );
}

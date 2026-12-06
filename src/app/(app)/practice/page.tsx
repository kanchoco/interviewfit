import type { Metadata } from "next";
import { Card, EmptyState, PageBanner } from "@/components/app/ui";
import p from "@/components/practice/practice.module.css";
import { PracticePicker } from "@/components/practice/PracticePicker";
import { TrainingTabs } from "@/components/practice/TrainingTabs";
import { PracticeRecommendation } from "@/components/progress/PracticeRecommendation";
import { questionLookup } from "@/content/questions";
import { findWeaknesses, joinEvaluations } from "@/domain/insights";
import { hasConsent } from "@/lib/consent";
import { requirePageViewer } from "@/lib/viewer";

export const metadata: Metadata = { title: "반복 훈련" };

export default async function PracticePage() {
  const v = await requirePageViewer();
  const [answers, evals, profile, consents, sessions] = await Promise.all([
    v.repo.listAnswers(v.dataUserId),
    v.repo.listEvaluations(v.dataUserId),
    v.repo.getProfile(v.dataUserId),
    v.repo.listConsents(v.dataUserId),
    v.repo.listSessions(v.dataUserId),
  ]);
  const weaknesses = findWeaknesses(joinEvaluations(answers, evals));

  return (
    <>
      <TrainingTabs current="practice" />
      <PageBanner compact title="취약한 부분을 집중적으로 연습해요." description="이전 피드백을 기반으로 개선이 필요한 질문을 다시 연습할 수 있어요." />
      <div className={p.grid}>
        <Card title="추천 반복 연습" icon="target" id="reco">
          {weaknesses.length ? (
            <PracticeRecommendation items={weaknesses} lookup={questionLookup(sessions)} />
          ) : (
            <EmptyState icon="target" title="아직 추천할 연습이 없어요" description="모의면접 답변이 분석되면 언어 습관, 답변 구조, 답변 시간, 경험 구체성 중 보완할 부분을 찾아 추천해 드려요." />
          )}
        </Card>
        <Card title="연습 주제 직접 선택" icon="file" id="pick">
          <PracticePicker targetAirlineId={profile?.targetAirlineId ?? null} voiceConsented={hasConsent(consents, "voice_processing")} />
        </Card>
      </div>
    </>
  );
}

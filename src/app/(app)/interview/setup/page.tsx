import type { Metadata } from "next";
import { PageBanner } from "@/components/app/ui";
import { InterviewSetup } from "@/components/interview/InterviewSetup";
import { Stepper } from "@/components/interview/Stepper";
import { hasConsent } from "@/lib/consent";
import { requirePageViewer } from "@/lib/viewer";

export const metadata: Metadata = { title: "모의면접 설정" };

export default async function SetupPage() {
  const v = await requirePageViewer();
  const [profile, experiences, consents] = await Promise.all([
    v.repo.getProfile(v.dataUserId),
    v.repo.listExperiences(v.dataUserId),
    v.repo.listConsents(v.dataUserId),
  ]);
  return (
    <>
      <PageBanner compact title="모의면접 설정" description="연습하고 싶은 항공사와 면접 유형을 선택해 주세요." aside={<Stepper current={1} />} />
      <InterviewSetup
        targetAirlineId={profile?.targetAirlineId ?? null}
        experiences={experiences.map((e) => ({ id: e.id, title: e.title, tags: e.tags }))}
        voiceConsented={hasConsent(consents, "voice_processing")}
        demo={v.demo}
      />
    </>
  );
}

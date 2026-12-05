import type { Metadata } from "next";
import { PageBanner } from "@/components/app/ui";
import { ExperienceManager } from "@/components/experiences/ExperienceManager";
import { requirePageViewer } from "@/lib/viewer";

export const metadata: Metadata = { title: "경험 카드" };

export default async function ExperiencesPage({ searchParams }: { searchParams: Promise<{ new?: string }> }) {
  const v = await requirePageViewer();
  const { new: isNew } = await searchParams;
  const experiences = await v.repo.listExperiences(v.dataUserId);
  return (
    <>
      <PageBanner compact title="경험 카드" description="나의 경험을 정리하고, 면접 답변으로 발전시켜 보세요." />
      <ExperienceManager initial={experiences} startNew={isNew === "1"} demo={v.demo} />
    </>
  );
}

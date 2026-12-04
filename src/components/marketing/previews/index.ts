import type { ComponentType } from "react";
import type { PreviewKey } from "@/content/landing";
import { ExperienceCardPreview } from "./ExperienceCardPreview";
import { ExpertReviewPreview } from "./ExpertReviewPreview";
import { FeedbackPreview } from "./FeedbackPreview";
import { RubricPreview } from "./RubricPreview";
import { VoicePracticePreview } from "./VoicePracticePreview";

/** landing.ts의 preview key → 컴포넌트. 키가 빠지면 타입 에러 */
export const previewComponents: Record<PreviewKey, ComponentType> = {
  rubric: RubricPreview,
  expertReview: ExpertReviewPreview,
  feedback: FeedbackPreview,
  voicePractice: VoicePracticePreview,
  experienceCard: ExperienceCardPreview,
};

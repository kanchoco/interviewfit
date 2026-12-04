import type { FeatureKey } from "@/config/featureAvailability";
import type { IconName } from "@/components/ui/Icon";

/* ───────── SEO ───────── */
export const seo = {
  title: "인터뷰핏 | 나만의 AI 승무원 면접 코치",
  description:
    "인터뷰핏은 국내 항공사를 지망하는 취업준비생을 위한 AI 기반 맞춤형 면접 연습 서비스입니다. 언제 어디서나 실전처럼 면접을 연습하고, 답변에서 부족한 점과 개선 방향을 구체적으로 확인하세요.",
} as const;

/* ───────── Hero ───────── */
export const hero = {
  eyebrow: "InterviewFit",
  titleLines: ["나만의 AI 승무원", "면접 코치"],
  lead: "언제 어디서나, 항공사 면접 튜터와 함께.",
  description:
    "인터뷰핏은 국내 항공사를 지망하는 취업준비생을 위한 AI 기반 맞춤형 면접 연습 서비스입니다. 학원이나 스터디에 참여할 시간이 부족한 승준생들도, 언제 어디서나 실전처럼 면접을 연습하고 자신의 답변에서 무엇이 부족한지, 어떻게 개선해야 하는지 구체적으로 확인할 수 있습니다.",
  primaryCta: "무료로 시작하기",
  secondaryCta: "서비스 자세히 보기",
} as const;

/* ───────── Manifesto ───────── */
export const manifesto = {
  srHeading: "인터뷰핏은 다섯 가지 차별화된 면접 경험을 제공합니다.",
  lines: ["막연한 조언보다 명확한 피드백을.", "반복적인 암기보다 나만의 스토리를."],
} as const;

/* ───────── Features ───────── */
export type PreviewKey = "rubric" | "expertReview" | "feedback" | "voicePractice" | "experienceCard";

export type FeatureTag = { icon: IconName; label: string };

export type FeatureNote = {
  /** 이 기능이 available이 아니면 note를 표시 */
  availability: FeatureKey;
  text: string;
};

export type Feature = {
  id: string;
  number: string;
  title: string;
  description: string;
  tags: [FeatureTag, FeatureTag];
  preview: PreviewKey;
  notes: FeatureNote[];
};

export const features: Feature[] = [
  {
    id: "data-based-evaluation",
    number: "01",
    title: "데이터 기반 평가",
    description:
      "실제 합격생의 면접 답변과 취업준비생의 모의면접 데이터를 기반으로 평가 기준을 설계합니다.",
    tags: [
      { icon: "database", label: "합격답변 데이터 기반" },
      { icon: "file", label: "평가 기준 명확화" },
    ],
    preview: "rubric",
    notes: [{ availability: "dataRubric", text: "합격생 답변 데이터는 확보 및 기준 검증 예정입니다." }],
  },
  {
    id: "expert-verification",
    number: "02",
    title: "AI와 면접관 출신 인간 전문가 검증",
    description:
      "승무원 면접 전문가가 평가 기준과 AI의 채점 결과를 정기적으로 검토하여 피드백의 신뢰도를 높입니다.",
    tags: [
      { icon: "user", label: "면접관 출신 전문가 검토" },
      { icon: "refresh", label: "평가 기준 정기 업데이트" },
    ],
    preview: "expertReview",
    notes: [{ availability: "expertReview", text: "전문가 검토는 제공 예정입니다." }],
  },
  {
    id: "detailed-feedback",
    number: "03",
    title: "구체적인 맞춤형 피드백",
    description:
      "단순한 점수 제공을 넘어 감점 사유, 해당 답변 구절, 개선 방향과 수정 예시까지 제공합니다.",
    tags: [
      { icon: "chat", label: "감점 사유와 근거 구절" },
      { icon: "pen", label: "개선 방향 및 수정 예시" },
    ],
    preview: "feedback",
    notes: [],
  },
  {
    id: "practical-practice",
    number: "04",
    title: "실전형 면접 연습",
    description:
      "음성 답변을 기반으로 답변 시간, 말하기 속도, 불필요한 습관어를 분석하며, 항공사별 면접 질문과 꼬리질문을 통해 실전 대응력을 높입니다.",
    tags: [
      { icon: "mic", label: "음성 기반 답변 분석" },
      { icon: "infinity", label: "실전형 반복 연습" },
    ],
    preview: "voicePractice",
    notes: [{ availability: "followUpQuestions", text: "항공사별 꼬리질문은 제공 예정입니다." }],
  },
  {
    id: "answer-design",
    number: "05",
    title: "나만의 답변 설계",
    description:
      "아르바이트, 봉사활동 등 개인의 경험을 바탕으로 정형화된 모범 답안이 아닌 자신만의 경쟁력 있는 답변을 완성하도록 돕습니다.",
    tags: [
      { icon: "folder", label: "경험 카드로 소재 정리" },
      { icon: "sparkles", label: "맞춤형 답변 구조 제안" },
    ],
    preview: "experienceCard",
    notes: [],
  },
];

/* ───────── Final CTA ───────── */
export const finalCta = {
  title: "당신의 경험을, 당신만의 답변으로.",
  /** 전문가 피드백 무료 제공이 확정되면 descriptionWithExpert 사용 */
  description: "지금 인터뷰핏에서 무료 모의면접을 경험하고, 한층 성장한 자신의 모습을 확인해 보세요.",
  descriptionWithExpert:
    "지금 인터뷰핏에서 무료 모의면접과 전문가 피드백을 경험하고, 한층 성장한 자신의 모습을 확인해 보세요.",
  expertPendingNote: "전문가 피드백 제공 예정",
  button: "무료로 시작하기",
} as const;

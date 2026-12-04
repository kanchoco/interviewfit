import type { IconName } from "@/components/ui/Icon";
import type { FeatureKey } from "@/config/featureAvailability";

/**
 * 요금제 콘텐츠.
 * 월 9,900원은 사업계획상의 기획 가격이다. 무료 체험 횟수, 단기 이용권·전문가 코칭 가격,
 * 이용 한도, 환불·해지 정책은 미확정이므로 여기서 만들어내지 않는다.
 */
export const pricingSeo = {
  title: "요금제 | 인터뷰핏",
  description:
    "인터뷰핏은 승무원 면접 준비에 꼭 필요한 기능을 하나의 구독으로 제공할 예정입니다. 요금제와 이용 옵션 준비 현황을 안내합니다.",
} as const;

export const pricingHero = {
  title: "필요한 만큼, 부담 없이 시작하세요.",
  description: "인터뷰핏은 승무원 면접 준비에 꼭 필요한 기능을 하나의 구독으로 제공합니다.",
} as const;

export type PlanFeature = { title: string; detail: string };

export type Plan = {
  id: string;
  name: string;
  /** 강조 카드는 시안처럼 아이콘 없이 가격을 앞세운다 */
  icon?: IconName;
  availability: FeatureKey;
  /** 가격이 확정되지 않았으면 생략 */
  price?: { label: string; note: string };
  description: string;
  features?: PlanFeature[];
  /** 강조 카드(블루 테두리). '인기' 같은 검증 불가 문구는 쓰지 않는다 */
  highlight?: boolean;
  /** 강조 카드 상단 라벨 */
  ribbon?: string;
  /** 결제 미연동 상태 안내 */
  statusNote?: string;
};

export const plansIntro = { heading: "인터뷰핏 요금제" } as const;

export const plans: Plan[] = [
  {
    id: "free",
    name: "무료 시작",
    icon: "user",
    availability: "freeTrial",
    description: "인터뷰핏의 핵심 기능을 가볍게 체험할 수 있도록 준비하고 있어요. 체험 횟수와 범위는 확정 후 안내해 드릴게요.",
  },
  {
    id: "monthly",
    name: "월 구독",
    availability: "monthlySubscription",
    price: { label: "월 9,900원", note: "현재 기획 중인 가격이에요" },
    description: "승무원 면접 준비에 필요한 핵심 기능을 하나의 구독으로 담을 예정이에요.",
    features: [
      { title: "AI 모의면접", detail: "항공사별 맞춤 질문" },
      { title: "답변 분석", detail: "구조 · 내용 · 전달력 평가" },
      { title: "피드백 리포트", detail: "감점 사유와 개선 방향" },
      { title: "경험 카드", detail: "나만의 답변 소재 관리" },
    ],
    highlight: true,
    ribbon: "기획 가격",
    statusNote: "결제 오픈 전이에요. 이용 한도와 구독 시작 시점은 확정 후 안내해 드릴게요.",
  },
  {
    id: "coaching",
    name: "전문가 코칭",
    icon: "chat",
    availability: "expertCoaching",
    description: "승무원 면접 전문가의 개별 피드백을 별도로 받을 수 있도록 준비하고 있어요. 가격과 이용 횟수는 아직 정해지지 않았어요.",
  },
];

export const moreOptions = {
  title: "다양한 이용 옵션도 준비 중이에요.",
  description: "단기 이용권, 기관·대학 라이선스 등 더 다양한 이용 형태를 준비하고 있어요. 가격과 제공 범위는 확정 후 안내해 드릴게요.",
  items: [
    { icon: "clock", label: "단기 이용권", availability: "shortTermPass" },
    { icon: "building", label: "기관·대학 라이선스", availability: "institutionLicense" },
  ] satisfies { icon: IconName; label: string; availability: FeatureKey }[],
  footnote: "구독 일시정지 기능은 검토 중이에요.",
} as const;

export type FaqItem = { id: string; question: string; answer: string };

export const faqIntro = { heading: "자주 묻는 질문" } as const;

export const faqs: FaqItem[] = [
  {
    id: "faq-features",
    question: "월 구독에는 어떤 기능이 포함되나요?",
    answer:
      "항공사 맞춤 모의면접, 답변 구조·내용·전달력 분석, 피드백 리포트, 경험 카드 기능을 담을 예정이에요. 월 9,900원은 현재 기획 중인 가격이며, 최종 가격과 이용 한도는 출시 전에 확정해 안내해 드릴게요.",
  },
  {
    id: "faq-free",
    question: "무료로 체험할 수 있나요?",
    answer: "무료 체험을 제공할 예정이에요. 체험 가능한 횟수와 범위는 아직 정해지지 않았으며, 확정되면 이 페이지에서 안내해 드릴게요.",
  },
  {
    id: "faq-coaching",
    question: "전문가 코칭은 언제 이용할 수 있나요?",
    answer: "승무원 면접 전문가의 검증·코칭 체계를 준비하고 있어요. 제공 일정과 가격은 아직 정해지지 않았어요.",
  },
  {
    id: "faq-cancel",
    question: "구독은 언제든지 해지할 수 있나요?",
    answer: "결제와 해지 정책은 결제 기능을 열기 전에 확정해, 이용약관과 함께 안내해 드릴게요.",
  },
];

export const pricingCta = {
  title: "지금, 인터뷰핏을 시작해보세요.",
  description: "나만의 AI 승무원 면접 코치와 함께 면접 준비를 시작해 보세요.",
} as const;

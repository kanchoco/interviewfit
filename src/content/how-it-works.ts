import type { IconName } from "@/components/ui/Icon";
import type { FeatureKey } from "@/config/featureAvailability";

export const howItWorksSeo = {
  title: "이용 방법 | 인터뷰핏",
  description:
    "가입부터 면접 연습, 피드백, 반복 훈련까지. 인터뷰핏으로 승무원 면접을 준비하는 4단계 이용 흐름을 안내합니다.",
} as const;

export const howItWorksHero = {
  eyebrow: "이용 방법",
  title: ["나만의 AI 승무원", "면접 코치"],
  description: "가입부터 면접 연습, 피드백, 반복 훈련까지 인터뷰핏으로 쉽고 체계적으로 준비할 수 있어요.",
  primaryCta: "무료로 시작하기",
  secondaryCta: "서비스 소개 보기",
} as const;

export const processIntro = {
  heading: "이용 흐름, 이렇게 진행돼요.",
  description: "인터뷰핏은 4단계의 간단한 과정으로, 실전 면접 준비를 시작할 수 있습니다.",
} as const;

export type ProcessPreviewKey = "onboarding" | "question" | "analysis" | "feedback";

export type ChecklistItem = {
  label: string;
  /** 지정한 기능이 planned 상태면 '제공 예정' 표시 */
  availability?: FeatureKey;
};

export type ProcessStep = {
  id: string;
  number: string;
  icon: IconName;
  /** 단계 카드에 두 줄로 표시 */
  cardTitle: [string, string];
  title: string;
  description: string;
  preview: ProcessPreviewKey;
  checks: ChecklistItem[];
};

export const processSteps: ProcessStep[] = [
  {
    id: "step-1",
    number: "01",
    icon: "user",
    cardTitle: ["회원가입 및", "초기 설정"],
    title: "회원가입 및 초기 설정",
    description:
      "간단한 회원가입 후, 목표 항공사와 지원 직무, 현재 준비 상황을 설정해 맞춤형 면접 연습을 준비해요. 경험 카드는 원할 때 선택해서 등록할 수 있어요.",
    preview: "onboarding",
    checks: [
      { label: "빠른 가입과 간단한 설정" },
      { label: "목표 항공사·직무 선택" },
      { label: "나의 준비 상황 입력" },
      { label: "경험 카드 선택 등록 (STAR)", availability: "answerDesign" },
    ],
  },
  {
    id: "step-2",
    number: "02",
    icon: "plane",
    cardTitle: ["맞춤 질문으로", "모의면접"],
    title: "맞춤 질문으로 모의면접",
    description: "선택한 항공사와 직무에 맞는 면접 질문으로, 제한 시간 안에 실전처럼 답변을 연습해요.",
    preview: "question",
    checks: [
      { label: "항공사별 맞춤 질문" },
      { label: "시간 제한이 있는 실전 형식" },
      { label: "음성 또는 텍스트로 답변", availability: "textAnswer" },
      { label: "꼬리질문으로 실전 대응력 강화", availability: "followUpQuestions" },
    ],
  },
  {
    id: "step-3",
    number: "03",
    icon: "chart",
    cardTitle: ["음성·답변", "분석"],
    title: "음성·답변 분석",
    description:
      "음성 답변을 기반으로 답변 시간, 말하기 속도, 불필요한 습관어 등을 분석하고, 구조·내용·전달력을 종합적으로 평가해요.",
    preview: "analysis",
    checks: [
      { label: "답변 시간·말 속도·습관어 분석", availability: "voiceAnalysis" },
      { label: "구조·내용·전달력 종합 평가" },
      { label: "답변 원문과 하이라이트 제공" },
    ],
  },
  {
    id: "step-4",
    number: "04",
    icon: "refresh",
    cardTitle: ["개선 피드백과", "반복 훈련"],
    title: "개선 피드백과 반복 훈련",
    description: "감점 사유와 구체적인 개선 방향을 확인하고, 같은 질문으로 다시 연습하며 답변을 완성해요.",
    preview: "feedback",
    checks: [
      { label: "감점 사유와 근거 구절 제시" },
      { label: "개선 방향과 수정 예시 제공" },
      { label: "같은 질문으로 반복 연습" },
      { label: "재답변 비교", availability: "answerRetryCompare" },
      { label: "전문가 개별 코멘트 (별도 제공)", availability: "expertReview" },
    ],
  },
];

export const howItWorksCta = {
  title: "지금, 인터뷰핏으로 면접 준비를 시작하세요.",
  description: "회원가입부터 면접 연습, 피드백까지. 체계적인 면접 준비를 지금 경험해 보세요.",
} as const;

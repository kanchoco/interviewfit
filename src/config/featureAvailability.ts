/**
 * 기능별 제공 상태.
 * - planned: 아직 운영 전, "제공 예정"으로 표시
 * - preview: 화면 예시만 존재, 실제 동작은 별도 단계
 * - available: 실제 서비스에서 제공 중
 *
 * 백엔드 확인 전 기본값은 preview/planned. 실제 제공이 확인되면 available로 바꾼다.
 */
export type Availability = "planned" | "preview" | "available";

const defaults = {
  /** 합격생 답변 데이터 기반 평가 기준 */
  dataRubric: "planned",
  /** 면접관 출신 전문가 검토 */
  expertReview: "planned",
  /** 감점 사유·근거 구절·수정 예시 피드백 */
  detailedFeedback: "preview",
  /** 음성 기반 답변 분석(답변 시간, 말하기 속도, 습관어) */
  voiceAnalysis: "preview",
  /** 항공사별 꼬리질문 */
  followUpQuestions: "planned",
  /** 경험 카드 · STAR 답변 설계 */
  answerDesign: "preview",
  /** 무료 체험에 전문가 피드백 포함 여부 */
  freeExpertFeedback: "planned",
} as const satisfies Record<string, Availability>;

export type FeatureKey = keyof typeof defaults;

/** 넓은 타입으로 노출해 상태 값을 바꿔도 비교 로직이 그대로 동작하게 한다 */
export const featureAvailability: Record<FeatureKey, Availability> = defaults;

export function isAvailable(key: FeatureKey): boolean {
  return featureAvailability[key] === "available";
}

export const availabilityLabel: Record<Availability, string> = {
  planned: "제공 예정",
  preview: "화면 예시",
  available: "제공 중",
};

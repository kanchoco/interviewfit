import type { DimensionKey } from "@/domain/evaluation";

/**
 * 평가 기준. 합격 데이터·전문가 검수 전의 '연습용 기준'이며 버전이 다르면 점수를 직접 비교하지 않는다.
 */
export const currentRubric = {
  version: "practice-0.1",
  label: "검증 전 연습용 기준",
  weights: { structure: 1, content: 1, delivery: 1 } satisfies Record<DimensionKey, number>,
  dimensions: {
    structure: "결론 제시, 근거, 마무리의 흐름이 분명한가",
    content: "질문 의도에 맞고, 답변에 언급한 실제 경험이 구체적인가",
    delivery: "문장이 간결하고 불필요한 언어 습관이 적은가 (음성·전사 기준)",
  } satisfies Record<DimensionKey, string>,
} as const;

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

/** 발표용 합성 샘플의 모의 기준 (AI·전문가 평가 아님) */
export const sampleRubric = { version: "demo-common-v1", label: "발표용 모의 기준" } as const;

/** 평가 기준 버전 → 화면 표시 이름. 버전이 다르면 점수를 섞지 않는다 */
export function rubricLabel(version: string | null | undefined): string {
  if (version === currentRubric.version) return currentRubric.label;
  if (version === sampleRubric.version) return sampleRubric.label;
  return version ? `평가 기준 ${version}` : currentRubric.label;
}

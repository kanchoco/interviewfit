import seed from "./airlines.seed.json";

/**
 * 항공사 설정의 단일 source of truth.
 * - 모두 국내 항공사로 표시하며 LCC/FSC로 일괄 분류하지 않는다.
 * - 공식 로고는 확보 전이므로 공통 plane 아이콘 + 항공사명으로 표시한다.
 * - rubricStatus가 "generic"이면 항공사별 검수 질문/기준이 없다는 뜻이며 '공통 연습 질문'으로 안내한다.
 */
export type RubricStatus = "generic" | "reviewed";

export type Airline = {
  id: string;
  name: string;
  /** 검색용 별칭 (예: 트리니티항공 ← 티웨이항공) */
  aliases: string[];
  rubricStatus: RubricStatus;
  enabled: boolean;
  /** 향후 확장: 질문/기준 출처와 검수일 */
  source?: string;
  reviewedAt?: string | null;
  rubricVersion?: string | null;
};

export const airlines: readonly Airline[] = (seed as Airline[]).map((a) => ({
  ...a,
  aliases: [...a.aliases],
}));

export const enabledAirlines = airlines.filter((a) => a.enabled);

const byId = new Map(airlines.map((a) => [a.id, a]));

export function getAirline(id: string | null | undefined): Airline | null {
  if (!id) return null;
  return byId.get(id) ?? null;
}

export function isValidAirlineId(id: unknown): id is string {
  return typeof id === "string" && !!byId.get(id)?.enabled;
}

function normalize(s: string) {
  return s.replace(/\s+/g, "").toLowerCase();
}

/** 이름과 별칭 모두에서 부분 일치 검색 */
export function searchAirlines(query: string, list: readonly Airline[] = enabledAirlines): Airline[] {
  const q = normalize(query);
  if (!q) return [...list];
  return list.filter((a) => [a.name, ...a.aliases].some((n) => normalize(n).includes(q)));
}

/** 검색어가 별칭으로만 일치했는지 (예: "티웨이" → 트리니티항공, 구 티웨이항공) */
export function matchedAlias(airline: Airline, query: string): string | null {
  const q = normalize(query);
  if (!q || normalize(airline.name).includes(q)) return null;
  return airline.aliases.find((al) => normalize(al).includes(q)) ?? null;
}

export function questionSourceLabel(airline: Airline | null): string {
  return airline?.rubricStatus === "reviewed" ? `${airline.name} 검수 질문` : "공통 연습 질문";
}

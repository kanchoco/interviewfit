/**
 * 답변 평가 결과 스키마와 규칙 기반 지표.
 * - 점수는 0~100, 측정 불가는 null
 * - 근거 구절(evidence)은 실제 전사문에 존재하는 구절만 남긴다
 * - 불필요한 언어 습관은 '후보'이며 맥락상 의미 있는 '그', '저'는 무조건 감점하지 않는다
 */

export type DimensionKey = "structure" | "content" | "delivery";

export const dimensionLabels: Record<DimensionKey, string> = {
  structure: "답변 구조",
  content: "내용 적합성",
  delivery: "전달력",
};

export type Evidence = { quote: string; startChar: number; endChar: number };

export type DimensionResult = {
  key: DimensionKey;
  score: number | null;
  reason: string;
  evidence: Evidence[];
};

export type HabitKind = "filler" | "repetition" | "connector";

export const habitKindLabels: Record<HabitKind, string> = {
  filler: "습관어",
  repetition: "불필요한 반복",
  connector: "장황한 연결 표현",
};

export type Habit = {
  kind: HabitKind;
  quote: string;
  startChar: number;
  suggestion: string;
  confidence: "high" | "medium" | "low";
};

export type EvaluationResult = {
  rubricVersion: string;
  modelVersion: string;
  evaluatedAt: string;
  dimensions: DimensionResult[];
  strengths: string[];
  improvements: string[];
  habits: Habit[];
  revisionExample: string | null;
  limitations: string[];
  /** 전문가 검토 상태. 전문가 연동 전에는 항상 not_requested */
  expertReview: "not_requested" | "pending" | "reviewed";
};

/* ───────── 근거 구절 검증 ───────── */

/** 공백 차이를 허용해 전사문에서 구절 위치를 찾는다. 없으면 null */
export function locateQuote(transcript: string, quote: string): Evidence | null {
  const q = quote.trim().replace(/^["'“”‘’]+|["'“”‘’]+$/g, "");
  if (q.length < 2) return null;
  const direct = transcript.indexOf(q);
  if (direct >= 0) return { quote: q, startChar: direct, endChar: direct + q.length };
  // 공백 정규화 후 재검색
  const escaped = q
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))
    .join("\\s+");
  const m = new RegExp(escaped).exec(transcript);
  if (!m) return null;
  return { quote: m[0], startChar: m.index, endChar: m.index + m[0].length };
}

/* ───────── 불필요한 언어 습관 (규칙 기반 후보) ───────── */

type Rule = { re: RegExp; kind: HabitKind; confidence: Habit["confidence"]; suggestion: string };

const habitRules: Rule[] = [
  // 독립된 '음', '어', '으음' 등 (단어 경계)
  {
    re: /(?<![가-힣])(음+|으음|어+|으+|아+)(?=[\s,.…~]|$)/g,
    kind: "filler",
    confidence: "high",
    suggestion: "말을 고를 때는 습관어 대신 짧게 멈췄다가 이어가 보세요.",
  },
  // 머뭇거림 표시가 붙은 '그', '저', '저기' (예: "그...", "저, ") — 지시어로 쓰인 '그 경험'은 제외
  {
    re: /(?<![가-힣])(그|저|저기|그게|뭐)(?=\s*(\.{2,}|…|,))/g,
    kind: "filler",
    confidence: "medium",
    suggestion: "머뭇거리는 표현은 빼고 핵심 단어로 바로 시작해 보세요.",
  },
  // 맥락에 따라 습관어일 수 있는 부사
  {
    re: /(?<![가-힣])(약간|이제|막|뭔가|좀)(?=\s)/g,
    kind: "filler",
    confidence: "low",
    suggestion: "의미 없이 반복된다면 빼도 문장이 자연스러운지 확인해 보세요.",
  },
  // 장황한 연결 표현
  {
    re: /(그래서\s*그|그러니까|그런데\s*이제|그리고\s*또|어떻게\s*보면)/g,
    kind: "connector",
    confidence: "medium",
    suggestion: "연결어를 줄이고 문장을 짧게 끊으면 전달이 명확해져요.",
  },
];

/** 같은 어절이 연속으로 반복되는 경우 (예: "제가 제가") */
const repetitionRe = /(?<![가-힣A-Za-z])([가-힣A-Za-z]{1,6})(\s+\1)+(?=[\s,.…]|$)/g;

export function detectHabits(transcript: string): Habit[] {
  const out: Habit[] = [];
  for (const rule of habitRules) {
    rule.re.lastIndex = 0;
    let m: RegExpExecArray | null;
    while ((m = rule.re.exec(transcript))) {
      out.push({ kind: rule.kind, quote: m[0], startChar: m.index, suggestion: rule.suggestion, confidence: rule.confidence });
    }
  }
  repetitionRe.lastIndex = 0;
  let r: RegExpExecArray | null;
  while ((r = repetitionRe.exec(transcript))) {
    out.push({
      kind: "repetition",
      quote: r[0],
      startChar: r.index,
      suggestion: `'${r[1]}'를 한 번만 말하고 이어가 보세요.`,
      confidence: "high",
    });
  }
  // 같은 위치 중복 제거 후 위치순 정렬
  const uniq = new Map<string, Habit>();
  for (const h of out) uniq.set(`${h.startChar}:${h.quote}`, h);
  return [...uniq.values()].sort((a, b) => a.startChar - b.startChar);
}

/** 확신도 높음·보통 후보만 집계 (낮음은 참고용) */
export function countedHabits(habits: Habit[]): Habit[] {
  return habits.filter((h) => h.confidence !== "low");
}

/* ───────── 점수 / 스키마 검증 ───────── */

const isScore = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v) && v >= 0 && v <= 100;

/** rubric 가중치에 따라 총점 계산. 하나라도 측정 불가면 null */
export function totalScore(dims: DimensionResult[], weights: Record<DimensionKey, number>): number | null {
  let sum = 0;
  let w = 0;
  for (const key of Object.keys(weights) as DimensionKey[]) {
    const d = dims.find((x) => x.key === key);
    if (!d || d.score === null) return null;
    sum += d.score * weights[key];
    w += weights[key];
  }
  return w > 0 ? Math.round(sum / w) : null;
}

export type ValidationIssue = string;

/**
 * 모델 출력(신뢰할 수 없는 JSON)을 검증해 EvaluationResult로 정규화한다.
 * - 점수 범위 밖이면 null
 * - 전사문에 없는 근거 구절은 버린다
 */
export function sanitizeModelEvaluation(
  raw: unknown,
  transcript: string,
): { dimensions: DimensionResult[]; strengths: string[]; improvements: string[]; revisionExample: string | null; issues: ValidationIssue[] } {
  const issues: ValidationIssue[] = [];
  const obj = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const dimsRaw = Array.isArray(obj.dimensions) ? obj.dimensions : [];
  const keys: DimensionKey[] = ["structure", "content", "delivery"];

  const dimensions: DimensionResult[] = keys.map((key) => {
    const d = dimsRaw.find((x) => x && typeof x === "object" && (x as { key?: unknown }).key === key) as
      | Record<string, unknown>
      | undefined;
    if (!d) {
      issues.push(`${key}: 누락`);
      return { key, score: null, reason: "평가 결과가 없어요.", evidence: [] };
    }
    const score = isScore(d.score) ? Math.round(d.score) : null;
    if (d.score !== null && d.score !== undefined && score === null) issues.push(`${key}: 점수 범위 오류`);
    const evidence: Evidence[] = [];
    for (const e of Array.isArray(d.evidence) ? d.evidence : []) {
      const quote = typeof e === "string" ? e : typeof (e as { quote?: unknown })?.quote === "string" ? (e as { quote: string }).quote : "";
      const located = quote ? locateQuote(transcript, quote) : null;
      if (located) evidence.push(located);
      else if (quote) issues.push(`${key}: 전사문에 없는 근거 구절 제거`);
    }
    return { key, score, reason: typeof d.reason === "string" ? d.reason.slice(0, 400) : "", evidence: evidence.slice(0, 3) };
  });

  const strList = (v: unknown) =>
    (Array.isArray(v) ? v : []).filter((s): s is string => typeof s === "string").map((s) => s.slice(0, 300)).slice(0, 5);

  return {
    dimensions,
    strengths: strList(obj.strengths),
    improvements: strList(obj.improvements),
    revisionExample: typeof obj.revisionExample === "string" ? obj.revisionExample.slice(0, 1200) : null,
    issues,
  };
}

/** 이전/현재 답변 점수 비교는 같은 rubric 버전일 때만 */
export function comparable(a: EvaluationResult | null, b: EvaluationResult | null): boolean {
  return !!a && !!b && a.rubricVersion === b.rubricVersion;
}

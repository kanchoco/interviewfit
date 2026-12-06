/**
 * 경험 카드. 사용자가 직접 입력한 원본만 저장하며, AI 제안은 별도 필드/화면으로 분리한다.
 * 입력 내용은 명령이 아닌 데이터로만 취급한다.
 */
export type Experience = {
  id: string;
  userId: string;
  title: string;
  tags: string[];
  situation: string;
  task: string;
  action: string;
  result: string;
  lesson: string;
  createdAt: string;
  updatedAt: string;
  /** 발표용 합성 샘플 카드 */
  isSample?: boolean;
};

export type ExperienceInput = Pick<Experience, "title" | "tags" | "situation" | "task" | "action" | "result" | "lesson">;

export const experienceLimits = { title: 60, field: 600, tag: 20, tags: 6 } as const;

export const starLabels = [
  { key: "situation", letter: "S", label: "상황", hint: "어떤 상황이었나요?" },
  { key: "task", letter: "T", label: "과제", hint: "어떤 역할이나 과제를 맡았나요?" },
  { key: "action", letter: "A", label: "행동", hint: "구체적으로 무엇을 했나요?" },
  { key: "result", letter: "R", label: "결과", hint: "어떤 결과가 있었나요?" },
] as const;

const clean = (v: unknown, max: number) =>
  typeof v === "string" ? v.replace(/\u0000/g, "").trim().slice(0, max) : "";

/** 신뢰할 수 없는 입력을 검증·정규화. 오류가 있으면 errors에 담는다 */
export function parseExperienceInput(raw: unknown): { value: ExperienceInput; errors: Record<string, string> } {
  const o = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const tags = (Array.isArray(o.tags) ? o.tags : typeof o.tags === "string" ? o.tags.split(",") : [])
    .map((t) => clean(t, experienceLimits.tag).replace(/^#/, ""))
    .filter(Boolean);
  const value: ExperienceInput = {
    title: clean(o.title, experienceLimits.title),
    tags: [...new Set(tags)].slice(0, experienceLimits.tags),
    situation: clean(o.situation, experienceLimits.field),
    task: clean(o.task, experienceLimits.field),
    action: clean(o.action, experienceLimits.field),
    result: clean(o.result, experienceLimits.field),
    lesson: clean(o.lesson, experienceLimits.field),
  };
  const errors: Record<string, string> = {};
  if (!value.title) errors.title = "제목을 입력해 주세요.";
  if (![value.situation, value.task, value.action, value.result].some(Boolean))
    errors.star = "S·T·A·R 중 하나 이상을 입력해 주세요.";
  return { value, errors };
}

export function matchesExperience(e: Experience, q: string): boolean {
  const s = q.trim().toLowerCase();
  if (!s) return true;
  return [e.title, ...e.tags, e.situation, e.task, e.action, e.result, e.lesson].some((f) => f.toLowerCase().includes(s));
}

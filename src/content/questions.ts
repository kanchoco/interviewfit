import type { InterviewType } from "@/config/interview-policy";
import type { InterviewSession, SessionQuestion } from "@/domain/interview";

/**
 * 공통 연습 질문 은행.
 * 특정 항공사의 실제 기출이나 검수 완료 질문이 아니다 (airlineId: null, verifiedAt: null).
 * 항공사별 검수 질문이 생기면 airlineId·source·verifiedAt을 채워 추가한다.
 */
export type QuestionCategory = "intro" | "motivation" | "personality" | "situation" | "service" | "experience";

export type Question = {
  id: string;
  airlineId: string | null;
  type: InterviewType;
  category: QuestionCategory;
  text: string;
  guide: string[];
  /** 꼬리질문 (기본 문항당 최대 1개 사용) */
  followUps: { id: string; text: string }[];
  source: "interviewfit-common";
  verifiedAt: string | null;
};

export const categoryLabels: Record<QuestionCategory, string> = {
  intro: "자기소개",
  motivation: "지원동기",
  personality: "인성",
  situation: "상황 대응",
  service: "서비스",
  experience: "경험",
};

const q = (
  id: string,
  type: InterviewType,
  category: QuestionCategory,
  text: string,
  guide: string[],
  followUps: [string, string][] = [],
): Question => ({
  id,
  airlineId: null,
  type,
  category,
  text,
  guide,
  followUps: followUps.map(([fid, ftext]) => ({ id: fid, text: ftext })),
  source: "interviewfit-common",
  verifiedAt: null,
});

export const questions: Question[] = [
  q("b-intro-1", "basic", "intro", "간단하게 자기소개 해주세요.", ["면접 시간에 맞춰 40~60초 내외로 답변해 보세요.", "경험과 강점을 승무원 직무와 연결해 구체적으로 말해 보세요."], [["b-intro-1-f", "방금 말씀하신 강점이 드러난 경험을 하나 더 말씀해 주세요."]]),
  q("b-mot-1", "basic", "motivation", "승무원을 지원하게 된 동기는 무엇인가요?", ["결론(지원 동기)을 먼저 말하고 계기가 된 경험을 이어서 말해 보세요."], [["b-mot-1-f", "그 동기가 생긴 뒤 준비를 위해 어떤 노력을 했나요?"]]),
  q("b-mot-2", "basic", "motivation", "우리 항공사에 지원한 이유를 말씀해 주세요.", ["지원 항공사에 대해 직접 확인한 사실을 근거로 말해 보세요.", "확인하지 않은 정보는 단정하지 않는 것이 좋아요."], [["b-mot-2-f", "입사 후 가장 먼저 해보고 싶은 일은 무엇인가요?"]]),
  q("b-per-1", "basic", "personality", "본인의 장점과 단점을 말씀해 주세요.", ["단점은 개선을 위해 실제로 한 노력과 함께 말해 보세요."], [["b-per-1-f", "그 단점 때문에 어려움을 겪었던 경험이 있나요?"]]),
  q("b-per-2", "basic", "personality", "팀워크를 발휘했던 경험을 말씀해 주세요.", ["본인의 역할과 행동이 드러나도록 말해 보세요."], [["b-per-2-f", "그 과정에서 의견이 달랐던 팀원은 어떻게 설득했나요?"]]),
  q("a-sit-1", "advanced", "situation", "기내에서 승객 간 갈등이 발생하면 어떻게 대응하시겠어요?", ["상황 파악, 우선순위, 해결 순서로 답변해 보세요."], [["a-sit-1-f", "두 승객 모두 양보하지 않는다면 어떻게 하시겠어요?"]]),
  q("a-sit-2", "advanced", "situation", "고객과의 갈등 상황을 해결한 경험이 있다면 구체적으로 말씀해 주세요.", ["실제 경험의 상황과 본인의 행동을 구체적으로 말해 보세요."], [["a-sit-2-f", "그 상황에서 가장 어려웠던 점은 무엇이었나요?"]]),
  q("a-svc-1", "advanced", "service", "본인이 생각하는 좋은 서비스란 무엇인가요?", ["정의를 먼저 말하고 직접 경험한 사례로 뒷받침해 보세요."], [["a-svc-1-f", "그 서비스를 기내에서 실천한다면 어떤 모습일까요?"]]),
  q("a-svc-2", "advanced", "service", "규정 때문에 승객의 요청을 들어줄 수 없을 때 어떻게 하시겠어요?", ["규정 준수와 대안 제시를 함께 말해 보세요."], [["a-svc-2-f", "승객이 계속 불만을 표시한다면요?"]]),
  q("c-exp-1", "custom", "experience", "선택한 경험에서 본인이 맡은 역할과 그 결과를 말씀해 주세요.", ["경험 카드의 S·T·A·R 순서로 정리해 말해 보세요."], [["c-exp-1-f", "그 경험에서 배운 점을 승무원 업무에 어떻게 적용할 수 있을까요?"]]),
  q("c-exp-2", "custom", "experience", "선택한 경험에서 예상치 못한 문제가 생겼을 때 어떻게 해결했나요?", ["문제, 판단 근거, 행동, 결과 순서로 말해 보세요."], [["c-exp-2-f", "다시 같은 상황이 온다면 무엇을 다르게 하시겠어요?"]]),
  q("c-exp-3", "custom", "experience", "선택한 경험을 통해 성장한 점을 말씀해 주세요.", ["경험 전과 후의 변화가 드러나게 말해 보세요."], []),
];

const byId = new Map<string, Question>();
const followUpParent = new Map<string, Question>();
for (const item of questions) {
  byId.set(item.id, item);
  for (const f of item.followUps) followUpParent.set(f.id, item);
}

export type ResolvedQuestion = {
  id: string;
  text: string;
  category: QuestionCategory;
  categoryLabel: string;
  type: InterviewType;
  guide: string[];
  isFollowUp: boolean;
  parentId: string | null;
  airlineId: string | null;
  source: Question["source"] | "sample-fixture";
  /** 질문 출처 안내 문구 (샘플 질문은 저장된 문구) */
  sourceLabel: string;
  verifiedAt: string | null;
};

const commonSourceLabel = "인터뷰핏 공통 연습 질문 (실제 기출 아님)";

export function resolveQuestion(id: string): ResolvedQuestion | null {
  const base = byId.get(id);
  if (base) return { id, text: base.text, category: base.category, categoryLabel: categoryLabels[base.category], type: base.type, guide: base.guide, isFollowUp: false, parentId: null, airlineId: base.airlineId, source: base.source, sourceLabel: commonSourceLabel, verifiedAt: base.verifiedAt };
  const parent = followUpParent.get(id);
  if (!parent) return null;
  const f = parent.followUps.find((x) => x.id === id)!;
  return { id, text: f.text, category: parent.category, categoryLabel: categoryLabels[parent.category], type: parent.type, guide: ["앞선 답변과 이어지도록 짧고 구체적으로 답해 보세요."], isFollowUp: true, parentId: parent.id, airlineId: parent.airlineId, source: parent.source, sourceLabel: commonSourceLabel, verifiedAt: parent.verifiedAt };
}

/**
 * 세션에 저장된 질문을 해석한다. 질문 은행에 있으면 은행 문구를, 없으면 세션에 저장된 문구(snapshot)를 쓴다.
 * (발표용 샘플 질문은 질문 은행이 아니라 DB의 세션 기록에만 존재)
 */
export function resolveSessionQuestion(sq: SessionQuestion): ResolvedQuestion | null {
  const fromBank = resolveQuestion(sq.questionId);
  if (fromBank) return fromBank;
  if (!sq.snapshot) return null;
  return {
    id: sq.questionId,
    text: sq.snapshot.text,
    category: "experience",
    categoryLabel: sq.snapshot.categoryLabel,
    type: "basic",
    guide: ["결론을 먼저 말하고 실제 경험의 상황·행동·결과 순서로 답해 보세요."],
    isFollowUp: false,
    parentId: null,
    airlineId: null,
    source: "sample-fixture",
    sourceLabel: sq.snapshot.source,
    verifiedAt: null,
  };
}

/** 세션 안에서 질문 ID 해석 (기본 문항, 꼬리질문, 샘플 질문) */
export function resolveQuestionInSession(session: Pick<InterviewSession, "questions">, questionId: string): ResolvedQuestion | null {
  const sq = session.questions.find((x) => x.questionId === questionId);
  if (sq) return resolveSessionQuestion(sq);
  return resolveQuestion(questionId);
}

/** 여러 세션의 질문을 한 번에 해석하는 조회표 (대시보드·추천 화면용) */
export function questionLookup(sessions: Pick<InterviewSession, "questions">[]): (questionId: string) => ResolvedQuestion | null {
  const snap = new Map<string, SessionQuestion>();
  for (const s of sessions) for (const q of s.questions) if (q.snapshot && !snap.has(q.questionId)) snap.set(q.questionId, q);
  return (id) => resolveQuestion(id) ?? (snap.has(id) ? resolveSessionQuestion(snap.get(id)!) : null);
}

/** 항공사·유형에 맞는 질문 선택. 항공사별 검수 질문이 없으면 공통 질문을 사용 */
export function pickQuestions(airlineId: string, type: InterviewType, count: number, seed = Date.now()): Question[] {
  const pool = questions.filter((x) => x.type === type && (x.airlineId === null || x.airlineId === airlineId));
  const specific = pool.filter((x) => x.airlineId === airlineId);
  const ordered = [...specific, ...pool.filter((x) => x.airlineId === null)];
  // 기본 면접은 자기소개를 첫 문항으로 고정, 나머지는 seed로 순환
  const head = type === "basic" ? ordered.filter((x) => x.category === "intro") : [];
  const rest = ordered.filter((x) => !head.includes(x));
  const offset = rest.length ? Math.abs(Math.floor(seed)) % rest.length : 0;
  const rotated = [...rest.slice(offset), ...rest.slice(0, offset)];
  return [...head, ...rotated].slice(0, count);
}

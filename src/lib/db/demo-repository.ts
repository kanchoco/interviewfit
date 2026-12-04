import { currentRubric } from "@/content/rubrics";
import { detectHabits, type EvaluationResult } from "@/domain/evaluation";
import type { Answer, InterviewSession } from "@/domain/interview";
import type { Experience } from "@/domain/experience";
import { DemoReadOnlyError, type EvaluationRecord, type Repository } from "./types";

/**
 * 데모 모드 전용 샘플 데이터 (읽기 전용).
 * 실제 사용자 기록이 아니며, 모든 화면에 '샘플 데이터' 배너가 함께 표시된다.
 * 점수와 문장은 화면 확인용으로 만든 가상의 값이다.
 */
export const DEMO_USER_ID = "demo-user";

const DAY = 24 * 60 * 60 * 1000;

function build(now = Date.now()) {
  const iso = (msAgo: number) => new Date(now - msAgo).toISOString();

  const experiences: Experience[] = [
    {
      id: "demo-exp-cafe",
      userId: DEMO_USER_ID,
      title: "카페 아르바이트 경험",
      tags: ["고객 응대", "팀워크"],
      situation: "주말 오후 주문이 몰려 대기 시간이 길어지며 고객 불만이 생겼습니다.",
      task: "홀 담당으로서 대기 고객을 응대하고 주문 흐름을 정리해야 했습니다.",
      action: "대기 순서를 안내하는 메모를 만들고, 팀원과 음료 제조·포장 역할을 나눴습니다.",
      result: "그날 이후 주말 근무 때 같은 방식으로 역할을 나눠 운영했습니다.",
      lesson: "바쁠수록 먼저 상황을 설명하는 것이 고객의 불안을 줄인다는 점을 배웠습니다.",
      createdAt: iso(12 * DAY),
      updatedAt: iso(3 * DAY),
    },
    {
      id: "demo-exp-volunteer",
      userId: DEMO_USER_ID,
      title: "지역 아동센터 봉사",
      tags: ["봉사", "책임감"],
      situation: "아이들의 학습 진도가 서로 달라 수업 진행이 어려웠습니다.",
      task: "보조 교사로서 개별 학습을 도와야 했습니다.",
      action: "아이별 진도표를 만들어 담당 선생님과 공유했습니다.",
      result: "",
      lesson: "",
      createdAt: iso(20 * DAY),
      updatedAt: iso(20 * DAY),
    },
  ];

  const s1: InterviewSession = {
    id: "demo-session-1",
    userId: DEMO_USER_ID,
    airlineId: "ke",
    type: "basic",
    mode: "mock",
    inputMode: "voice",
    experienceIds: ["demo-exp-cafe"],
    questions: [
      { questionId: "b-intro-1", parentQuestionId: null },
      { questionId: "b-mot-1", parentQuestionId: null },
      { questionId: "b-per-2", parentQuestionId: null },
    ],
    status: "completed",
    createdAt: iso(1 * DAY + 3600_000),
    completedAt: iso(1 * DAY),
  };
  const s2: InterviewSession = {
    id: "demo-session-2",
    userId: DEMO_USER_ID,
    airlineId: "tw",
    type: "advanced",
    mode: "mock",
    inputMode: "voice",
    experienceIds: [],
    questions: [{ questionId: "a-sit-2", parentQuestionId: null }],
    status: "completed",
    createdAt: iso(8 * DAY),
    completedAt: iso(8 * DAY - 600_000),
  };

  const mk = (p: Partial<Answer> & Pick<Answer, "id" | "sessionId" | "questionId" | "transcript" | "activeMs" | "submittedAt">): Answer => ({
    userId: DEMO_USER_ID,
    attempt: 1,
    parentAnswerId: null,
    mode: "voice",
    durationSource: "client_clamped",
    audioKey: null,
    audioMime: null,
    transcriptSource: "stt",
    segments: null,
    status: "answered",
    error: null,
    idempotencyKey: p.id,
    ...p,
  });

  const answers: Answer[] = [
    mk({
      id: "demo-a1",
      sessionId: s1.id,
      questionId: "b-intro-1",
      activeMs: 58_000,
      submittedAt: iso(1 * DAY + 3000_000),
      transcript:
        "안녕하십니까. 음 저는 사람을 먼저 살피는 지원자입니다. 카페 아르바이트를 하면서 주말에 주문이 몰렸을 때, 대기 순서를 안내하는 메모를 만들고 팀원과 역할을 나눴습니다. 그 경험으로 바쁠수록 먼저 상황을 설명하는 것이 중요하다는 것을 배웠습니다.",
    }),
    mk({
      id: "demo-a2",
      sessionId: s1.id,
      questionId: "b-mot-1",
      activeMs: 34_000,
      submittedAt: iso(1 * DAY + 2400_000),
      transcript: "어 저는 어릴 때부터 그... 승무원이라는 직업에 관심이 있었고, 이제 약간 사람을 돕는 일을 하고 싶어서 지원하게 되었습니다.",
    }),
    mk({
      id: "demo-a3",
      sessionId: s1.id,
      questionId: "b-mot-1",
      attempt: 2,
      parentAnswerId: "demo-a2",
      activeMs: 47_000,
      submittedAt: iso(1 * DAY + 1800_000),
      transcript:
        "저는 사람을 돕는 일을 직업으로 삼고 싶어 승무원을 지원했습니다. 카페 아르바이트에서 대기 고객에게 먼저 상황을 설명했을 때 불만이 줄어드는 것을 보고, 서비스가 곧 안심을 주는 일이라고 느꼈습니다.",
    }),
    mk({
      id: "demo-a4",
      sessionId: s1.id,
      questionId: "b-per-2",
      activeMs: 66_000,
      submittedAt: iso(1 * DAY + 1200_000),
      transcript:
        "팀원들과 협력해서 일을 진행했고, 좋은 결과를 얻었습니다. 그래서 그 경험을 통해 저는 저는 팀워크가 중요하다는 것을 알게 되었고 그리고 또 서로 역할을 나누는 것이 중요하다고 생각합니다.",
    }),
    mk({
      id: "demo-a5",
      sessionId: s2.id,
      questionId: "a-sit-2",
      activeMs: 52_000,
      submittedAt: iso(8 * DAY - 300_000),
      transcript:
        "카페에서 주문이 늦어져 화가 난 고객이 계셨습니다. 음 먼저 사과드리고 예상 대기 시간을 말씀드렸고, 음료가 나오기 전까지 중간에 한 번 더 진행 상황을 안내했습니다.",
    }),
  ];

  const scores: Record<string, [number, number, number]> = {
    "demo-a1": [78, 74, 70],
    "demo-a2": [60, 58, 55],
    "demo-a3": [76, 72, 71],
    "demo-a4": [62, 60, 58],
    "demo-a5": [74, 70, 72],
  };

  const evaluations: EvaluationRecord[] = answers.map((a) => {
    const [st, co, de] = scores[a.id];
    const result: EvaluationResult = {
      rubricVersion: currentRubric.version,
      modelVersion: "demo-sample",
      evaluatedAt: a.submittedAt,
      dimensions: [
        { key: "structure", score: st, reason: "샘플 평가 문장입니다.", evidence: [] },
        { key: "content", score: co, reason: "샘플 평가 문장입니다.", evidence: [] },
        { key: "delivery", score: de, reason: "샘플 평가 문장입니다.", evidence: [] },
      ],
      strengths: ["질문에 대한 답을 첫 문장에서 밝혔어요. (샘플)"],
      improvements: ["경험 속 본인의 행동을 한 문장 더 구체적으로 말해 보세요. (샘플)"],
      habits: detectHabits(a.transcript ?? ""),
      revisionExample: null,
      limitations: ["데모용 샘플 평가이며 실제 AI 평가 결과가 아니에요."],
      expertReview: "not_requested",
    };
    // 근거 구절은 실제 전사문에서 찾아 넣는다
    const t = a.transcript ?? "";
    const firstSentence = t.split(/(?<=[.?!])\s/)[0];
    if (firstSentence) {
      const start = t.indexOf(firstSentence);
      result.dimensions[0].evidence = [{ quote: firstSentence, startChar: start, endChar: start + firstSentence.length }];
    }
    return {
      id: `demo-eval-${a.id}`,
      answerId: a.id,
      userId: DEMO_USER_ID,
      rubricVersion: currentRubric.version,
      modelVersion: "demo-sample",
      result,
      createdAt: a.submittedAt,
    };
  });

  return { experiences, sessions: [s1, s2], answers, evaluations };
}

const ro = async (): Promise<never> => {
  throw new DemoReadOnlyError();
};

export const demoRepository: Repository = {
  kind: "demo",
  getProfile: async () => ({ userId: DEMO_USER_ID, displayName: null, targetAirlineId: "ke", updatedAt: new Date().toISOString() }),
  upsertProfile: ro,
  listExperiences: async () => build().experiences,
  getExperience: async (_u, id) => build().experiences.find((e) => e.id === id) ?? null,
  createExperience: ro,
  updateExperience: ro,
  deleteExperience: ro,
  createSession: ro,
  getSession: async (_u, id) => build().sessions.find((s) => s.id === id) ?? null,
  listSessions: async () => build().sessions.sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
  updateSession: ro,
  listAnswers: async (_u, f) => build().answers.filter((a) => !f?.sessionId || a.sessionId === f.sessionId),
  getAnswer: async (_u, id) => build().answers.find((a) => a.id === id) ?? null,
  findAnswerByIdempotencyKey: async () => null,
  createAnswer: ro,
  updateAnswer: ro,
  saveEvaluation: ro,
  listEvaluations: async () => build().evaluations,
  listConsents: async () => [],
  setConsent: ro,
  deleteAllUserData: ro,
};

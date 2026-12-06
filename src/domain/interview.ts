import type { InterviewType } from "@/config/interview-policy";

/** 답변 상태 머신 (클라이언트 녹음 단계 + 서버 처리 단계) */
export const answerStatuses = [
  "created",
  "ready",
  "recording",
  "paused",
  "recorded",
  "uploading",
  "transcribing",
  "evaluating",
  "answered",
  "failed",
] as const;
export type AnswerStatus = (typeof answerStatuses)[number];

const transitions: Record<AnswerStatus, AnswerStatus[]> = {
  created: ["ready", "failed"],
  ready: ["recording", "uploading", "failed"], // 텍스트 답변은 ready → uploading
  recording: ["paused", "recorded", "failed"],
  paused: ["recording", "recorded", "failed"],
  recorded: ["ready", "uploading"], // 재녹음 시 ready로 되돌림
  uploading: ["transcribing", "evaluating", "failed"],
  transcribing: ["evaluating", "failed"],
  evaluating: ["answered", "failed"],
  answered: [],
  failed: ["ready", "uploading", "transcribing", "evaluating"], // 재시도
};

export function canTransition(from: AnswerStatus, to: AnswerStatus): boolean {
  return transitions[from].includes(to);
}

export type SessionStatus = "created" | "in_progress" | "completed" | "cancelled";
export type AnswerMode = "voice" | "text";
export type SessionMode = "mock" | "practice";

/** 질문 은행(src/content/questions.ts)에 없는 질문(발표용 샘플 등)의 저장 시점 문구 */
export type QuestionSnapshot = {
  text: string;
  categoryLabel: string;
  source: string;
};

export type SessionQuestion = {
  questionId: string;
  /** 꼬리질문이면 상위 기본 문항 ID */
  parentQuestionId: string | null;
  snapshot?: QuestionSnapshot;
};

export type InterviewSession = {
  id: string;
  userId: string;
  airlineId: string;
  type: InterviewType;
  mode: SessionMode;
  inputMode: AnswerMode;
  experienceIds: string[];
  questions: SessionQuestion[];
  status: SessionStatus;
  createdAt: string;
  completedAt: string | null;
  /** 발표용 합성 샘플 기록 (실제 연습 기록 아님) */
  isSample?: boolean;
};

/** 서버에 저장되는 답변 처리 상태 */
export type StoredAnswerStatus =
  | "uploaded" // 저장 완료, 전사 대기
  | "transcribing"
  | "transcription_failed"
  | "transcription_unavailable" // 전사 서비스 미연동
  | "evaluating"
  | "evaluation_failed"
  | "answered";

export type Answer = {
  id: string;
  sessionId: string;
  userId: string;
  questionId: string;
  /** 같은 질문의 시도 번호 (1부터) */
  attempt: number;
  /** 제출 이후 재답변이면 이전 답변 ID */
  parentAnswerId: string | null;
  mode: AnswerMode;
  /** 서버 검증을 거친 활성 녹음 시간 (ms). 텍스트 답변은 null */
  activeMs: number | null;
  /** activeMs 검증 근거 */
  durationSource: "client_clamped" | "transcription" | "audio_metadata" | "synthetic_fixture" | null;
  submittedAt: string;
  audioKey: string | null;
  audioMime: string | null;
  transcript: string | null;
  transcriptSource: "stt" | "text" | null;
  /** 전사 API가 돌려준 경우에만 존재 */
  segments: { start: number; end: number; text: string }[] | null;
  status: StoredAnswerStatus;
  error: string | null;
  idempotencyKey: string;
  /** 발표용 합성 샘플 기록. 음원 없음, 시간은 합성값 */
  isSample?: boolean;
};

export function isVoiceCounted(a: Pick<Answer, "mode" | "activeMs" | "submittedAt">): boolean {
  return a.mode === "voice" && typeof a.activeMs === "number" && a.activeMs > 0 && !!a.submittedAt;
}

/** 합성 시간(샘플)은 주간 누적 시간 집계에는 포함하되, 말하기 속도 등 실제 음성 기반 지표 계산에는 쓰지 않는다 */
export function hasMeasuredAudio(a: Pick<Answer, "mode" | "durationSource">): boolean {
  return a.mode === "voice" && a.durationSource !== "synthetic_fixture";
}

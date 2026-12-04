/**
 * 모의면접 정책 상수. 기획 제안값이며 정책 확정 시 이 파일만 수정한다.
 * (서비스 이용 한도가 아니라 MVP 세션 구성 기본값)
 */
export const interviewPolicy = {
  /** 권장 답변 시간 (초, 포함 범위) */
  recommendedMinSec: 40,
  recommendedMaxSec: 60,
  /** 타이머 안내 기준. 경과해도 자동 종료하지 않고 초과로 표시 */
  timerGuideSec: 60,
  /** 기술적 안전 상한. 도달 시 녹음을 멈추고 저장 안내 */
  hardCapSec: 120,
  /** 세션 기본 문항 수 (이용 한도 아님) */
  defaultQuestionCount: 3,
  /** 기본 문항당 꼬리질문 최대 개수 */
  maxFollowUpsPerQuestion: 1,
  /** 업로드 제한 */
  audioMaxBytes: 12 * 1024 * 1024,
  allowedAudioMimePrefixes: ["audio/webm", "audio/ogg", "audio/mp4", "audio/mpeg", "audio/wav", "audio/x-m4a", "audio/aac"],
  textAnswerMaxChars: 2000,
} as const;

export const interviewTypes = [
  { id: "basic", label: "기본 면접", description: "지원동기·인성 등 자주 출제되는 핵심 질문으로 연습" },
  { id: "advanced", label: "심화 면접", description: "상황 대응·서비스 질문 중심" },
  { id: "custom", label: "맞춤 면접", description: "내 경험 카드 기반 질문으로 연습" },
] as const;

export type InterviewType = (typeof interviewTypes)[number]["id"];

export function isInterviewType(v: unknown): v is InterviewType {
  return interviewTypes.some((t) => t.id === v);
}

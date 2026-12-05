import { interviewPolicy } from "@/config/interview-policy";
import type { Answer } from "./interview";

/* ───────── 시간대: Asia/Seoul (UTC+9, 일광절약시간 없음) ───────── */
const KST_OFFSET_MS = 9 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;
const WEEK_MS = 7 * DAY_MS;

/** 주어진 시각이 속한 주의 시작(월요일 00:00 KST)을 UTC Date로 반환 */
export function kstWeekStart(at: Date): Date {
  const kst = new Date(at.getTime() + KST_OFFSET_MS);
  const dow = (kst.getUTCDay() + 6) % 7; // 월=0 … 일=6
  const midnightKst = Date.UTC(kst.getUTCFullYear(), kst.getUTCMonth(), kst.getUTCDate());
  return new Date(midnightKst - dow * DAY_MS - KST_OFFSET_MS);
}

/** KST 기준 날짜 키 (YYYY-MM-DD) */
export function kstDateKey(at: Date): string {
  const kst = new Date(at.getTime() + KST_OFFSET_MS);
  return kst.toISOString().slice(0, 10);
}

export type WeeklyDuration = {
  weekStart: Date;
  /** 이번 주 월요일 00:00 ~ now 누적 (ms) */
  currentMs: number;
  /** 지난주 같은 경과 구간 누적. 지난주 기록이 없으면 null (비교 미표시) */
  previousSamePeriodMs: number | null;
  answerCount: number;
};

type CountableAnswer = Pick<Answer, "id" | "mode" | "activeMs" | "submittedAt" | "status">;

/**
 * 한 주 인터뷰 연습 누적 시간.
 * - 제출된 음성 답변의 서버 검증 활성 녹음 시간만 합산 (질문 읽기·대기·일시정지는 activeMs에 포함되지 않음)
 * - 재답변은 별도 answer row이므로 포함
 * - 텍스트 답변 제외, 실패/취소(미제출) 제외
 * - 답변 제출 시각(submittedAt)으로 주간 귀속, answer ID로 중복 제거
 */
export function weeklyVoiceDuration(answers: CountableAnswer[], now: Date = new Date()): WeeklyDuration {
  const weekStart = kstWeekStart(now);
  const prevStart = new Date(weekStart.getTime() - WEEK_MS);
  const prevEnd = new Date(now.getTime() - WEEK_MS);

  const seen = new Set<string>();
  let current = 0;
  let previous = 0;
  let previousCount = 0;
  let count = 0;

  for (const a of answers) {
    if (seen.has(a.id)) continue;
    seen.add(a.id);
    if (a.mode !== "voice" || !a.submittedAt || typeof a.activeMs !== "number" || a.activeMs <= 0) continue;
    const t = new Date(a.submittedAt).getTime();
    if (Number.isNaN(t)) continue;
    const ms = Math.min(a.activeMs, interviewPolicy.hardCapSec * 1000);
    if (t >= weekStart.getTime() && t <= now.getTime()) {
      current += ms;
      count++;
    } else if (t >= prevStart.getTime() && t <= prevEnd.getTime()) {
      previous += ms;
      previousCount++;
    }
  }
  return { weekStart, currentMs: current, previousSamePeriodMs: previousCount > 0 ? previous : null, answerCount: count };
}

/** 분·초 표기 (예: 3분 05초, 45초) */
export function formatDuration(ms: number | null | undefined): string {
  if (ms === null || ms === undefined || !Number.isFinite(ms) || ms < 0) return "—";
  const total = Math.floor(ms / 1000); // 타이머 표시(내림)와 같은 기준
  const m = Math.floor(total / 60);
  const s = total % 60;
  if (m === 0) return `${s}초`;
  return `${m}분 ${String(s).padStart(2, "0")}초`;
}

/** 타이머 표기 (mm:ss) */
export function formatClock(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
}

export type DurationClass = "short" | "recommended" | "long" | "unmeasurable";

/**
 * 답변 시간 판정. 40~60초(포함)는 권장, 미만은 짧음, 초과는 김.
 * 음성이 없으면 측정 불가. 길이만으로 합격 여부나 내용 점수를 결정하지 않는다.
 */
export function classifyAnswerDuration(activeMs: number | null | undefined): DurationClass {
  if (activeMs === null || activeMs === undefined || !Number.isFinite(activeMs) || activeMs <= 0) return "unmeasurable";
  const sec = Math.floor(activeMs / 1000); // 타이머 표시와 같은 기준 (60.9초 → 60초 → 권장)
  if (sec < interviewPolicy.recommendedMinSec) return "short";
  if (sec > interviewPolicy.recommendedMaxSec) return "long";
  return "recommended";
}

export const durationClassLabel: Record<DurationClass, string> = {
  short: "짧음",
  recommended: "권장",
  long: "김",
  unmeasurable: "측정 불가",
};

/** 말하기 속도: 전사된 한국어 글자 수(공백·문장부호 제외) / 활성 녹음 분 */
export function speakingRate(transcript: string | null, activeMs: number | null): { charsPerMin: number; chars: number } | null {
  if (!transcript || !activeMs || activeMs < 5000) return null;
  const chars = countSpokenChars(transcript);
  if (chars === 0) return null;
  return { charsPerMin: Math.round(chars / (activeMs / 60000)), chars };
}

export function countSpokenChars(text: string): number {
  return text.replace(/[\s\p{P}\p{S}]/gu, "").length;
}

export function average(values: number[]): number | null {
  if (values.length === 0) return null;
  return values.reduce((a, b) => a + b, 0) / values.length;
}

/** 기간 필터 */
export type RangeKey = "7d" | "30d" | "all";
export function rangeStart(range: RangeKey, now: Date = new Date()): Date | null {
  if (range === "all") return null;
  const days = range === "7d" ? 7 : 30;
  const todayStart = new Date(Date.parse(kstDateKey(now) + "T00:00:00Z") - KST_OFFSET_MS);
  return new Date(todayStart.getTime() - (days - 1) * DAY_MS);
}

/** 일별 음성 누적 시간 (KST 날짜) */
export function dailyVoiceDuration(answers: CountableAnswer[], from: Date | null, now: Date = new Date()) {
  const map = new Map<string, number>();
  const seen = new Set<string>();
  for (const a of answers) {
    if (seen.has(a.id)) continue;
    seen.add(a.id);
    if (a.mode !== "voice" || typeof a.activeMs !== "number" || a.activeMs <= 0) continue;
    const t = new Date(a.submittedAt);
    if (from && t < from) continue;
    if (t > now) continue;
    const k = kstDateKey(t);
    map.set(k, (map.get(k) ?? 0) + a.activeMs);
  }
  return [...map.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([date, ms]) => ({ date, ms }));
}

/**
 * 클라이언트가 보낸 활성 녹음 시간과 파일 길이를 비교해 서버 검증 값을 만든다.
 * - 일시정지 구간은 녹음 파일에도 없으므로 두 값은 거의 같아야 한다.
 * - 클라이언트 값이 파일보다 길면 파일 길이(+0.3초 허용)로 제한한다.
 */
export function verifiedActiveMs(clientMs: number, fileSec: number | null, capMs: number): { ms: number; source: "audio_metadata" | "client_clamped" } {
  const clamped = Math.min(Math.max(0, Math.round(clientMs)), capMs);
  if (fileSec === null) return { ms: clamped, source: "client_clamped" };
  const fileMs = Math.round(fileSec * 1000);
  return { ms: Math.min(clamped, fileMs + 300, capMs), source: "audio_metadata" };
}

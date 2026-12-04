"use client";

/** 브라우저 녹음 지원 확인과 오류 메시지 (Safari 포함) */
export function pickRecorderMime(): string | undefined {
  if (typeof MediaRecorder === "undefined") return undefined;
  const candidates = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4;codecs=mp4a.40.2", "audio/mp4", "audio/ogg;codecs=opus"];
  return candidates.find((m) => {
    try {
      return MediaRecorder.isTypeSupported(m);
    } catch {
      return false;
    }
  });
}

export type MicIssue = "insecure" | "unsupported" | "denied" | "notfound" | "busy" | "unknown";

export function micSupport(): MicIssue | null {
  if (typeof window === "undefined") return "unsupported";
  if (!window.isSecureContext) return "insecure";
  if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") return "unsupported";
  return null;
}

export function classifyMicError(e: unknown): MicIssue {
  const name = (e as { name?: string })?.name;
  if (name === "NotAllowedError" || name === "PermissionDeniedError" || name === "SecurityError") return "denied";
  if (name === "NotFoundError" || name === "DevicesNotFoundError" || name === "OverconstrainedError") return "notfound";
  if (name === "NotReadableError" || name === "TrackStartError" || name === "AbortError") return "busy";
  return "unknown";
}

export const micIssueMessage: Record<MicIssue, string> = {
  insecure: "마이크는 HTTPS 또는 localhost에서만 사용할 수 있어요.",
  unsupported: "이 브라우저에서는 녹음을 지원하지 않아요. 최신 Chrome, Edge, Safari를 이용하거나 텍스트로 답변해 주세요.",
  denied: "마이크 권한이 거부되었어요. 브라우저 주소창의 권한 설정에서 마이크를 허용하거나, 텍스트로 답변해 주세요.",
  notfound: "사용할 수 있는 마이크를 찾지 못했어요. 마이크 연결을 확인하거나 텍스트로 답변해 주세요.",
  busy: "다른 앱이 마이크를 사용 중이에요. 다른 앱을 종료한 뒤 다시 시도해 주세요.",
  unknown: "마이크를 시작하지 못했어요. 다시 시도하거나 텍스트로 답변해 주세요.",
};

export function stopStream(stream: MediaStream | null | undefined) {
  stream?.getTracks().forEach((t) => t.stop());
}

export function newIdempotencyKey(): string {
  return (crypto.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`).replace(/[^A-Za-z0-9_-]/g, "");
}

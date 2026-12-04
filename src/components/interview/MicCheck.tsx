"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/Button";
import { classifyMicError, micIssueMessage, micSupport, stopStream, type MicIssue } from "@/lib/client/media";
import { AudioWaveform } from "./AudioWaveform";
import s from "./interview.module.css";

/** 시작 전 마이크 점검. 권한 요청 → 실제 입력 파형 확인 → 트랙 정리 */
export function MicCheck({ onResult }: { onResult: (ok: boolean, issue: MicIssue | null) => void }) {
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [issue, setIssue] = useState<MicIssue | null>(null);
  const [checking, setChecking] = useState(false);
  const streamRef = useRef<MediaStream | null>(null);

  useEffect(() => () => stopStream(streamRef.current), []);

  const check = async () => {
    const unsupported = micSupport();
    if (unsupported) {
      setIssue(unsupported);
      onResult(false, unsupported);
      return;
    }
    setChecking(true);
    try {
      const st = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
      streamRef.current = st;
      setStream(st);
      setIssue(null);
      onResult(true, null);
    } catch (e) {
      const k = classifyMicError(e);
      setIssue(k);
      onResult(false, k);
    } finally {
      setChecking(false);
    }
  };

  const stop = () => {
    stopStream(streamRef.current);
    streamRef.current = null;
    setStream(null);
  };

  return (
    <div className={s.micCheck}>
      <AudioWaveform stream={stream} active={!!stream} bars={28} label="마이크 점검 파형" />
      <div className={s.micCheckActions}>
        {stream ? (
          <>
            <span className={s.okText} role="status">
              마이크가 연결되었어요. 말을 하면 파형이 움직이는지 확인해 보세요.
            </span>
            <Button size="sm" variant="secondary" onClick={stop}>
              점검 종료
            </Button>
          </>
        ) : (
          <Button size="sm" variant="ghost" icon="mic" iconFirst onClick={check} disabled={checking}>
            {checking ? "권한 요청 중…" : "마이크 점검하기"}
          </Button>
        )}
      </div>
      {issue ? (
        <p role="alert" className={s.errText}>
          {micIssueMessage[issue]}
        </p>
      ) : null}
    </div>
  );
}

"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { interviewPolicy } from "@/config/interview-policy";
import { classifyMicError, micIssueMessage, micSupport, pickRecorderMime, stopStream, type MicIssue } from "@/lib/client/media";
import { AnswerAudioPlayer } from "./AnswerAudioPlayer";
import { AnswerTimer } from "./AnswerTimer";
import { AudioWaveform } from "./AudioWaveform";
import s from "./interview.module.css";

export type RecorderPayload =
  | { mode: "voice"; blob: Blob; mime: string; activeMs: number }
  | { mode: "text"; text: string };

type Phase = "ready" | "recording" | "paused" | "recorded";

type Props = {
  initialMode: "voice" | "text";
  disabled?: boolean;
  submitting?: boolean;
  onSubmit: (p: RecorderPayload) => void;
  /** 녹음 중 여부를 상위에 알려 이탈 경고 등에 사용 */
  onBusyChange?: (busy: boolean) => void;
  onPhaseChange?: (phase: Phase) => void;
};

/**
 * 답변 녹음기. 실제 마이크 + MediaRecorder + Web Audio 파형.
 * - 활성 녹음 시간만 누적 (일시정지·대기 제외)
 * - 60초 경과 후에도 계속 녹음, 안전 상한(120초)에서 자동 정지
 * - 재녹음은 제출 전 초안을 교체
 * - 언마운트 시 트랙 정지, objectURL 해제
 */
export function Recorder({ initialMode, disabled, submitting, onSubmit, onBusyChange, onPhaseChange }: Props) {
  const [mode, setMode] = useState(initialMode);
  const [phase, setPhase] = useState<Phase>("ready");
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [activeMs, setActiveMs] = useState(0);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [issue, setIssue] = useState<MicIssue | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [text, setText] = useState("");

  const rec = useRef<MediaRecorder | null>(null);
  const chunks = useRef<Blob[]>([]);
  const blobRef = useRef<{ blob: Blob; mime: string } | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const urlRef = useRef<string | null>(null);
  const accMs = useRef(0);
  const segStart = useRef<number | null>(null);
  const tick = useRef<number | null>(null);

  const setPhaseBoth = useCallback(
    (p: Phase) => {
      setPhase(p);
      onPhaseChange?.(p);
      onBusyChange?.(p === "recording" || p === "paused" || p === "recorded");
    },
    [onBusyChange, onPhaseChange],
  );

  const currentMs = () => accMs.current + (segStart.current !== null ? performance.now() - segStart.current : 0);

  const clearTick = () => {
    if (tick.current !== null) window.clearInterval(tick.current);
    tick.current = null;
  };

  const cleanup = useCallback(() => {
    clearTick();
    try {
      if (rec.current && rec.current.state !== "inactive") rec.current.stop();
    } catch {}
    rec.current = null;
    stopStream(streamRef.current);
    streamRef.current = null;
    setStream(null);
  }, []);

  useEffect(
    () => () => {
      cleanup();
      if (urlRef.current) URL.revokeObjectURL(urlRef.current);
    },
    [cleanup],
  );

  const finish = useCallback(() => {
    if (segStart.current !== null) {
      accMs.current += performance.now() - segStart.current;
      segStart.current = null;
    }
    setActiveMs(accMs.current);
    clearTick();
    const r = rec.current;
    if (r && r.state !== "inactive") r.stop();
  }, []);

  const start = async () => {
    setIssue(null);
    setNotice(null);
    const unsupported = micSupport();
    if (unsupported) {
      setIssue(unsupported);
      return;
    }
    let st: MediaStream;
    try {
      st = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
    } catch (e) {
      setIssue(classifyMicError(e));
      return;
    }
    const mime = pickRecorderMime();
    let r: MediaRecorder;
    try {
      r = mime ? new MediaRecorder(st, { mimeType: mime }) : new MediaRecorder(st);
    } catch {
      stopStream(st);
      setIssue("unsupported");
      return;
    }
    chunks.current = [];
    blobRef.current = null;
    r.ondataavailable = (ev) => {
      if (ev.data && ev.data.size > 0) chunks.current.push(ev.data);
    };
    r.onstop = () => {
      const type = (r.mimeType || mime || "audio/webm").split(";")[0];
      const blob = new Blob(chunks.current, { type });
      blobRef.current = { blob, mime: type };
      if (urlRef.current) URL.revokeObjectURL(urlRef.current);
      urlRef.current = URL.createObjectURL(blob);
      setAudioUrl(urlRef.current);
      stopStream(streamRef.current);
      streamRef.current = null;
      setStream(null);
      setPhaseBoth("recorded");
    };
    r.onerror = () => {
      setNotice("녹음 중 오류가 생겼어요. 다시 녹음해 주세요.");
      cleanup();
      setPhaseBoth("ready");
    };
    rec.current = r;
    streamRef.current = st;
    setStream(st);
    accMs.current = 0;
    segStart.current = performance.now();
    setActiveMs(0);
    r.start(1000);
    setPhaseBoth("recording");
    tick.current = window.setInterval(() => {
      const ms = currentMs();
      setActiveMs(ms);
      if (ms >= interviewPolicy.hardCapSec * 1000) {
        setNotice(`안전 상한 ${interviewPolicy.hardCapSec}초에 도달해 녹음을 멈췄어요. 제출하거나 다시 녹음해 주세요.`);
        finish();
      }
    }, 200);
  };

  const pause = () => {
    const r = rec.current;
    if (!r || r.state !== "recording" || typeof r.pause !== "function") return;
    r.pause();
    if (segStart.current !== null) accMs.current += performance.now() - segStart.current;
    segStart.current = null;
    setActiveMs(accMs.current);
    setPhaseBoth("paused");
  };

  const resume = () => {
    const r = rec.current;
    if (!r || r.state !== "paused") return;
    r.resume();
    segStart.current = performance.now();
    setPhaseBoth("recording");
  };

  const rerecord = () => {
    cleanup();
    if (urlRef.current) URL.revokeObjectURL(urlRef.current);
    urlRef.current = null;
    blobRef.current = null;
    setAudioUrl(null);
    accMs.current = 0;
    setActiveMs(0);
    setNotice(null);
    setPhaseBoth("ready");
  };

  const submitVoice = () => {
    const b = blobRef.current;
    if (!b || b.blob.size === 0) {
      setNotice("녹음된 음성이 없어요. 다시 녹음해 주세요.");
      return;
    }
    if (accMs.current < 1000) {
      setNotice("녹음이 너무 짧아요. 다시 녹음해 주세요.");
      return;
    }
    onSubmit({ mode: "voice", blob: b.blob, mime: b.mime, activeMs: Math.round(accMs.current) });
  };

  const switchToText = () => {
    rerecord();
    setIssue(null);
    setMode("text");
  };

  if (mode === "text") {
    const len = text.trim().length;
    return (
      <div className={s.recorder}>
        <label htmlFor="text-answer" className={s.textLabel}>
          텍스트 답변
        </label>
        <textarea
          id="text-answer"
          className={s.textArea}
          value={text}
          onChange={(e) => setText(e.target.value.slice(0, interviewPolicy.textAnswerMaxChars))}
          placeholder="실제 면접에서 말하듯 답변을 입력해 주세요."
          disabled={disabled || submitting}
          rows={6}
        />
        <div className={s.textFoot}>
          <span className={s.muted}>
            {len}/{interviewPolicy.textAnswerMaxChars}자 · 텍스트 답변은 답변 시간과 전달력을 측정하지 않아요
          </span>
          <Button onClick={() => onSubmit({ mode: "text", text })} disabled={disabled || submitting || len < 5} icon="arrow-right">
            {submitting ? "제출 중…" : "답변 제출"}
          </Button>
        </div>
      </div>
    );
  }

  const canPause = typeof MediaRecorder !== "undefined" && typeof MediaRecorder.prototype?.pause === "function";

  return (
    <div className={s.recorder}>
      <div className={s.recorderTop}>
        <AudioWaveform stream={stream} active={phase === "recording"} />
        <AnswerTimer activeMs={activeMs} running={phase === "recording"} />
      </div>

      {phase === "recorded" && audioUrl ? <AnswerAudioPlayer src={audioUrl} /> : null}

      <div className={s.controls}>
        {phase === "ready" ? (
          <button type="button" className={s.recBtn} onClick={start} disabled={disabled} aria-label="녹음 시작">
            <Icon name="mic" size={28} strokeWidth={2} />
          </button>
        ) : null}
        {phase === "recording" ? (
          <>
            {canPause ? (
              <Button variant="secondary" icon="pause" iconFirst onClick={pause}>
                일시정지
              </Button>
            ) : null}
            <button type="button" className={`${s.recBtn} ${s.recBtnStop}`} onClick={finish} aria-label="녹음 정지">
              <Icon name="stop" size={26} strokeWidth={2} />
            </button>
          </>
        ) : null}
        {phase === "paused" ? (
          <>
            <Button variant="secondary" icon="play" iconFirst onClick={resume}>
              이어서 녹음
            </Button>
            <button type="button" className={`${s.recBtn} ${s.recBtnStop}`} onClick={finish} aria-label="녹음 정지">
              <Icon name="stop" size={26} strokeWidth={2} />
            </button>
          </>
        ) : null}
        {phase === "recorded" ? (
          <>
            <Button variant="secondary" icon="refresh" iconFirst onClick={rerecord} disabled={submitting}>
              다시 녹음
            </Button>
            <Button onClick={submitVoice} disabled={disabled || submitting} icon="arrow-right">
              {submitting ? "제출 중…" : "답변 제출"}
            </Button>
          </>
        ) : null}
      </div>

      <p className={s.recHint} role="status">
        {phase === "ready" && "녹음 버튼을 눌러 답변을 시작하세요."}
        {phase === "recording" && "녹음 중이에요. 답변을 마치면 정지 버튼을 눌러 주세요."}
        {phase === "paused" && "일시정지 중이에요. 일시정지한 시간은 답변 시간에 포함되지 않아요."}
        {phase === "recorded" && "녹음을 들어보고 제출하거나 다시 녹음할 수 있어요."}
      </p>

      {notice ? (
        <p className={s.notice} role="alert">
          {notice}
        </p>
      ) : null}
      {issue ? (
        <div className={s.issue} role="alert">
          <p>{micIssueMessage[issue]}</p>
          <Button size="sm" variant="secondary" onClick={switchToText} icon="pen" iconFirst>
            텍스트로 답변하기
          </Button>
        </div>
      ) : null}
    </div>
  );
}

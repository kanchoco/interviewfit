"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { categoryLabels, type QuestionCategory } from "@/content/questions";
import { newIdempotencyKey } from "@/lib/client/media";
import { InterviewProgress } from "./InterviewProgress";
import { QuestionPanel } from "./QuestionPanel";
import { Recorder, type RecorderPayload } from "./Recorder";
import s from "./interview.module.css";

export type RunnerQuestion = {
  id: string;
  text: string;
  category: QuestionCategory;
  guide: string[];
  followUp: { id: string; text: string; guide: string[] } | null;
};

type Stage = "idle" | "uploading" | "transcribing" | "evaluating" | "answered" | "stt_unavailable" | "failed";
type Proc = { stage: Stage; failedAt?: "upload" | "transcribe" | "evaluate"; answerId?: string; error?: string; idem: string; payload?: RecorderPayload };

type Props = {
  sessionId: string;
  title: string;
  inputMode: "voice" | "text";
  practice: boolean;
  questions: RunnerQuestion[];
  /** 이미 답한 질문 ID (새로고침 후 이어하기) */
  answeredIds: string[];
  /** 재답변 모드 */
  retry: { questionId: string; parentAnswerId: string } | null;
  demo: boolean;
};

type Step = { questionId: string; text: string; guide: string[]; category: QuestionCategory; followUp: boolean; baseIndex: number };

const stageText: Record<Stage, string> = {
  idle: "",
  uploading: "답변을 저장하는 중이에요…",
  transcribing: "음성을 텍스트로 옮기는 중이에요… (제출 후 처리)",
  evaluating: "답변을 분석하는 중이에요… (제출 후 처리)",
  answered: "답변이 저장되고 분석까지 끝났어요.",
  stt_unavailable: "녹음은 저장되었어요. 음성 전사 서비스가 아직 연결되지 않아 분석은 연결 후 진행할 수 있어요.",
  failed: "",
};

export function InterviewRunner({ sessionId, title, inputMode, practice, questions, answeredIds, retry, demo }: Props) {
  const router = useRouter();

  const steps: Step[] = useMemo(() => {
    if (retry) {
      const base = questions.find((q) => q.id === retry.questionId || q.followUp?.id === retry.questionId)!;
      const isF = base.followUp?.id === retry.questionId;
      return [{ questionId: retry.questionId, text: isF ? base.followUp!.text : base.text, guide: isF ? base.followUp!.guide : base.guide, category: base.category, followUp: isF, baseIndex: questions.indexOf(base) }];
    }
    return questions.flatMap((q, i) => [
      { questionId: q.id, text: q.text, guide: q.guide, category: q.category, followUp: false, baseIndex: i },
      ...(q.followUp ? [{ questionId: q.followUp.id, text: q.followUp.text, guide: q.followUp.guide, category: q.category, followUp: true, baseIndex: i }] : []),
    ]);
  }, [questions, retry]);

  const [done, setDone] = useState<Set<string>>(() => new Set(retry ? [] : answeredIds));
  // 진행 위치. 새로고침 후에는 아직 답하지 않은 첫 기본 문항부터 (답한 문항의 꼬리질문은 건너뜀)
  const [cursor, setCursor] = useState(() => {
    if (retry) return 0;
    const i = steps.findIndex((st) => !st.followUp && !answeredIds.includes(st.questionId));
    return i === -1 ? steps.length : i;
  });
  const [proc, setProc] = useState<Record<string, Proc>>({});
  const [busy, setBusy] = useState(false);
  const [phase, setPhase] = useState<string>("ready");
  const [finishing, setFinishing] = useState(false);
  const [finishError, setFinishError] = useState<string | null>(null);

  const step = cursor < steps.length ? steps[cursor] : null;
  const p = step ? proc[step.questionId] : undefined;
  const processing = !!p && ["uploading", "transcribing", "evaluating"].includes(p.stage);
  const allDone = step === null;

  // 녹음 중이거나 처리 중이면 이탈 경고
  useEffect(() => {
    const warn = busy || processing;
    if (!warn) return;
    const h = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", h);
    return () => window.removeEventListener("beforeunload", h);
  }, [busy, processing]);

  const update = (qid: string, patch: Partial<Proc>) => setProc((prev) => ({ ...prev, [qid]: { ...prev[qid], ...patch } as Proc }));

  const runFrom = useCallback(
    async (qid: string, from: "upload" | "transcribe" | "evaluate", state: Proc) => {
      let answerId = state.answerId;
      const payload = state.payload!;
      try {
        if (from === "upload") {
          update(qid, { stage: "uploading", error: undefined });
          const fd = new FormData();
          fd.set("questionId", qid);
          fd.set("mode", payload.mode);
          fd.set("idempotencyKey", state.idem);
          if (retry && qid === retry.questionId) fd.set("parentAnswerId", retry.parentAnswerId);
          if (payload.mode === "voice") {
            fd.set("activeMs", String(payload.activeMs));
            const ext = payload.mime.includes("mp4") ? "m4a" : payload.mime.includes("ogg") ? "ogg" : "webm";
            fd.set("audio", new File([payload.blob], `answer.${ext}`, { type: payload.mime }));
          } else {
            fd.set("text", payload.text);
          }
          const res = await fetch(`/api/interviews/${sessionId}/answers`, { method: "POST", body: fd });
          const j = await res.json().catch(() => null);
          if (!res.ok) throw Object.assign(new Error(j?.error?.message ?? "답변을 저장하지 못했어요."), { at: "upload" as const });
          answerId = j.answer.id as string;
          update(qid, { answerId });
          setDone((d) => new Set(d).add(qid));
        }
        if (payload.mode === "voice" && from !== "evaluate") {
          update(qid, { stage: "transcribing" });
          const res = await fetch(`/api/answers/${answerId}/transcribe`, { method: "POST" });
          const j = await res.json().catch(() => null);
          if (res.status === 503 && j?.error?.code === "TRANSCRIPTION_NOT_CONFIGURED") {
            update(qid, { stage: "stt_unavailable" });
            return;
          }
          if (!res.ok) throw Object.assign(new Error(j?.error?.message ?? "전사에 실패했어요."), { at: "transcribe" as const });
        }
        update(qid, { stage: "evaluating" });
        const res = await fetch(`/api/answers/${answerId}/evaluate`, { method: "POST" });
        const j = await res.json().catch(() => null);
        if (!res.ok) throw Object.assign(new Error(j?.error?.message ?? "분석에 실패했어요."), { at: "evaluate" as const });
        update(qid, { stage: "answered" });
      } catch (e) {
        const at = (e as { at?: "upload" | "transcribe" | "evaluate" }).at ?? from;
        update(qid, { stage: "failed", failedAt: at, error: (e as Error).message });
      }
    },
    [retry, sessionId],
  );

  const submit = (payload: RecorderPayload) => {
    if (!step || processing) return;
    const prev = proc[step.questionId];
    // 같은 초안의 재시도는 같은 키, 새 녹음은 새 키
    const state: Proc = { stage: "uploading", idem: prev && prev.payload === payload ? prev.idem : newIdempotencyKey(), payload };
    setProc((all) => ({ ...all, [step.questionId]: state }));
    void runFrom(step.questionId, "upload", state);
  };

  const retryStage = () => {
    if (!step || !p || p.stage !== "failed" || !p.failedAt) return;
    void runFrom(step.questionId, p.failedAt, p);
  };

  const finish = async () => {
    setFinishing(true);
    setFinishError(null);
    const res = await fetch(`/api/interviews/${sessionId}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status: "completed" }) });
    if (!res.ok) {
      const j = await res.json().catch(() => null);
      setFinishError(j?.error?.message ?? "면접을 마치지 못했어요.");
      setFinishing(false);
      return;
    }
    router.push(`/reports/${sessionId}`);
  };

  const cancel = async () => {
    if (!window.confirm("면접을 그만둘까요? 제출하지 않은 녹음은 저장되지 않아요.")) return;
    await fetch(`/api/interviews/${sessionId}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status: "cancelled" }) });
    router.push("/dashboard");
  };

  const baseTotal = retry ? 1 : questions.length;
  const baseCurrent = retry ? 1 : step ? step.baseIndex + 1 : questions.length;
  const answeredCurrent = !!step && done.has(step.questionId);
  const hasFollowUpNext = !!step && !retry && !step.followUp && steps[cursor + 1]?.followUp === true;

  return (
    <div className={s.runner}>
      <div className={s.runnerHead}>
        <span className={s.runnerTitle}>
          <Icon name="file" size={17} /> {title}
          {retry ? " · 재답변" : practice ? " · 반복 훈련" : ""}
        </span>
        <InterviewProgress current={baseCurrent} total={baseTotal} label={retry ? "같은 질문 다시 답변" : "기본 문항"} />
      </div>

      {allDone ? (
        <section className={s.finish} aria-live="polite">
          <Icon name="check" size={34} />
          <h2>{retry ? "재답변을 제출했어요." : "모든 질문에 답했어요."}</h2>
          <p className={s.muted}>피드백 리포트에서 답변별 분석과 이전 답변 비교를 확인할 수 있어요.</p>
          {finishError ? <p className={s.errText}>{finishError}</p> : null}
          {retry ? (
            <ButtonLink href={`/reports/${sessionId}?q=${retry.questionId}`} icon="arrow-right">
              리포트에서 비교하기
            </ButtonLink>
          ) : (
            <Button onClick={finish} disabled={finishing} icon="arrow-right">
              {finishing ? "정리 중…" : "면접 마치고 리포트 보기"}
            </Button>
          )}
        </section>
      ) : step ? (
        <>
          <QuestionPanel
            tag={`${step.followUp ? "꼬리질문" : categoryLabels[step.category]} · ${step.followUp ? "이어지는 질문" : `질문 ${step.baseIndex + 1}`}`}
            text={step.text}
            guide={step.guide}
            showGuide={practice || phase === "ready"}
            followUp={step.followUp}
          />

          {!answeredCurrent ? (
            <Recorder
              key={step.questionId}
              initialMode={inputMode}
              disabled={demo}
              submitting={processing}
              onSubmit={submit}
              onBusyChange={setBusy}
              onPhaseChange={setPhase}
            />
          ) : null}

          {p && p.stage !== "idle" ? (
            <div className={`${s.procBox} ${p.stage === "failed" ? s.procFail : ""}`} role="status" aria-live="polite">
              {processing ? <span className={s.spinner} aria-hidden="true" /> : <Icon name={p.stage === "failed" ? "alert" : "check"} size={18} />}
              <p>{p.stage === "failed" ? p.error : stageText[p.stage]}</p>
              {p.stage === "failed" ? (
                <Button size="sm" variant="secondary" onClick={retryStage} icon="refresh" iconFirst>
                  다시 시도
                </Button>
              ) : null}
            </div>
          ) : null}

          {answeredCurrent && !processing ? (
            <div className={s.nextRow}>
              {p?.stage === "failed" ? <span className={s.muted}>답변은 저장되었어요. 분석은 리포트에서 다시 시도할 수 있어요.</span> : null}
              {hasFollowUpNext ? (
                <>
                  <Button variant="secondary" onClick={() => setCursor(cursor + 2)}>
                    꼬리질문 건너뛰기
                  </Button>
                  <Button onClick={() => setCursor(cursor + 1)} icon="arrow-right">
                    꼬리질문 답변하기
                  </Button>
                </>
              ) : (
                <Button onClick={() => setCursor(cursor + 1)} icon="arrow-right">
                  {cursor + 1 >= steps.length ? (retry ? "완료" : "답변 마치기") : "다음 질문"}
                </Button>
              )}
            </div>
          ) : null}
        </>
      ) : null}

      {!allDone && !retry ? (
        <div className={s.runnerFoot}>
          <button type="button" className={s.linkBtn} onClick={cancel}>
            면접 그만두기
          </button>
          <Link href="/reports" className={s.linkBtn}>
            기록 보기
          </Link>
        </div>
      ) : null}
    </div>
  );
}

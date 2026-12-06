"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { Pill } from "@/components/app/ui";
import { AnswerAudioPlayer } from "@/components/interview/AnswerAudioPlayer";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { interviewPolicy } from "@/config/interview-policy";
import { currentRubric, rubricLabel } from "@/content/rubrics";
import { dimensionLabels, totalScore, type EvaluationResult } from "@/domain/evaluation";
import type { Answer } from "@/domain/interview";
import { classifyAnswerDuration, durationClassLabel, formatClock, formatDuration, speakingRate } from "@/domain/metrics";
import { AnswerComparison } from "./AnswerComparison";
import { EvidenceHighlight } from "./EvidenceHighlight";
import { LanguageHabitPanel } from "./LanguageHabitPanel";
import s from "./reports.module.css";

export type AttemptView = Pick<
  Answer,
  "id" | "attempt" | "mode" | "activeMs" | "durationSource" | "submittedAt" | "status" | "error" | "transcript" | "transcriptSource" | "segments"
> & {
  audioUrl: string | null;
  evaluation: EvaluationResult | null;
  /** 발표용 합성 샘플 */
  isSample: boolean;
  /** 이전 면접(다른 세션)에서 답한 시도면 그 세션 ID */
  fromSessionId: string | null;
};

export type QuestionView = { questionId: string; text: string; isFollowUp: boolean; label: string; sourceLabel: string; attempts: AttemptView[] };

const statusLabel: Record<Answer["status"], string> = {
  uploaded: "분석 대기",
  transcribing: "전사 중",
  transcription_failed: "전사 실패",
  transcription_unavailable: "전사 미연동",
  evaluating: "분석 대기",
  evaluation_failed: "분석 실패",
  answered: "분석 완료",
};

const dateFmt = new Intl.DateTimeFormat("ko-KR", { timeZone: "Asia/Seoul", month: "numeric", day: "numeric", hour: "2-digit", minute: "2-digit" });

function ProcessAgain({ attempt }: { attempt: AttemptView }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const run = async () => {
    setBusy(true);
    setMsg(null);
    if (attempt.mode === "voice" && !attempt.transcript) {
      const r = await fetch(`/api/answers/${attempt.id}/transcribe`, { method: "POST" });
      if (!r.ok) {
        const j = await r.json().catch(() => null);
        setMsg(j?.error?.message ?? "전사에 실패했어요.");
        setBusy(false);
        router.refresh();
        return;
      }
    }
    const r = await fetch(`/api/answers/${attempt.id}/evaluate`, { method: "POST" });
    if (!r.ok) {
      const j = await r.json().catch(() => null);
      setMsg(j?.error?.message ?? "분석에 실패했어요.");
    }
    setBusy(false);
    router.refresh();
  };
  return (
    <div className={s.processAgain} role="status">
      <Icon name="alert" size={18} />
      <p>
        {attempt.status === "transcription_unavailable"
          ? "녹음은 저장되었지만 음성 전사 서비스가 아직 연결되지 않아 분석하지 못했어요."
          : attempt.error ?? "아직 분석되지 않은 답변이에요."}
        {msg ? <span className={s.errInline}> {msg}</span> : null}
      </p>
      <Button size="sm" variant="secondary" icon="refresh" iconFirst onClick={run} disabled={busy}>
        {busy ? "처리 중…" : "분석 다시 시도"}
      </Button>
    </div>
  );
}

function AttemptDetail({ a }: { a: AttemptView }) {
  const ev = a.evaluation;
  const dc = classifyAnswerDuration(a.mode === "voice" ? a.activeMs : null);
  const synthetic = a.durationSource === "synthetic_fixture";
  const rate = a.mode === "voice" && !synthetic ? speakingRate(a.transcript, a.activeMs) : null;
  const notAi = ev?.modelVersion === "fixture-not-ai";
  const total = ev ? totalScore(ev.dimensions, currentRubric.weights) : null;
  const evidence = ev ? ev.dimensions.flatMap((d) => d.evidence) : [];

  return (
    <div className={s.detail}>
      {a.status !== "answered" ? <ProcessAgain attempt={a} /> : null}

      <div className={s.metrics}>
        <div className={s.metricBox}>
          <p className={s.metricLabel}>
            <Icon name="clock" size={16} /> 답변 시간
          </p>
          <p className={s.metricValue}>{a.mode === "voice" ? formatDuration(a.activeMs) : "—"}</p>
          <p className={s.metricMeta}>
            <Pill tone={dc === "recommended" ? "good" : dc === "unmeasurable" ? "neutral" : "warn"}>{durationClassLabel[dc]}</Pill>{" "}
            권장 {interviewPolicy.recommendedMinSec}~{interviewPolicy.recommendedMaxSec}초
          </p>
          {a.mode === "text" ? <p className={s.footnote}>텍스트 답변은 답변 시간을 측정하지 않아요.</p> : null}
          {synthetic ? <p className={s.footnote}>발표용 샘플의 합성 시간이에요. 실제 녹음으로 잰 값이 아니에요.</p> : null}
          {a.durationSource === "transcription" || a.durationSource === "audio_metadata" ? (
            <p className={s.footnote}>{a.durationSource === "audio_metadata" ? "녹음 파일 길이로" : "전사 길이로"} 서버에서 확인한 값이에요.</p>
          ) : null}
        </div>
        <div className={s.metricBox}>
          <p className={s.metricLabel}>
            <Icon name="waveform" size={16} /> 말하기 속도
          </p>
          <p className={s.metricValue}>{rate ? `분당 ${rate.charsPerMin}자` : "측정 불가"}</p>
          <p className={s.footnote}>
            {rate
              ? "전사된 글자 수(공백·문장부호 제외) ÷ 활성 녹음 시간(분). 기준이 검증되지 않아 적정 여부는 판단하지 않아요."
              : a.mode === "text"
                ? "텍스트 답변은 측정하지 않아요."
                : synthetic
                  ? "샘플 기록은 음성 파일 없이 합성 시간만 있어 말하기 속도를 계산하지 않아요."
                  : "전사된 음성이 있어야 측정할 수 있어요."}
          </p>
        </div>
        <div className={s.metricBox}>
          <p className={s.metricLabel}>
            <Icon name="chart" size={16} /> 종합 점수
          </p>
          <p className={s.metricValue}>{total !== null ? `${total}점` : "측정 불가"}</p>
          <p className={s.footnote}>{ev ? rubricLabel(ev.rubricVersion) : currentRubric.label}{notAi ? " · AI 평가 아님" : ""} · 합격 여부와 무관해요.</p>
        </div>
      </div>

      <section className={s.block} aria-label="답변 원문">
        <div className={s.blockHead}>
          <h3>답변 원문</h3>
          <span className={s.legend}>
            <span className={s.legendEvidence}>근거 구절</span>
            <span className={s.legendHabit}>언어 습관 후보</span>
          </span>
        </div>
        {a.transcript ? (
          <EvidenceHighlight text={a.transcript} evidence={evidence} habits={ev?.habits ?? []} />
        ) : (
          <p className={s.muted}>아직 전사된 원문이 없어요.</p>
        )}
        {a.audioUrl ? (
          <AnswerAudioPlayer src={a.audioUrl} />
        ) : a.mode === "voice" ? (
          <p className={s.footnote}>{a.isSample ? "샘플 기록이라 음성 파일이 없어요. 재생할 수 없어요." : "재생할 음성 파일이 없어요."}</p>
        ) : null}
        {a.segments?.length ? (
          <details className={s.segments}>
            <summary>구간별 전사 보기 (타임스탬프)</summary>
            <ul>
              {a.segments.map((seg, i) => (
                <li key={i}>
                  <span>
                    {formatClock(seg.start)}–{formatClock(seg.end)}
                  </span>{" "}
                  {seg.text}
                </li>
              ))}
            </ul>
          </details>
        ) : null}
      </section>

      <div className={s.twoCol}>
        <section className={s.block} aria-label="불필요한 언어 습관">
          <div className={s.blockHead}>
            <h3>불필요한 언어 습관</h3>
          </div>
          {ev ? <LanguageHabitPanel habits={ev.habits} sttSource={a.transcriptSource === "stt"} /> : <p className={s.muted}>분석 후 확인할 수 있어요.</p>}
        </section>

        <section className={s.block} aria-label="답변 분석">
          <div className={s.blockHead}>
            <h3>답변 분석</h3>
            <span className={s.muted}>
              {ev ? rubricLabel(ev.rubricVersion) : currentRubric.label}
              {notAi ? " · AI 평가 아님" : ""}
            </span>
          </div>
          {ev ? (
            <ul className={s.dims}>
              {ev.dimensions.map((d) => (
                <li key={d.key}>
                  <span className={s.dimName}>{dimensionLabels[d.key]}</span>
                  <span className={s.dimScore}>{d.score === null ? "측정 불가" : `${d.score}점`}</span>
                  {d.reason ? <span className={s.dimReason}>{d.reason}</span> : null}
                  {d.evidence.length ? (
                    <span className={s.dimEvidence}>
                      근거: {d.evidence.map((e) => `“${e.quote}”`).join(", ")}
                    </span>
                  ) : null}
                </li>
              ))}
            </ul>
          ) : (
            <p className={s.muted}>분석 후 확인할 수 있어요.</p>
          )}
        </section>
      </div>

      {ev && (ev.strengths.length || ev.improvements.length) ? (
        <div className={s.twoCol}>
          <section className={`${s.block} ${s.good}`} aria-label="좋은 점">
            <div className={s.blockHead}>
              <h3>
                <Icon name="check" size={18} /> 좋은 점
              </h3>
            </div>
            {ev.strengths.length ? (
              <ul className={s.bullets}>
                {ev.strengths.map((x) => (
                  <li key={x}>{x}</li>
                ))}
              </ul>
            ) : (
              <p className={s.muted}>AI 평가가 연결되면 표시돼요.</p>
            )}
          </section>
          <section className={`${s.block} ${s.improve}`} aria-label="개선할 점">
            <div className={s.blockHead}>
              <h3>
                <Icon name="target" size={18} /> 개선할 점
              </h3>
            </div>
            {ev.improvements.length ? (
              <ol className={s.numbered}>
                {ev.improvements.map((x) => (
                  <li key={x}>{x}</li>
                ))}
              </ol>
            ) : (
              <p className={s.muted}>표시할 개선점이 없어요.</p>
            )}
          </section>
        </div>
      ) : null}

      <section className={s.block} aria-label="수정 예시">
        <div className={s.blockHead}>
          <h3>
            <Icon name="pen" size={18} /> 수정 예시
          </h3>
        </div>
        {ev?.revisionExample ? (
          <>
            <blockquote className={s.revision}>{ev.revisionExample}</blockquote>
            <p className={s.footnote}>내 답변에 나온 사실만으로 다시 구성한 예시예요. 없는 경험이나 수치를 덧붙이지 않아요.</p>
          </>
        ) : (
          <p className={s.muted}>AI 평가가 연결되면 내 답변에 나온 사실만으로 다시 구성한 예시를 보여 드려요.</p>
        )}
      </section>

      {ev?.limitations.length ? (
        <ul className={s.limits} aria-label="평가 한계">
          {ev.limitations.map((x) => (
            <li key={x}>{x}</li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

/** 질문별 탭. 좌우 화살표로 이동 */
export function AnswerTabs({ sessionId, questions, initialQuestionId, sessionOpen }: { sessionId: string; questions: QuestionView[]; initialQuestionId?: string; sessionOpen: boolean }) {
  const start = Math.max(0, questions.findIndex((q) => q.questionId === initialQuestionId));
  const [tab, setTab] = useState(start);
  const q = questions[tab];
  const [attemptIdx, setAttemptIdx] = useState<Record<string, number>>({});
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const selectedAttempt = attemptIdx[q.questionId] ?? q.attempts.length - 1;
  const a = q.attempts[selectedAttempt];
  const latest = q.attempts[q.attempts.length - 1];

  const onKey = (e: React.KeyboardEvent, i: number) => {
    let next = i;
    if (e.key === "ArrowRight") next = (i + 1) % questions.length;
    else if (e.key === "ArrowLeft") next = (i - 1 + questions.length) % questions.length;
    else if (e.key === "Home") next = 0;
    else if (e.key === "End") next = questions.length - 1;
    else return;
    e.preventDefault();
    setTab(next);
    tabs.current[next]?.focus();
  };

  return (
    <div className={s.tabsWrap}>
      <div role="tablist" aria-label="질문별 답변" className={s.tablist}>
        {questions.map((item, i) => (
          <button
            key={item.questionId}
            ref={(el) => {
              tabs.current[i] = el;
            }}
            role="tab"
            id={`tab-${item.questionId}`}
            aria-selected={i === tab}
            aria-controls={`panel-${item.questionId}`}
            tabIndex={i === tab ? 0 : -1}
            className={`${s.tab} ${i === tab ? s.tabOn : ""}`}
            onClick={() => setTab(i)}
            onKeyDown={(e) => onKey(e, i)}
          >
            {item.label}
            {item.attempts.length > 1 ? <span className={s.tabCount}>{item.attempts.length}회</span> : null}
          </button>
        ))}
      </div>

      <div role="tabpanel" id={`panel-${q.questionId}`} aria-labelledby={`tab-${q.questionId}`} className={s.panel} tabIndex={0}>
        <div className={s.qHead}>
          <p className={s.qLabel}>{q.isFollowUp ? "꼬리질문" : "질문"}</p>
          <h2 className={s.qText}>{q.text}</h2>
          <p className={s.muted}>{q.sourceLabel}</p>
          <div className={s.attemptRow}>
            {q.attempts.length > 1 ? (
              <div className={s.attempts} role="group" aria-label="답변 시도 선택">
                {q.attempts.map((x, i) => (
                  <button
                    key={x.id}
                    type="button"
                    aria-pressed={i === selectedAttempt}
                    className={`${s.attemptBtn} ${i === selectedAttempt ? s.attemptOn : ""}`}
                    onClick={() => setAttemptIdx((m) => ({ ...m, [q.questionId]: i }))}
                  >
                    {x.attempt}차 답변{x.fromSessionId ? " (이전 면접)" : ""}
                  </button>
                ))}
              </div>
            ) : null}
            <span className={s.muted}>
              {dateFmt.format(new Date(a.submittedAt))} · {a.mode === "voice" ? "음성" : "텍스트"} · <Pill tone={a.status === "answered" ? "good" : "warn"}>{statusLabel[a.status]}</Pill>
              {a.isSample ? (
                <>
                  {" "}
                  <Pill tone="planned">샘플</Pill>
                </>
              ) : null}
              {a.fromSessionId ? (
                <>
                  {" "}
                  <a href={`/reports/${a.fromSessionId}`}>이전 면접 보기</a>
                </>
              ) : null}
            </span>
          </div>
        </div>

        {q.attempts.length > 1 ? <AnswerComparison attempts={q.attempts} /> : null}

        <AttemptDetail a={a} />

        <div className={s.ctaRow}>
          <ButtonLink href={`/interview/${sessionId}?retry=${latest.id}`} icon="refresh" iconFirst>
            같은 질문 다시 답변하기
          </ButtonLink>
          <ButtonLink href="/practice" variant="secondary" icon="target" iconFirst>
            취약점 훈련으로 이동
          </ButtonLink>
          <span className={s.expert}>
            <Button variant="secondary" icon="chat" iconFirst disabled aria-describedby="expert-note">
              전문가 코멘트 요청
            </Button>
            <span id="expert-note" className={s.muted}>
              제공 예정 · 전문가 검토 상태: 요청 안 함
            </span>
          </span>
        </div>
        {!sessionOpen ? null : <p className={s.muted}>진행 중인 면접이에요. 남은 질문은 면접 화면에서 이어서 답할 수 있어요.</p>}
      </div>
    </div>
  );
}

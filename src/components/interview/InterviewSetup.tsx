"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { getAirline, questionSourceLabel } from "@/config/airlines";
import { interviewPolicy, interviewTypes, type InterviewType } from "@/config/interview-policy";
import { routes } from "@/config/routes";
import type { Experience } from "@/domain/experience";
import type { MicIssue } from "@/lib/client/media";
import { AirlinePicker } from "./AirlinePicker";
import { MicCheck } from "./MicCheck";
import s from "./interview.module.css";

type Props = {
  targetAirlineId: string | null;
  experiences: Pick<Experience, "id" | "title" | "tags">[];
  voiceConsented: boolean;
  demo: boolean;
};

export function InterviewSetup({ targetAirlineId, experiences, voiceConsented, demo }: Props) {
  const router = useRouter();
  const [airline, setAirline] = useState(targetAirlineId ?? "");
  const [saveTarget, setSaveTarget] = useState(!targetAirlineId);
  const [type, setType] = useState<InterviewType>("basic");
  const [expIds, setExpIds] = useState<string[]>([]);
  const [inputMode, setInputMode] = useState<"voice" | "text">("voice");
  const [consent, setConsent] = useState(voiceConsented);
  const [micOk, setMicOk] = useState(false);
  const [micIssue, setMicIssue] = useState<MicIssue | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const selected = getAirline(airline);
  const missing: string[] = [];
  if (!airline) missing.push("항공사를 선택해 주세요.");
  if (inputMode === "voice" && !consent) missing.push("음성 녹음 보관·처리에 동의해 주세요.");
  if (inputMode === "voice" && !micOk) missing.push("마이크 점검을 완료해 주세요.");

  const start = async () => {
    if (missing.length || busy) return;
    setBusy(true);
    setError(null);
    try {
      if (saveTarget && airline !== targetAirlineId) {
        await fetch("/api/profile", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ targetAirlineId: airline }) });
      }
      const res = await fetch("/api/interviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ airlineId: airline, type, inputMode, experienceIds: expIds, voiceConsent: inputMode === "voice" ? consent : undefined }),
      });
      const j = await res.json().catch(() => null);
      if (!res.ok) throw new Error(j?.error?.message ?? "면접을 시작하지 못했어요.");
      router.push(`/interview/${j.session.id}`);
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  };

  return (
    <div className={s.setup}>
      <div className={s.setupMain}>
        <section className={s.panel}>
          <AirlinePicker value={airline} onChange={setAirline} />
          <div className={s.panelFoot}>
            <span className={s.muted}>
              <Icon name="file" size={15} /> 질문 출처: {questionSourceLabel(selected)} (항공사별 실제 기출·검수 질문이 아니에요)
            </span>
            {airline && airline !== targetAirlineId ? (
              <label className={s.check}>
                <input type="checkbox" checked={saveTarget} onChange={(e) => setSaveTarget(e.target.checked)} disabled={demo} />
                목표 항공사로 저장
              </label>
            ) : null}
          </div>
        </section>

        <section className={s.panel}>
          <fieldset className={s.fieldset}>
            <legend className={s.legend}>
              <Icon name="file" size={20} /> 면접 유형 선택
            </legend>
            <div className={s.typeGrid}>
              {interviewTypes.map((t) => (
                <label key={t.id} className={`${s.choice} ${s.typeChoice} ${type === t.id ? s.choiceOn : ""}`}>
                  <input type="radio" name="type" value={t.id} checked={type === t.id} onChange={() => setType(t.id)} />
                  <span>
                    <b>{t.label}</b>
                    <small>{t.description}</small>
                  </span>
                </label>
              ))}
            </div>
          </fieldset>
        </section>

        <section className={s.panel}>
          <fieldset className={s.fieldset}>
            <legend className={s.legend}>
              <Icon name="folder" size={20} /> 경험 카드 선택 <span className={s.optional}>(선택)</span>
            </legend>
            {experiences.length === 0 ? (
              <p className={s.muted}>
                아직 경험 카드가 없어요. 경험 카드 없이도 진행할 수 있어요.{" "}
                <Link href={`${routes.experiences}?new=1`} className={s.link}>
                  경험 카드 작성하기
                </Link>
              </p>
            ) : (
              <div className={s.expGrid}>
                {experiences.map((e) => (
                  <label key={e.id} className={`${s.choice} ${expIds.includes(e.id) ? s.choiceOn : ""}`}>
                    <input
                      type="checkbox"
                      checked={expIds.includes(e.id)}
                      onChange={(ev) => setExpIds((prev) => (ev.target.checked ? [...prev, e.id] : prev.filter((x) => x !== e.id)))}
                    />
                    <span>
                      {e.title}
                      {e.tags.length ? <small>{e.tags.map((t) => `#${t}`).join(" ")}</small> : null}
                    </span>
                  </label>
                ))}
              </div>
            )}
            {type === "custom" ? <p className={s.muted}>맞춤 면접은 선택한 경험을 떠올리며 답할 수 있는 질문으로 구성돼요.</p> : null}
          </fieldset>
        </section>

        <section className={s.panel}>
          <fieldset className={s.fieldset}>
            <legend className={s.legend}>
              <Icon name="mic" size={20} /> 답변 방식
            </legend>
            <div className={s.modeRow}>
              <label className={`${s.choice} ${inputMode === "voice" ? s.choiceOn : ""}`}>
                <input type="radio" name="mode" checked={inputMode === "voice"} onChange={() => setInputMode("voice")} />
                <span>
                  <b>음성 답변</b>
                  <small>실제 면접처럼 말로 답해요 (기본)</small>
                </span>
              </label>
              <label className={`${s.choice} ${inputMode === "text" ? s.choiceOn : ""}`}>
                <input type="radio" name="mode" checked={inputMode === "text"} onChange={() => setInputMode("text")} />
                <span>
                  <b>텍스트 답변</b>
                  <small>마이크를 쓸 수 없을 때. 답변 시간·전달력은 측정하지 않아요</small>
                </span>
              </label>
            </div>
            {inputMode === "voice" ? (
              <div className={s.voiceSetup}>
                <label className={s.check}>
                  <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} disabled={voiceConsented || demo} />
                  <span>
                    <b>음성 녹음 보관·처리 동의 (필수)</b>
                    <small>
                      답변 녹음은 비공개로 저장되고, 제출 후 전사·평가에만 사용돼요. 보관 기간은 정책 확정 전이며, 설정에서 언제든 삭제할 수 있어요.
                    </small>
                  </span>
                </label>
                <MicCheck
                  onResult={(ok, issue) => {
                    setMicOk(ok);
                    setMicIssue(issue);
                  }}
                />
                {micIssue && micIssue !== "busy" ? (
                  <Button size="sm" variant="secondary" onClick={() => setInputMode("text")}>
                    텍스트 답변으로 진행
                  </Button>
                ) : null}
              </div>
            ) : null}
          </fieldset>
        </section>
      </div>

      <aside className={s.setupAside}>
        <div className={s.summary}>
          <p className={s.summaryTitle}>면접 구성</p>
          <dl className={s.summaryList}>
            <div>
              <dt>항공사</dt>
              <dd>{selected?.name ?? "—"}</dd>
            </div>
            <div>
              <dt>유형</dt>
              <dd>{interviewTypes.find((t) => t.id === type)?.label}</dd>
            </div>
            <div>
              <dt>질문</dt>
              <dd>
                {interviewPolicy.defaultQuestionCount}문항 · 꼬리질문 문항당 최대 {interviewPolicy.maxFollowUpsPerQuestion}개
              </dd>
            </div>
            <div>
              <dt>권장 답변 시간</dt>
              <dd>
                {interviewPolicy.recommendedMinSec}~{interviewPolicy.recommendedMaxSec}초
              </dd>
            </div>
          </dl>
          <p className={s.muted}>
            {interviewPolicy.timerGuideSec}초가 지나도 계속 답할 수 있어요. 안전을 위해 {interviewPolicy.hardCapSec}초가 되면 녹음을 멈추고 저장 안내를 드려요.
          </p>
          {demo ? <p className={s.errText}>데모 모드에서는 면접을 시작할 수 없어요. 설정에서 데모 모드를 꺼 주세요.</p> : null}
          {missing.length && !demo ? (
            <ul className={s.missing} aria-label="시작 전 확인할 항목">
              {missing.map((m) => (
                <li key={m}>{m}</li>
              ))}
            </ul>
          ) : null}
          {error ? (
            <p role="alert" className={s.errText}>
              {error}
            </p>
          ) : null}
          <Button onClick={start} disabled={demo || busy || missing.length > 0} icon="arrow-right" className={s.startBtn}>
            {busy ? "준비 중…" : "면접 시작하기"}
          </Button>
        </div>
      </aside>
    </div>
  );
}

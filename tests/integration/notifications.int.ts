/**
 * 알림 생성 규칙 통합 테스트 (서버 모듈 + 임시 파일 DB).
 * 실행: npm run test:int   (tsx --conditions=react-server)
 *
 * AI 평가 결과는 저장소에 직접 넣어 "평가가 저장된 상태"를 만든다 (외부 AI 호출 없음).
 * 앱 화면에 가짜 평가를 보여주는 것이 아니라 알림 생성 조건만 검사한다.
 */
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

const dir = mkdtempSync(path.join(tmpdir(), "if-int-"));
process.env.IF_DATA_DIR = dir;
process.env.DATA_BACKEND = "file";

let passed = 0;
async function check(name: string, fn: () => Promise<void>) {
  try {
    await fn();
    passed++;
    console.log(`  ✓ ${name}`);
  } catch (e) {
    console.error(`  ✗ ${name}\n    ${e instanceof Error ? e.message : e}`);
    process.exitCode = 1;
  }
}

async function main() {
  const { randomUUID } = await import("node:crypto");
  const { fileRepository } = await import("@/lib/db/file-repository");
  const { fileAuthStore } = await import("@/lib/auth/store/file-store");
  const { fileNotificationStore: store } = await import("@/lib/notifications/store/file-store");
  const svc = await import("@/lib/notifications/service");
  const repo = fileRepository;

  const mkUser = async (name: string) => {
    const r = await fileAuthStore.createAccount({ email: `${name}@example.com`, username: name, passwordHash: "x", consents: [] });
    assert.ok(r.ok);
    return r.user.id;
  };
  const all = (uid: string) => store.list(uid, { types: null, unreadOnly: false, cursor: null, limit: 100 });

  /** 세션 1개 + 답변 2개 (텍스트) */
  const mkSession = async (uid: string, status: "in_progress" | "completed") => {
    const session = await repo.createSession({
      id: randomUUID(),
      userId: uid,
      airlineId: "ke",
      type: "basic",
      mode: "mock",
      inputMode: "text",
      experienceIds: [],
      questions: [
        { questionId: "b-intro-1", parentQuestionId: null },
        { questionId: "b-motivation-1", parentQuestionId: null },
      ],
      status,
      createdAt: new Date(Date.now() - 600_000).toISOString(),
      completedAt: status === "completed" ? new Date().toISOString() : null,
    });
    const answers = [];
    for (const [i, q] of ["b-intro-1", "b-motivation-1"].entries()) {
      answers.push(
        await repo.createAnswer({
          id: randomUUID(),
          sessionId: session.id,
          userId: uid,
          questionId: q,
          attempt: 1,
          parentAnswerId: null,
          mode: "text",
          activeMs: null,
          durationSource: null,
          submittedAt: new Date(Date.now() - 300_000 + i * 1000).toISOString(),
          audioKey: null,
          audioMime: null,
          transcript: "저는 카페에서 일하며 고객 불만을 해결한 경험이 있습니다.",
          transcriptSource: "text",
          segments: null,
          status: "answered",
          error: null,
          idempotencyKey: randomUUID(),
        }),
      );
    }
    return { session, answers };
  };

  const saveEval = (uid: string, answerId: string, modelVersion: string, structure: number | null) =>
    repo.saveEvaluation({
      id: randomUUID(),
      answerId,
      userId: uid,
      rubricVersion: "practice-0.1",
      modelVersion,
      createdAt: new Date().toISOString(),
      result: {
        rubricVersion: "practice-0.1",
        modelVersion,
        evaluatedAt: new Date().toISOString(),
        dimensions: [
          { key: "structure", score: structure, reason: "r", evidence: [] },
          { key: "content", score: structure === null ? null : 80, reason: "r", evidence: [] },
          { key: "delivery", score: structure === null ? null : 75, reason: "r", evidence: [] },
        ],
        strengths: [],
        improvements: [],
        habits: [],
        revisionExample: null,
        limitations: [],
        expertReview: "not_requested",
      },
    });

  console.log("알림 생성 규칙");
  const a = await mkUser("intusera");
  const b = await mkUser("intuserb");

  await check("세션이 진행 중이면 평가가 있어도 피드백 알림 없음", async () => {
    const { session, answers } = await mkSession(a, "in_progress");
    for (const x of answers) await saveEval(a, x.id, "openai/gpt-oss-120b", 60);
    await svc.notifySessionFeedback(repo, a, session.id);
    assert.equal((await all(a)).length, 0);
  });

  await check("AI 평가가 없으면(규칙 기반만) 피드백 알림 없음", async () => {
    const { session, answers } = await mkSession(a, "completed");
    for (const x of answers) await saveEval(a, x.id, "rules-only", null);
    await svc.notifySessionFeedback(repo, a, session.id);
    assert.equal((await all(a)).length, 0);
  });

  await check("답변 일부만 평가되면 알림 없음, 모두 평가되면 피드백 1건 + 반복 훈련 추천 1건, 재호출해도 중복 없음", async () => {
    const { session, answers } = await mkSession(a, "completed");
    await saveEval(a, answers[0].id, "openai/gpt-oss-120b", 60);
    await svc.notifySessionFeedback(repo, a, session.id);
    assert.equal((await all(a)).length, 0);
    await saveEval(a, answers[1].id, "openai/gpt-oss-120b", 65);
    await svc.notifySessionFeedback(repo, a, session.id);
    await svc.notifySessionFeedback(repo, a, session.id);
    const list = await all(a);
    assert.deepEqual(list.map((n) => n.type).sort(), ["feedback_ready", "practice_recommendation"]);
    const fb = list.find((n) => n.type === "feedback_ready")!;
    assert.deepEqual(fb.target, { kind: "report", sessionId: session.id, answerId: answers[1].id });
    assert.ok(!fb.message.includes("카페"), "답변 원문을 알림에 넣지 않음");
    const pr = list.find((n) => n.type === "practice_recommendation")!;
    assert.equal(pr.target.kind, "practice");
  });

  await check("수신 설정을 끄면 새 알림을 만들지 않고 기존 알림은 유지", async () => {
    const before = (await all(a)).length;
    await store.setPreferences(a, { feedback_ready: false, weekly_report: true, practice_recommendation: false, question_update: true, service_notice: true });
    const { session, answers } = await mkSession(a, "completed");
    for (const x of answers) await saveEval(a, x.id, "openai/gpt-oss-120b", 50);
    await svc.notifySessionFeedback(repo, a, session.id);
    assert.equal((await all(a)).length, before);
    await store.setPreferences(a, { feedback_ready: true, weekly_report: true, practice_recommendation: true, question_update: true, service_notice: true });
  });

  await check("다른 사용자의 알림은 조회·읽음 처리 불가, 모두 읽음은 본인 것만", async () => {
    const mine = (await all(a))[0];
    assert.equal(await store.get(b, mine.id), null);
    assert.equal(await store.markRead(b, mine.id), null);
    await svc.publishNotice({ kind: "service_notice", title: "점검 안내", body: "점검이 있어요." }, store);
    assert.equal(await store.markAllRead(b, new Date().toISOString()), 1);
    assert.ok((await store.unreadCount(a)) >= 3);
  });

  await check("모두 읽음은 요청 시점 이후 생긴 알림을 남긴다", async () => {
    const cutoff = new Date(Date.now() - 1000).toISOString();
    await store.insert({ userId: a, type: "service_notice", title: "늦게 온 공지", message: "m", target: { kind: "none" }, eventKey: "late-1" });
    await store.markAllRead(a, cutoff);
    const late = (await all(a)).find((n) => n.eventKey === "late-1")!;
    assert.equal(late.readAt, null);
  });

  await check("읽음 처리는 멱등 (읽은 시각 유지)", async () => {
    const n = (await all(a)).find((x) => x.eventKey === "late-1")!;
    const r1 = await store.markRead(a, n.id);
    await new Promise((r) => setTimeout(r, 5));
    const r2 = await store.markRead(a, n.id);
    assert.equal(r1!.readAt, r2!.readAt);
  });

  await check("주간 리포트: 직전 주 음성 답변이 있는 회원만, 같은 주 여러 번 실행해도 1건", async () => {
    // 2026-12-07(월) 09:00 KST 기준 직전 주 = 11.30~12.06
    const now = new Date("2026-12-07T09:05:00+09:00");
    const { session } = await mkSession(b, "completed");
    await repo.createAnswer({
      id: randomUUID(),
      sessionId: session.id,
      userId: b,
      questionId: "b-intro-1",
      attempt: 2,
      parentAnswerId: null,
      mode: "voice",
      activeMs: 52_000,
      durationSource: "audio_metadata",
      submittedAt: "2026-12-05T10:00:00.000Z",
      audioKey: null,
      audioMime: null,
      transcript: null,
      transcriptSource: null,
      segments: null,
      status: "answered",
      error: null,
      idempotencyKey: randomUUID(),
    });
    const r1 = await svc.generateWeeklyReports(repo, now, store);
    const r2 = await svc.generateWeeklyReports(repo, now, store);
    assert.equal(r1.periodStart, "2026-11-30");
    assert.equal(r1.created, 1);
    assert.equal(r2.created, 0);
    const weekly = (await all(b)).filter((n) => n.type === "weekly_report");
    assert.equal(weekly.length, 1);
    assert.match(weekly[0].message, /음성 답변 1개, 연습 시간 52초/);
    assert.equal((await all(a)).filter((n) => n.type === "weekly_report").length, 0, "음성 답변이 없는 회원은 제외");
  });

  await check("로그인 제한 보안 알림은 수신 설정과 무관하게 생성, 같은 15분 창에서 1회", async () => {
    await svc.notifyLoginLimited(a, new Date("2026-12-06T12:00:00Z"));
    await svc.notifyLoginLimited(a, new Date("2026-12-06T12:05:00Z"));
    assert.equal((await all(a)).filter((n) => n.type === "account_security").length, 1);
  });

  await check("계정 삭제 시 알림·설정도 삭제", async () => {
    await fileAuthStore.deleteUser(a);
    assert.equal((await all(a)).length, 0);
  });

  rmSync(dir, { recursive: true, force: true });
  console.log(`\n${passed}개 통과${process.exitCode ? ", 실패 있음" : ""}`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});

/**
 * 발표용 테스트 계정(testuser01)과 합성 샘플 데이터 시드.
 *
 *   npm run demo:seed              계정 생성/비밀번호 갱신 + 샘플 upsert + 검산
 *   npm run demo:seed -- --dry-run DB에 쓰지 않고 변환 결과와 검산만 출력
 *   npm run demo:seed -- --notifications-only  학습 샘플은 그대로 두고 샘플 알림 7건(읽지 않음 4건)만 처음 상태로
 *
 * - 비밀번호는 DEMO_TEST_PASSWORD(서버 전용 환경변수)에서만 읽는다. 일반 회원가입 규칙을 거치지 않는 대신 이 스크립트로만 만들 수 있다.
 * - 같은 아이디/이메일의 일반 계정이 있으면 중단한다 (덮어쓰지 않음).
 * - 샘플 행만 upsert하므로 이 계정으로 새로 연습한 기록은 건드리지 않는다.
 */
import { DEMO_EMAIL, DEMO_USERNAME, fail, flags, guard, loadFixture } from "./demo-common";

async function main() {
  const dryRun = flags.has("--dry-run");
  const { backend, target } = await guard({ needPassword: !dryRun });
  const { buildDemoRecords, compareSummary, summarize } = await import("@/lib/demo/fixture");
  const { fixture, expected, notificationsFixture } = loadFixture();
  const { buildDemoNotifications } = await import("@/lib/demo/notifications-fixture");
  const notificationsOnly = flags.has("--notifications-only");
  if (fixture.profile.username !== DEMO_USERNAME || fixture.profile.email !== DEMO_EMAIL) fail("fixture의 계정 정보가 예상과 달라요.");
  const { isValidAirlineId } = await import("@/config/airlines");
  const badAirlines = [...new Set([fixture.profile.targetAirlineId, ...fixture.sessions.map((x: { airlineId: string }) => x.airlineId)])].filter((id) => !isValidAirlineId(id));
  if (badAirlines.length) fail(`config에 없는 항공사 ID: ${badAirlines.join(", ")}`);

  const now = new Date();
  console.log(`대상: ${backend} (${target})`);

  if (dryRun) {
    const r = buildDemoRecords(fixture, "00000000-0000-4000-8000-00000000dead", now);
    const s = summarize(r, now);
    console.log(`날짜 이동: ${r.dayShift}일 (${Math.round(r.shiftMs / 60000)}분)`);
    console.log("변환 결과:", s);
    const issues = compareSummary(s, expected, r.dayShift);
    const dn = buildDemoNotifications(notificationsFixture, "00000000-0000-4000-8000-00000000dead", r, now);
    console.log(`샘플 알림: ${dn.notifications.length}건, 읽지 않음 ${dn.notifications.filter((n) => !n.readAt).length}건`);
    console.log(issues.length ? `검산 불일치:\n- ${issues.join("\n- ")}` : "검산 일치 (DB에는 쓰지 않았어요)");
    return;
  }

  const { getAuthStore } = await import("@/lib/auth/store");
  const { hashPassword } = await import("@/lib/auth/password");
  const { getRepository } = await import("@/lib/db");
  const { fileDemoStore, supabaseDemoStore } = await import("@/lib/demo/store");
  const store = getAuthStore();
  const repo = getRepository();
  if (!store || !repo) fail("저장소를 찾지 못했어요.");

  const user = await store.upsertDemoUser({ email: DEMO_EMAIL, username: DEMO_USERNAME, passwordHash: await hashPassword(process.env.DEMO_TEST_PASSWORD!) });
  if (!user.isDemo) fail("발표용 계정 표시(is_demo)가 없는 계정이에요. 중단합니다.");

  const records = buildDemoRecords(fixture, user.id, now);
  const seedStore = backend === "supabase" ? supabaseDemoStore : fileDemoStore;
  if (!notificationsOnly) await seedStore.upsert(user.id, records);

  // 샘플 알림: 학습 샘플과 같은 ID·시각 규칙으로 매핑해 (user, eventKey) 기준 upsert. 읽음 상태도 처음으로 되돌린다
  const { getNotificationStore } = await import("@/lib/notifications/store");
  const nstore = getNotificationStore();
  if (!nstore) fail("알림 저장소를 찾지 못했어요.");
  const dn = buildDemoNotifications(notificationsFixture, user.id, records, now);
  for (const notice of dn.notices) await nstore.createNotice(notice);
  for (const n of dn.notifications) await nstore.upsertDemo(n);
  await nstore.setPreferences(user.id, dn.preferences);
  const storedNotifications = (await nstore.list(user.id, { types: null, unreadOnly: false, cursor: null, limit: 100 })).filter((n) => n.isDemo);
  const unreadDemo = storedNotifications.filter((n) => !n.readAt).length;
  console.log(`샘플 알림: ${storedNotifications.length}건, 읽지 않음 ${unreadDemo}건`);
  if (storedNotifications.length !== notificationsFixture.notifications.length || unreadDemo !== notificationsFixture.expectedUnreadCount)
    fail(`샘플 알림 검산 불일치: 기대 ${notificationsFixture.notifications.length}건/읽지 않음 ${notificationsFixture.expectedUnreadCount}건`);
  if (notificationsOnly) return console.log("✔ 샘플 알림만 처음 상태로 되돌렸어요.");

  // 앱이 쓰는 같은 저장소로 다시 읽어 검산
  const [sessions, answers, evaluations, experiences] = await Promise.all([
    repo.listSessions(user.id),
    repo.listAnswers(user.id),
    repo.listEvaluations(user.id),
    repo.listExperiences(user.id),
  ]);
  const sampleSessions = sessions.filter((x) => x.isSample);
  const sampleAnswers = answers.filter((x) => x.isSample);
  const sampleAnswerIds = new Set(sampleAnswers.map((a) => a.id));
  const s = summarize(
    { sessions: sampleSessions, answers: sampleAnswers, evaluations: evaluations.filter((e) => sampleAnswerIds.has(e.answerId)), experiences: experiences.filter((x) => x.isSample) },
    now,
  );
  // 관계 확인: 모든 샘플 행이 같은 계정 ID, 답변의 세션·부모가 존재
  const sessionIds = new Set(sampleSessions.map((x) => x.id));
  const broken = sampleAnswers.filter((a) => a.userId !== user.id || !sessionIds.has(a.sessionId) || (a.parentAnswerId && !sampleAnswerIds.has(a.parentAnswerId)));
  const issues = compareSummary(s, expected, records.dayShift);
  if (broken.length) issues.push(`관계가 끊긴 답변 ${broken.length}건`);

  console.log(`계정: ${DEMO_USERNAME} (id ${user.id})`);
  console.log(`날짜 이동: ${records.dayShift}일`);
  console.log("저장된 샘플:", s);
  const extra = sessions.length - sampleSessions.length;
  if (extra) console.log(`샘플이 아닌 이 계정의 연습 세션 ${extra}건은 그대로 두었어요.`);
  if (issues.length) fail(`검산 불일치:\n- ${issues.join("\n- ")}`);
  console.log("✔ 시드 완료, 검산 일치");
}

main().catch((e) => fail(e instanceof Error ? e.message : String(e)));

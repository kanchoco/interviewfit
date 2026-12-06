import { readFileSync } from "fs";
import { expect, test } from "@playwright/test";
import { buildDemoRecords, compareSummary, demoUuid, summarize, type DemoFixture, type ExpectedSummary } from "@/lib/demo/fixture";
import { demoAccountAllowed, isLocalHost } from "@/lib/auth/environment";
import { validateAccount, validateEmail, validatePassword, validateUsername } from "@/lib/auth/validation";
import { reservedEmailError, reservedUsernameError } from "@/lib/auth/reserved";
import { questionLookup, resolveSessionQuestion } from "@/content/questions";
import { safeNextPath } from "@/config/routes";
import { isValidAirlineId } from "@/config/airlines";
import { recentAverageScore, joinEvaluations, recentHabits } from "@/domain/insights";

const fixture = JSON.parse(readFileSync("seed/demo-fixture.json", "utf8")) as DemoFixture;
const expected = JSON.parse(readFileSync("seed/expected-summary.json", "utf8")) as ExpectedSummary;
const USER = "5b0e7c62-8f4e-4d55-9f43-2f1c3a7e9d10";

test.describe("발표용 fixture 변환과 검산", () => {
  test("기준일(2026-12-06 KST): 12세션·36답변·36평가·6경험·9질문·27재답변, 주간 638초, 전체 1914초", () => {
    const now = new Date("2026-12-06T21:00:00+09:00");
    const r = buildDemoRecords(fixture, USER, now);
    const s = summarize(r, now);
    expect(r.dayShift).toBe(0);
    expect(compareSummary(s, expected, r.dayShift)).toEqual([]);
    expect(s.weeklyActiveSeconds).toBe(638);
    expect(s.allActiveSeconds).toBe(1914);
  });

  test("모든 행이 실제 계정 ID로 연결, 관계 유지, 샘플 표시, 음원 없음, AI 평가 아님", () => {
    const r = buildDemoRecords(fixture, USER, new Date("2026-12-06T21:00:00+09:00"));
    const sessionIds = new Set(r.sessions.map((s) => s.id));
    const answerIds = new Set(r.answers.map((a) => a.id));
    for (const x of [...r.sessions, ...r.answers, ...r.experiences, ...r.evaluations]) expect(x.userId).toBe(USER);
    for (const a of r.answers) {
      expect(sessionIds.has(a.sessionId)).toBe(true);
      if (a.parentAnswerId) expect(answerIds.has(a.parentAnswerId)).toBe(true);
      expect(a.isSample).toBe(true);
      expect(a.audioKey).toBeNull();
      expect(a.durationSource).toBe("synthetic_fixture");
    }
    for (const e of r.evaluations) {
      expect(answerIds.has(e.answerId)).toBe(true);
      expect(e.modelVersion).toBe("fixture-not-ai");
      expect(e.result.expertReview).toBe("not_requested");
      // 근거 구절은 실제 전사문에 존재
      const t = r.answers.find((a) => a.id === e.answerId)!.transcript!;
      for (const ev of e.result.dimensions.flatMap((d) => d.evidence)) expect(t.slice(ev.startChar, ev.endChar)).toBe(ev.quote);
      for (const h of e.result.habits) expect(t.slice(h.startChar, h.startChar + h.quote.length)).toBe(h.quote);
    }
    for (const s of r.sessions) expect(isValidAirlineId(s.airlineId)).toBe(true);
  });

  test("결정적 ID: 같은 계정이면 같은 ID(중복 없음), 다른 계정이면 다른 ID", () => {
    const now = new Date("2026-12-06T21:00:00+09:00");
    const a = buildDemoRecords(fixture, USER, now);
    const b = buildDemoRecords(fixture, USER, now);
    const c = buildDemoRecords(fixture, "11111111-1111-4111-8111-111111111111", now);
    expect(a.answers.map((x) => x.id)).toEqual(b.answers.map((x) => x.id));
    expect(a.answers[0].id).not.toBe(c.answers[0].id);
    expect(demoUuid(USER, "x")).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-5[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
  });

  test("날짜 이동: 같은 날 오전 실행은 미래 기록 없이 당기고, 2주 뒤 실행은 같은 요일 기준으로 다시 계산", () => {
    const morning = new Date("2026-12-06T09:00:00+09:00");
    const r1 = buildDemoRecords(fixture, USER, morning);
    const all = (r: typeof r1) => [...r.sessions.map((s) => s.createdAt), ...r.answers.map((a) => a.submittedAt), ...r.evaluations.map((e) => e.createdAt)];
    expect(all(r1).every((t) => Date.parse(t) < morning.getTime())).toBe(true);
    // 세션·답변 순서 유지
    const order = (r: typeof r1) => [...r.answers].sort((x, y) => x.submittedAt.localeCompare(y.submittedAt)).map((x) => x.idempotencyKey);
    const base = buildDemoRecords(fixture, USER, new Date("2026-12-06T21:00:00+09:00"));
    expect(order(r1)).toEqual(order(base));

    const later = new Date("2026-12-20T21:00:00+09:00");
    const r2 = buildDemoRecords(fixture, USER, later);
    expect(r2.dayShift).toBe(14);
    expect(all(r2).every((t) => Date.parse(t) < later.getTime())).toBe(true);
    const s2 = summarize(r2, later);
    expect(s2.allActiveSeconds).toBe(1914);
    expect(s2.weeklyActiveSeconds).toBe(638);
  });

  test("샘플 질문은 세션에 저장된 문구로 해석", () => {
    const r = buildDemoRecords(fixture, USER, new Date("2026-12-06T21:00:00+09:00"));
    const q = resolveSessionQuestion(r.sessions[0].questions[0])!;
    expect(q.text).toBe("객실승무원을 지원한 이유는 무엇인가요?");
    expect(q.categoryLabel).toBe("지원동기");
    expect(q.sourceLabel).toContain("실제 기출 아님");
    expect(questionLookup(r.sessions)("q-followup")?.categoryLabel).toBe("꼬리질문");
    expect(questionLookup(r.sessions)("b-intro-1")?.text).toBe("간단하게 자기소개 해주세요.");
  });

  test("점수는 같은 평가 기준끼리만 평균, 합성 시간으로 분당 습관 횟수를 계산하지 않음", () => {
    const r = buildDemoRecords(fixture, USER, new Date("2026-12-06T21:00:00+09:00"));
    const items = joinEvaluations(r.answers, r.evaluations);
    const score = recentAverageScore(items)!;
    expect(score.rubricVersion).toBe("demo-common-v1");
    expect(score.value).toBeGreaterThan(0);
    const habits = recentHabits(items, items.length)!;
    expect(habits.total).toBeGreaterThan(0);
    expect(habits.perMinute).toBeNull();
  });
});

test.describe("가입 규칙", () => {
  test("아이디: 영문 소문자·숫자 4~20자, 예약어 차단", () => {
    expect(validateUsername("abc")).not.toBeNull();
    expect(validateUsername("abcd")).toBeNull();
    expect(validateUsername("ABCD1")).toBeNull(); // 소문자로 정규화
    expect(validateUsername("ab_cd")).not.toBeNull();
    expect(validateUsername("a".repeat(21))).not.toBeNull();
    expect(reservedUsernameError("testuser01")).toBe("사용할 수 없는 아이디예요.");
    expect(reservedUsernameError("admin")).toBe("사용할 수 없는 아이디예요.");
    expect(reservedUsernameError("dabin01")).toBeNull();
  });

  test("비밀번호: 영문·숫자·특수문자 8~128자, 4자리 숫자 거부 (발표용 계정도 예외 없음)", () => {
    expect(validatePassword("0000")).not.toBeNull();
    expect(validatePassword("abcdefgh1")).not.toBeNull();
    expect(validatePassword("Abcdefg1!")).toBeNull();
    expect(validatePassword("A1!" + "a".repeat(126))).not.toBeNull();
    expect(validatePassword("Mydabin#2026", { username: "mydabin" })).not.toBeNull();
    expect(validateAccount({ email: "user@example.com", username: "user01", password: "Abcdefg1!", passwordConfirm: "Abcdefg1?" }).passwordConfirm).toBe("비밀번호가 일치하지 않아요.");
  });

  test("이메일 형식과 예약 도메인", () => {
    expect(validateEmail("user@example.com")).toBeNull();
    expect(validateEmail(" User@Example.COM ")).toBeNull();
    expect(validateEmail("user@example")).not.toBeNull();
    expect(reservedEmailError("testuser01@example.invalid")).not.toBeNull();
  });

  test("로그인 후 이동 경로는 내부 경로만", () => {
    expect(safeNextPath("/reports")).toBe("/reports");
    expect(safeNextPath("//evil.example")).toBe("/dashboard");
    expect(safeNextPath("/\\evil.example")).toBe("/dashboard");
    expect(safeNextPath("https://evil.example")).toBe("/dashboard");
    expect(safeNextPath("/api/account")).toBe("/dashboard");
  });
});

test.describe("발표용 계정 허용 환경", () => {
  const set = (env: Record<string, string | undefined>) => {
    for (const [k, v] of Object.entries(env)) {
      if (v === undefined) delete process.env[k];
      else process.env[k] = v;
    }
  };
  test.afterEach(() => set({ APP_ENV: undefined, DEMO_ACCOUNT_ENABLED: undefined }));

  test("명시적 APP_ENV + DEMO_ACCOUNT_ENABLED일 때만, local은 localhost 접속만", () => {
    set({ APP_ENV: undefined, DEMO_ACCOUNT_ENABLED: "true" });
    expect(demoAccountAllowed("localhost:3000")).toBe(false); // APP_ENV 없음 = 운영
    set({ APP_ENV: "production", DEMO_ACCOUNT_ENABLED: "true" });
    expect(demoAccountAllowed("localhost:3000")).toBe(false);
    set({ APP_ENV: "local", DEMO_ACCOUNT_ENABLED: undefined });
    expect(demoAccountAllowed("localhost:3000")).toBe(false);
    set({ APP_ENV: "local", DEMO_ACCOUNT_ENABLED: "true" });
    expect(demoAccountAllowed("localhost:3000")).toBe(true);
    expect(demoAccountAllowed("127.0.0.1:3000")).toBe(true);
    expect(demoAccountAllowed("interviewfit.example.com")).toBe(false);
    set({ APP_ENV: "demo-staging", DEMO_ACCOUNT_ENABLED: "true" });
    expect(demoAccountAllowed("staging.internal")).toBe(true);
    expect(isLocalHost("[::1]:3000")).toBe(true);
  });
});

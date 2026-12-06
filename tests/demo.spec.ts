import { readFileSync } from "fs";
import { expect, test } from "@playwright/test";
import { buildDemoRecords, summarize, type DemoFixture } from "@/lib/demo/fixture";
import { formatDuration } from "@/domain/metrics";

/**
 * 발표 시나리오 2·3: 일반 로그인 화면에서 발표용 계정 직접 입력 → 샘플 학습 현황 → 신규 녹음.
 * 서버 시작 전 scripts/seed-demo.ts로 테스트 전용 DB에 시드된 상태에서 순서대로 실행한다.
 * (비밀번호는 DEMO_TEST_PASSWORD 환경변수에서만 읽는다)
 */
test.describe.configure({ mode: "serial" });

const fixture = JSON.parse(readFileSync("seed/demo-fixture.json", "utf8")) as DemoFixture;

test.describe("발표용 계정과 샘플 데이터", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/login");
    await page.getByLabel("이메일 또는 아이디").fill("testuser01");
    await page.getByLabel("비밀번호", { exact: true }).fill(process.env.DEMO_TEST_PASSWORD!);
    await page.getByRole("button", { name: "로그인", exact: true }).click();
    await expect(page).toHaveURL(/\/dashboard$/);
  });

  test("대시보드: 저장된 기록으로 계산한 주간 시간, 최근 점수, 추천", async ({ page }) => {
    const now = new Date();
    const expected = summarize(buildDemoRecords(fixture, "x", now), now);
    const kpi = page.locator("section[aria-labelledby='kpi-title']");
    await expect(page.getByRole("note")).toContainText("발표용 합성 샘플 기록");
    await expect(kpi).toContainText(formatDuration(expected.weeklyActiveSeconds * 1000));
    await expect(kpi).toContainText("발표용 모의 기준");
    await expect(kpi).toContainText(/\d+점/);
    await expect(page.getByRole("region", { name: "추천 질문" })).toContainText("같은 질문 다시 답변하기");
    await expect(page.getByRole("heading", { level: 1 })).toContainText("테스트 사용자님");
  });

  test("알림: 배지 4개 → 드롭다운 열어도 유지 → 피드백 클릭 시 리포트 이동·배지 3개 → 새로고침·다른 탭 유지 → 필터 → 모두 읽음", async ({ page, context }) => {
    const bell = page.getByRole("button", { name: /^알림, / });
    await expect(bell).toHaveAccessibleName("알림, 읽지 않은 알림 4개");
    await expect(page.getByTestId("notification-badge")).toHaveText("4");
    await bell.click();
    const pop = page.getByRole("dialog", { name: "최근 알림" });
    await expect(pop.getByRole("listitem")).toHaveCount(5);
    await page.waitForTimeout(500);
    await expect(bell).toHaveAccessibleName("알림, 읽지 않은 알림 4개");
    // Esc로 닫고 버튼으로 포커스 복귀
    await page.keyboard.press("Escape");
    await expect(pop).toBeHidden();
    await expect(bell).toBeFocused();

    await bell.click();
    await pop.getByRole("link", { name: /모의면접 피드백이 완료되었어요/ }).first().click();
    await page.waitForURL(/\/reports\/[0-9a-f-]{36}$/);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(bell).toHaveAccessibleName("알림, 읽지 않은 알림 3개");
    await page.reload();
    await expect(bell).toHaveAccessibleName("알림, 읽지 않은 알림 3개");
    const other = await context.newPage();
    await other.goto("/dashboard");
    await expect(other.getByRole("button", { name: /^알림, / })).toHaveAccessibleName("알림, 읽지 않은 알림 3개");
    await other.close();

    await page.goto("/notifications");
    const rows = page.getByRole("list", { name: /알림$/ }).getByRole("listitem");
    await expect(rows).toHaveCount(7);
    await expect(rows.first()).toContainText("샘플");
    await page.getByRole("link", { name: "피드백", exact: true }).click();
    await expect(page).toHaveURL(/category=feedback/);
    await expect(rows).toHaveCount(3);
    await page.getByRole("link", { name: "학습", exact: true }).click();
    await expect(rows).toHaveCount(3);
    await page.getByRole("link", { name: "서비스", exact: true }).click();
    await expect(rows).toHaveCount(1);
    // 공지 상세: DB에 저장된 공지 본문
    await rows.first().getByRole("link", { name: /상세 보기/ }).click();
    await expect(page.getByRole("heading", { level: 1, name: "인터뷰핏 학습 기록 이용 안내" })).toBeVisible();
    await expect(page.locator("main").getByText("이전 답변과 재답변을 비교할 수 있습니다")).toBeVisible();

    await page.goto("/notifications?unread=1");
    await page.reload();
    await expect(page.getByRole("button", { name: /읽지 않은 알림만/ })).toHaveAttribute("aria-pressed", "true");
    await expect(rows).toHaveCount(3);
    // 개별 읽음
    await rows.first().getByRole("button", { name: /읽음으로 표시/ }).click();
    await expect(page.getByRole("status").filter({ hasText: "읽음으로 표시했어요." })).toBeVisible();
    await expect(bell).toHaveAccessibleName("알림, 읽지 않은 알림 2개");
    // 주간 리포트 → 해당 주 성장 리포트
    await page.goto("/notifications?category=learning");
    await rows.filter({ hasText: "지난주 학습 리포트" }).getByRole("link").first().click();
    await expect(page).toHaveURL(/\/progress\?week=\d{4}-\d{2}-\d{2}$/);
    await expect(page.getByText(/주간 리포트예요/)).toBeVisible();

    await page.goto("/notifications");
    await page.getByRole("button", { name: "모두 읽음" }).click();
    await expect(page.getByRole("status").filter({ hasText: /읽음으로 표시했어요/ })).toBeVisible();
    await expect(bell).toHaveAccessibleName("알림, 읽지 않은 알림 없음");
    await expect(page.getByTestId("notification-badge")).toHaveCount(0);
  });

  test("면접 기록 12회, 리포트 상세, 이전 답변과 재답변 비교", async ({ page }) => {
    await page.goto("/reports");
    const rows = page.getByRole("region", { name: "면접 기록" }).getByRole("listitem");
    await expect(rows).toHaveCount(12);
    await expect(rows.first()).toContainText("샘플");

    // 두 번째로 오래된 세션(아시아나, 심화): q-teamwork는 세션 1의 답변을 다시 답한 기록
    await rows.nth(10).click();
    await expect(page).toHaveURL(/\/reports\/[0-9a-f-]{36}$/);
    await expect(page.getByRole("note")).toContainText("실제 AI 평가나 전문가 평가가 아니에요");
    const tab = page.getByRole("tab", { name: /팀워크/ });
    await tab.click();
    await expect(page.getByRole("button", { name: "1차 답변 (이전 면접)" })).toBeVisible();
    await expect(page.getByRole("table", { name: /이전 답변과 비교/ })).toBeVisible();
    const panel = page.getByRole("tabpanel");
    await expect(panel).toContainText("샘플 기록이라 음성 파일이 없어요");
    await expect(panel).toContainText("AI 평가 아님");
    await expect(panel).toContainText("말하기 속도");
    await expect(panel).toContainText("합성 시간만 있어 말하기 속도를 계산하지 않아요");
    await expect(panel.getByRole("heading", { name: "수정 예시" })).toBeVisible();
    await expect(panel.getByRole("heading", { name: "불필요한 언어 습관" })).toBeVisible();
    await expect(page.locator("audio")).toHaveCount(0);
    await expect(panel).toContainText("가상 공통 연습 질문 (실제 기출 아님)");
  });

  test("경험 카드 6개 조회, 추가, 수정, 삭제", async ({ page }) => {
    await page.goto("/experiences");
    await expect(page.getByRole("heading", { name: "내 경험 카드 (6)" })).toBeVisible();
    await page.getByRole("button", { name: /카페 고객 불만 응대/ }).click();
    await expect(page.getByRole("heading", { name: /카페 고객 불만 응대/ })).toContainText("샘플");

    await page.getByRole("button", { name: "새 경험 카드 작성" }).click();
    await page.getByLabel(/제목/).fill("발표 리허설 추가 카드");
    await page.getByLabel(/S 상황/).fill("발표 중 새 경험을 추가했습니다.");
    await page.getByRole("button", { name: "저장" }).click();
    await expect(page.getByText("경험 카드를 저장했어요.")).toBeVisible();
    await expect(page.getByRole("heading", { name: "내 경험 카드 (7)" })).toBeVisible();
    await page.getByRole("button", { name: "수정" }).click();
    await page.getByLabel(/R 결과/).fill("수정도 정상 동작했습니다.");
    await page.getByRole("button", { name: "저장" }).click();
    await expect(page.getByText("경험 카드를 수정했어요.")).toBeVisible();
    await page.getByRole("button", { name: "삭제" }).click();
    await page.getByRole("alertdialog").getByRole("button", { name: "삭제" }).click();
    await expect(page.getByText("경험 카드를 삭제했어요.")).toBeVisible();
    await expect(page.getByRole("heading", { name: "내 경험 카드 (6)" })).toBeVisible();
  });

  test("성장 리포트 7일/30일 필터와 반복 훈련 추천", async ({ page }) => {
    await page.goto("/progress?range=30d");
    await expect(page.getByRole("link", { name: "최근 30일" })).toHaveAttribute("aria-current", "page");
    await expect(page.getByText("평균 평가 점수")).toBeVisible();
    await expect(page.getByText(/답변당 [\d.]+개/)).toBeVisible();
    const total30 = await page.locator("main").innerText();
    await page.getByRole("link", { name: "최근 7일" }).click();
    await expect(page).toHaveURL(/range=7d/);
    await expect(page.getByRole("link", { name: "최근 7일" })).toHaveAttribute("aria-current", "page");
    expect(await page.locator("main").innerText()).not.toBe(total30);

    await page.goto("/practice");
    await expect(page.getByRole("region", { name: "추천 반복 연습" })).toContainText("다시 답할 질문");
  });

  test("항공사 선택 → 음성 동의 → 실제(가짜 장치) 녹음 → 저장 → 주간 시간 갱신", async ({ page }) => {
    await page.goto("/dashboard");
    const kpi = page.locator("section[aria-labelledby='kpi-title']");
    const before = await kpi.innerText();

    await page.goto("/interview/setup");
    await page.getByRole("radio", { name: "트리니티항공" }).check();
    await page.getByText("음성 녹음 보관·처리 동의 (필수)").click();
    await page.getByRole("button", { name: "마이크 점검하기" }).click();
    await expect(page.getByText("마이크가 연결되었어요")).toBeVisible();
    await page.getByRole("button", { name: "면접 시작하기" }).click();
    await page.waitForURL(/\/interview\/[0-9a-f-]{36}$/);
    await page.getByRole("button", { name: "녹음 시작" }).click();
    await expect(page.getByRole("img", { name: /실시간/ })).toBeVisible();
    await page.waitForTimeout(2500);
    await page.getByRole("button", { name: "녹음 정지" }).click();
    await page.getByRole("button", { name: "답변 제출" }).click();
    // 전사·AI 키가 없는 환경: 가짜 성공 없이 미연동 상태로 저장
    await expect(page.getByText("음성 전사 서비스가 아직 연결되지 않아")).toBeVisible();

    await page.goto("/dashboard");
    await expect(kpi).not.toHaveText(before);
    await page.goto("/reports");
    await expect(page.getByRole("region", { name: "면접 기록" }).getByRole("listitem")).toHaveCount(13);
    // AI 평가가 연결되지 않은 환경: 피드백 완료 알림을 만들지 않음
    await expect(page.getByRole("button", { name: /^알림, / })).toHaveAccessibleName("알림, 읽지 않은 알림 없음");
  });
});

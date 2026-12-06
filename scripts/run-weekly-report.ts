/**
 * 주간 학습 리포트 알림을 지금 한 번 생성 (배포 환경에서는 Vercel Cron이 /api/cron/weekly-report 를 호출).
 *
 *   npm run cron:weekly                 지금 기준 직전 주(월~일, 한국 시간)
 *   npm run cron:weekly -- --at 2026-12-07T09:00:00+09:00   특정 시각 기준 (점검용)
 *
 * 같은 주를 여러 번 실행해도 사용자별로 한 번만 생성된다 (event key: weekly:<월요일>).
 */
import { loadEnvConfig } from "@next/env";

loadEnvConfig(process.cwd(), true);

async function main() {
  const i = process.argv.indexOf("--at");
  const at = i >= 0 ? new Date(process.argv[i + 1]) : new Date();
  if (Number.isNaN(at.getTime())) throw new Error("--at 시각 형식을 확인해 주세요.");
  if (at.getTime() > Date.now()) throw new Error("미래 시각으로는 실행할 수 없어요.");
  const { getRepository } = await import("@/lib/db");
  const { generateWeeklyReports } = await import("@/lib/notifications/service");
  const repo = getRepository();
  if (!repo) throw new Error("저장소를 찾지 못했어요.");
  const r = await generateWeeklyReports(repo, at);
  console.log(`✔ ${r.periodStart} 주: 확인한 회원 ${r.users}명, 새 알림 ${r.created}건`);
}

main().catch((e) => {
  console.error(`\n✖ ${e instanceof Error ? e.message : e}\n`);
  process.exit(1);
});

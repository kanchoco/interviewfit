/**
 * 발표용 테스트 데이터 초기화 (testuser01 계정만 대상).
 *
 *   npm run demo:reset                          샘플 기록 삭제 후 다시 시드 (발표 직전 상태로 복원)
 *   npm run demo:reset -- --include-practice    이 계정으로 새로 연습한 기록·음성까지 삭제 후 다시 시드
 *   npm run demo:remove                         발표 종료 후 계정과 모든 데이터 삭제 (다시 시드하지 않음)
 *   (어느 명령이든 --dry-run 을 붙이면 삭제 대상만 출력)
 *
 * 일반 회원 계정과 데이터는 조회·수정·삭제하지 않는다.
 */
import { spawnSync } from "child_process";
import { DEMO_USERNAME, fail, flags, guard } from "./demo-common";

async function main() {
  const remove = flags.has("--remove-account");
  const includePractice = flags.has("--include-practice");
  const dryRun = flags.has("--dry-run");
  const { backend, target } = await guard({ needPassword: !remove && !dryRun });

  const { getAuthStore } = await import("@/lib/auth/store");
  const { getRepository } = await import("@/lib/db");
  const { fileDemoStore, supabaseDemoStore } = await import("@/lib/demo/store");
  const { deleteUserAudio } = await import("@/lib/storage");
  const store = getAuthStore();
  const repo = getRepository();
  if (!store || !repo) fail("저장소를 찾지 못했어요.");

  console.log(`대상: ${backend} (${target})`);
  const user = await store.findUserByUsername(DEMO_USERNAME);
  if (user && !user.isDemo) fail(`${DEMO_USERNAME}는 발표용 계정이 아니에요(is_demo=false). 아무것도 삭제하지 않았어요.`);
  if (!user) {
    if (remove) return console.log("발표용 계정이 없어요. 삭제할 것이 없습니다.");
    console.log("발표용 계정이 없어 바로 시드합니다.");
  } else {
    const sessions = await repo.listSessions(user.id);
    const samples = sessions.filter((s) => s.isSample).length;
    const practice = sessions.length - samples;
    console.log(`${DEMO_USERNAME}: 샘플 세션 ${samples}건, 새 연습 세션 ${practice}건`);
    if (dryRun) {
      console.log(remove ? "→ 계정과 모든 데이터를 삭제할 예정 (dry run)" : includePractice ? "→ 모든 기록 삭제 후 다시 시드할 예정 (dry run)" : "→ 샘플만 삭제 후 다시 시드할 예정 (dry run)");
      return;
    }
    if (remove || includePractice) {
      await repo.deleteAllUserData(user.id);
      const { getNotificationStore } = await import("@/lib/notifications/store");
      await getNotificationStore()?.deleteDemo(user.id);
      await deleteUserAudio(user.id);
    } else {
      const seedStore = backend === "supabase" ? supabaseDemoStore : fileDemoStore;
      const r = await seedStore.deleteSamples(user.id);
      const { getNotificationStore } = await import("@/lib/notifications/store");
      const removed = (await getNotificationStore()?.deleteDemo(user.id)) ?? 0;
      console.log(`샘플 삭제: 세션 ${r.sessions}건, 경험 카드 ${r.experiences}건, 샘플 알림 ${removed}건`);
    }
    if (remove) {
      await store.deleteUser(user.id);
      console.log(`✔ ${DEMO_USERNAME} 계정과 데이터를 삭제했어요.`);
      return;
    }
  }

  // 다시 시드 (같은 프로세스 환경으로 실행)
  const r = spawnSync("npx", ["tsx", "--conditions=react-server", "scripts/seed-demo.ts"], { stdio: "inherit", env: process.env, shell: process.platform === "win32" });
  if (r.status !== 0) fail("다시 시드하지 못했어요.");
}

main().catch((e) => fail(e instanceof Error ? e.message : String(e)));

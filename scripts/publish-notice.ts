/**
 * 운영자 공지·질문 안내 게시 (서버 전용, service role 키가 있는 운영자 PC에서만 실행).
 *
 *   npm run notice:publish -- --title "점검 안내" --body "12월 10일 02:00~03:00 점검이 있어요." [--kind service_notice|question_update] [--dry-run]
 *
 * 공지 본문을 notices에 저장하고, 활성 일반 회원 중 해당 알림을 켠 사용자에게 알림을 만든다.
 * 같은 공지는 사용자마다 한 번만 (event key: notice:<공지 ID>). 질문 안내를 실제 기출이라고 쓰지 않는다.
 */
import { loadEnvConfig } from "@next/env";

loadEnvConfig(process.cwd(), true);

function arg(name: string): string | undefined {
  const i = process.argv.indexOf(`--${name}`);
  return i >= 0 ? process.argv[i + 1] : undefined;
}

async function main() {
  const title = arg("title")?.trim();
  const body = arg("body")?.trim();
  const kind = (arg("kind") ?? "service_notice") as "service_notice" | "question_update";
  if (!title || !body) throw new Error('--title 과 --body 가 필요해요. 예: npm run notice:publish -- --title "점검 안내" --body "..."');
  if (title.length > 120 || body.length > 4000) throw new Error("제목은 120자, 본문은 4000자 이하로 써 주세요.");
  if (kind !== "service_notice" && kind !== "question_update") throw new Error("--kind 는 service_notice 또는 question_update 예요.");

  const { getNotificationStore } = await import("@/lib/notifications/store");
  const store = getNotificationStore();
  if (!store) throw new Error("알림 저장소를 찾지 못했어요 (Supabase 환경변수 확인).");
  const users = await store.listActiveUserIds({ includeDemo: false });
  console.log(`대상: 활성 일반 회원 ${users.length}명 (${kind})`);
  if (process.argv.includes("--dry-run")) return console.log("dry run: 게시하지 않았어요.");

  const { publishNotice } = await import("@/lib/notifications/service");
  const r = await publishNotice({ kind, title, body }, store);
  console.log(`✔ 공지 ${r.notice.id} 게시, 알림 ${r.created}건 생성 (수신 설정을 끈 사용자 제외)`);
}

main().catch((e) => {
  console.error(`\n✖ ${e instanceof Error ? e.message : e}\n`);
  process.exit(1);
});

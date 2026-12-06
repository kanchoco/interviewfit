import { NextResponse } from "next/server";
import { getRepository } from "@/lib/db";
import { generateWeeklyReports } from "@/lib/notifications/service";

/**
 * 주간 학습 리포트 알림 (Vercel Cron: 매주 월요일 00:00 UTC = 09:00 KST, vercel.json).
 * CRON_SECRET이 설정된 경우에만 동작하며 Vercel이 보내는 Authorization: Bearer <CRON_SECRET>을 확인한다.
 * 같은 주에 여러 번 실행돼도 사용자별 weekly:<월요일> 키로 한 번만 생성된다.
 */
export const maxDuration = 60;

export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret) return NextResponse.json({ error: { code: "NOT_CONFIGURED", message: "주간 리포트 스케줄이 설정되지 않았어요." } }, { status: 404 });
  if (req.headers.get("authorization") !== `Bearer ${secret}`) return NextResponse.json({ error: { code: "UNAUTHORIZED", message: "권한이 없어요." } }, { status: 401 });
  const repo = getRepository();
  if (!repo) return NextResponse.json({ error: { code: "UNAVAILABLE", message: "저장소가 없어요." } }, { status: 503 });
  const result = await generateWeeklyReports(repo);
  return NextResponse.json({ ok: true, ...result });
}
